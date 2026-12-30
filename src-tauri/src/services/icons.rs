//! Local cache of the FFXIV icons downloaded from XIVAPI.
//!
//! Only paths accepted by `is_safe_icon_path` are used: they become cache file
//! names and query parameters, so they must never escape the cache folder.

use std::collections::BTreeSet;
use std::path::{Path, PathBuf};
use std::sync::Arc;

use reqwest::Url;
use tokio::sync::Semaphore;
use tokio::task::JoinSet;

use crate::net::network::Network;
use crate::sanitize::primitives::is_safe_icon_path;
use crate::store::json_file::atomic_write_bytes;

pub const PREFETCH_CONCURRENCY: usize = 5;
/// Cap per IPC prefetch call to prevent unbounded background fan-out.
pub const MAX_PREFETCH_BATCH: usize = 500;

/// Cache file name of an icon path: "/i/000000/000123.png" -> "000000_000123.png".
pub fn icon_filename(icon_path: &str) -> Option<String> {
    if !is_safe_icon_path(icon_path) {
        return None;
    }
    Some(
        icon_path
            .strip_prefix("/i/")
            .unwrap_or(icon_path)
            .replace('/', "_"),
    )
}

/// PNG asset URL on XIVAPI v2; the API expects a path without leading "/".
pub fn remote_asset_url(net: &Network, icon_path: &str) -> String {
    let path = icon_path.strip_prefix('/').unwrap_or(icon_path);
    let base = &net.endpoints.xivapi_asset;
    Url::parse_with_params(base, [("path", path), ("format", "png")])
        .map_or_else(|_| base.clone(), String::from)
}

#[derive(Debug, Clone)]
pub struct IconCache {
    dir: PathBuf,
    permits: Arc<Semaphore>,
}

impl PartialEq for IconCache {
    fn eq(&self, other: &Self) -> bool {
        self.dir == other.dir
    }
}

impl IconCache {
    /// The cache lives in the app data folder (the install folder is read-only).
    pub fn in_data_dir(data_dir: &Path) -> Self {
        Self {
            dir: data_dir.join("icon-cache"),
            permits: Arc::new(Semaphore::new(PREFETCH_CONCURRENCY)),
        }
    }

    /// The cache folder (the webview may only load assets from it).
    pub fn dir(&self) -> &Path {
        &self.dir
    }

    /// The cached file of an icon, if it was downloaded.
    pub fn local_path(&self, icon_path: &str) -> Option<PathBuf> {
        let file = self.dir.join(icon_filename(icon_path)?);
        file.is_file().then_some(file)
    }

    /// Local file path when cached, otherwise the remote URL; None for an unsafe path.
    /// The renderer turns a local path into an `asset:` URL.
    pub fn icon_url(&self, net: &Network, icon_path: &str) -> Option<String> {
        icon_filename(icon_path)?;
        Some(match self.local_path(icon_path) {
            Some(file) => file.to_string_lossy().into_owned(),
            None => remote_asset_url(net, icon_path),
        })
    }

    /// Downloads an icon into the cache (no-op when already cached).
    pub async fn download(&self, net: &Network, icon_path: &str) -> Option<PathBuf> {
        let file = self.dir.join(icon_filename(icon_path)?);
        if file.is_file() {
            return Some(file);
        }
        let bytes = net
            .http
            .get_bytes(&remote_asset_url(net, icon_path))
            .await
            .ok()?;
        let write =
            std::fs::create_dir_all(&self.dir).and_then(|()| atomic_write_bytes(&file, &bytes));
        match write {
            Ok(()) => Some(file),
            Err(err) => {
                eprintln!("[icons] cannot cache {icon_path}: {err}");
                None
            }
        }
    }

    /// Downloads the distinct safe icons (capped per batch), a few at a time; failures are ignored.
    pub async fn prefetch(&self, net: &Network, icon_paths: Vec<String>, concurrency: usize) {
        let distinct: BTreeSet<String> = icon_paths
            .into_iter()
            .filter(|p| is_safe_icon_path(p))
            .take(MAX_PREFETCH_BATCH)
            .collect();
        let batch_permits = Arc::new(Semaphore::new(concurrency.max(1)));
        let mut downloads = JoinSet::new();
        for icon_path in distinct {
            let (cache, net, batch_permits) =
                (self.clone(), net.clone(), Arc::clone(&batch_permits));
            downloads.spawn(async move {
                let _batch = batch_permits.acquire_owned().await;
                let _global = cache.permits.acquire().await;
                cache.download(&net, &icon_path).await;
            });
        }
        while downloads.join_next().await.is_some() {}
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::net::network::test_support::mock_network;
    use mockito::Matcher;

    fn cache() -> (IconCache, tempfile::TempDir) {
        let dir = tempfile::tempdir().unwrap();
        (IconCache::in_data_dir(dir.path()), dir)
    }

    #[test]
    fn the_cache_folder_is_inside_the_data_folder() {
        let (cache, dir) = cache();
        assert_eq!(cache.dir(), dir.path().join("icon-cache"));
    }

    #[test]
    fn file_names_flatten_safe_paths_only() {
        assert_eq!(
            icon_filename("/i/000000/000123.png").as_deref(),
            Some("000000_000123.png")
        );
        assert_eq!(
            icon_filename("ui/icon/062000/062904.tex").as_deref(),
            Some("ui_icon_062000_062904.tex")
        );
        assert_eq!(icon_filename("../../etc/passwd"), None);
    }

    #[test]
    fn remote_url_drops_the_leading_slash_and_asks_for_png() {
        let net = Network::default();
        assert_eq!(
            remote_asset_url(&net, "/ui/icon/062000/062904.tex"),
            "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F062000%2F062904.tex&format=png"
        );
    }

    #[test]
    fn icon_url_prefers_the_cached_file() {
        let (cache, _dir) = cache();
        let net = Network::default();
        let remote = cache.icon_url(&net, "ui/icon/1.tex").unwrap();
        assert!(remote.starts_with("https://v2.xivapi.com/api/asset?path="));

        std::fs::create_dir_all(&cache.dir).unwrap();
        std::fs::write(cache.dir.join("ui_icon_1.tex"), b"png").unwrap();
        let local = cache.icon_url(&net, "ui/icon/1.tex").unwrap();
        assert_eq!(PathBuf::from(local), cache.dir.join("ui_icon_1.tex"));
        assert_eq!(cache.icon_url(&net, "../x.png"), None);
    }

    #[tokio::test]
    async fn downloads_once_then_serves_from_the_cache() {
        let mut server = mockito::Server::new_async().await;
        let asset = server
            .mock("GET", "/asset")
            .match_query(Matcher::UrlEncoded("path".into(), "ui/icon/1.tex".into()))
            .with_body([137u8, 80, 78, 71])
            .expect(1)
            .create_async()
            .await;
        let (cache, _dir) = cache();
        let net = mock_network(&server.url());

        let first = cache.download(&net, "ui/icon/1.tex").await.unwrap();
        let second = cache.download(&net, "ui/icon/1.tex").await.unwrap();

        asset.assert_async().await;
        assert_eq!(first, second);
        assert_eq!(std::fs::read(&first).unwrap(), [137, 80, 78, 71]);
        assert_eq!(std::fs::read_dir(&cache.dir).unwrap().count(), 1);
    }

    #[tokio::test]
    async fn a_failed_or_unsafe_download_yields_nothing() {
        let mut server = mockito::Server::new_async().await;
        server
            .mock("GET", "/asset")
            .match_query(Matcher::Any)
            .with_status(404)
            .create_async()
            .await;
        let (cache, _dir) = cache();
        let net = mock_network(&server.url());

        assert_eq!(cache.download(&net, "ui/icon/404.tex").await, None);
        assert_eq!(cache.download(&net, "../escape.png").await, None);
        assert!(cache.local_path("ui/icon/404.tex").is_none());
    }

    #[tokio::test]
    async fn prefetch_downloads_each_distinct_safe_icon() {
        let mut server = mockito::Server::new_async().await;
        let asset = server
            .mock("GET", "/asset")
            .match_query(Matcher::Any)
            .with_body("png")
            .expect(3)
            .create_async()
            .await;
        let (cache, _dir) = cache();
        let paths = [
            "ui/icon/1.tex",
            "ui/icon/2.tex",
            "ui/icon/1.tex",
            "../bad.png",
            "ui/icon/3.tex",
        ];

        cache
            .prefetch(
                &mock_network(&server.url()),
                paths.map(String::from).to_vec(),
                2,
            )
            .await;

        asset.assert_async().await;
        assert!(cache.local_path("ui/icon/3.tex").is_some());
    }

    #[tokio::test]
    async fn concurrent_downloads_of_the_same_icon_leave_no_temp_files() {
        let mut server = mockito::Server::new_async().await;
        server
            .mock("GET", "/asset")
            .match_query(Matcher::Any)
            .with_body([137u8, 80, 78, 71])
            .create_async()
            .await;
        let (cache, _dir) = cache();
        let net = mock_network(&server.url());

        let mut tasks = JoinSet::new();
        for _ in 0..8 {
            let (cache, net) = (cache.clone(), net.clone());
            tasks.spawn(async move { cache.download(&net, "ui/icon/same.tex").await });
        }
        let mut ok = 0;
        while let Some(res) = tasks.join_next().await {
            if res.unwrap().is_some() {
                ok += 1;
            }
        }
        assert!(ok >= 1);
        assert_eq!(std::fs::read_dir(&cache.dir).unwrap().count(), 1);
    }

    #[tokio::test]
    async fn prefetch_caps_the_number_of_paths_per_call() {
        let mut server = mockito::Server::new_async().await;
        let asset = server
            .mock("GET", "/asset")
            .match_query(Matcher::Any)
            .with_body("png")
            .expect(MAX_PREFETCH_BATCH)
            .create_async()
            .await;
        let (cache, _dir) = cache();
        let paths: Vec<String> = (0..(MAX_PREFETCH_BATCH + 25))
            .map(|i| format!("ui/icon/{i:06}.tex"))
            .collect();

        cache.prefetch(&mock_network(&server.url()), paths, 8).await;

        asset.assert_async().await;
    }
}
