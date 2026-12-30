//! Generates `resources/catalog-snapshot.json`, the achievements catalog
//! bundled with the app, from XIVAPI v2 and FFXIV Collect.
//!
//! Run: npm run build:catalog

use std::path::Path;

use achievement_tracker_lib::models::settings::Language;
use achievement_tracker_lib::net::network::Network;
use achievement_tracker_lib::services::catalog_refresh::fetch_catalog;
use achievement_tracker_lib::store::json_file::atomic_write;
use chrono::Utc;

const SNAPSHOT: &str = concat!(
    env!("CARGO_MANIFEST_DIR"),
    "/../resources/catalog-snapshot.json"
);

#[tokio::main]
async fn main() {
    println!("Building the achievements catalog...");
    let snapshot = match fetch_catalog(&Network::default(), Language::Fr, Utc::now()).await {
        Ok(snapshot) => snapshot,
        Err(err) => {
            eprintln!("Failed: {err}");
            std::process::exit(1);
        }
    };

    let with_patch = snapshot
        .achievements
        .iter()
        .filter(|a| a.patch.is_some())
        .count();
    let with_seasonal = snapshot
        .achievements
        .iter()
        .filter(|a| a.is_seasonal == Some(true))
        .count();

    let json = serde_json::to_string(&snapshot).expect("the snapshot serializes");
    if let Err(err) = atomic_write(Path::new(SNAPSHOT), &json) {
        eprintln!("Cannot write {SNAPSHOT}: {err}");
        std::process::exit(1);
    }
    println!(
        "{} achievements ({with_patch} with patch, {with_seasonal} seasonal) · {} categories · {} kinds",
        snapshot.achievements.len(),
        snapshot.categories.len(),
        snapshot.kinds.len()
    );
    println!("Snapshot written: {SNAPSHOT}");
}
