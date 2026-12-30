//! Application startup: loads the state, opens the main window and starts the
//! background work (icon prefetch, recurring task notifications, update check).

use std::error::Error;
use std::path::Path;
use std::sync::Arc;
use std::time::Duration;

use chrono::Utc;
use tauri::{App, AppHandle, Manager, Runtime};

use super::notifier::DesktopNotifier;
use super::updater::{start_update_check, PluginChannel};
use super::window::create_main_window;
use crate::commands::updater::emit_status;
use crate::net::network::Network;
use crate::services::icons::{IconCache, PREFETCH_CONCURRENCY};
use crate::services::reminders::{notify_at_next_reset, notify_pending, RESET_KINDS};
use crate::services::snapshots::Snapshots;
use crate::services::updater::UpdaterState;
use crate::state::AppState;
use crate::store::electron_migration::{
    migrate_electron_data, ElectronMigration, ELECTRON_DATA_FOLDER,
};
use crate::store::paths::{StorePaths, DOCUMENTS_FOLDER_NAME};

/// Icons of the first catalog achievements, downloaded in the background at startup.
const STARTUP_PREFETCH_COUNT: usize = 100;
/// Lets the window appear before the pending tasks are notified.
const STARTUP_NOTIFICATION_DELAY: Duration = Duration::from_secs(1);

/// Core startup state prepared before wiring Tauri managed state and windows.
struct StartupBundle {
    state: AppState,
    icons: IconCache,
    electron_bounds: Option<crate::store::electron_migration::ElectronWindowState>,
}

fn prepare_startup(
    paths: StorePaths,
    electron_dir: Option<&Path>,
    snapshots: Option<&Snapshots>,
) -> Result<StartupBundle, Box<dyn Error>> {
    let electron_data = electron_dir.and_then(|dir| take_over_electron_data(dir, &paths));
    let icons = IconCache::in_data_dir(&paths.data_dir);
    std::fs::create_dir_all(icons.dir())?;
    let state = AppState::load(paths, snapshots)?;
    Ok(StartupBundle {
        state,
        icons,
        electron_bounds: electron_data.and_then(|migration| migration.window),
    })
}

pub fn setup<R: Runtime>(app: &mut App<R>) -> Result<(), Box<dyn Error>> {
    let paths = StorePaths {
        data_dir: app.path().app_data_dir()?,
        documents_dir: app
            .path()
            .document_dir()
            .ok()
            .map(|d| d.join(DOCUMENTS_FOLDER_NAME)),
    };
    let electron_dir = app
        .path()
        .config_dir()
        .ok()
        .map(|dir| dir.join(ELECTRON_DATA_FOLDER));
    let snapshots = app
        .path()
        .resource_dir()
        .ok()
        .map(|dir| Snapshots::in_dir(&dir.join("resources")));
    let StartupBundle {
        state,
        icons,
        electron_bounds,
    } = prepare_startup(paths, electron_dir.as_deref(), snapshots.as_ref())?;
    // The webview may load cached icons (flat files) through `asset:`, and nothing else.
    app.asset_protocol_scope()
        .allow_directory(icons.dir(), false)?;
    let net = Network::default();
    prefetch_startup_icons(&state, &icons, &net);
    app.manage(state);
    app.manage(net);
    app.manage(icons);
    app.manage(UpdaterState::new(
        app.package_info().version.to_string(),
        Box::new(PluginChannel::new(app.handle().clone())),
        emit_status(app.handle().clone()),
    ));

    create_main_window(app.handle(), electron_bounds.as_ref())?;
    start_recurring_notifications(app.handle());
    start_update_check(app.handle());
    Ok(())
}

/// Copies the Electron app's data on the first launch. A failure is only logged:
/// the app then starts like a new install, and the next launch tries again.
fn take_over_electron_data(electron_dir: &Path, paths: &StorePaths) -> Option<ElectronMigration> {
    migrate_electron_data(electron_dir, paths)
        .inspect_err(|err| eprintln!("[setup] cannot copy the Electron app data: {err}"))
        .ok()
        .flatten()
        .inspect(|migration| {
            eprintln!(
                "[setup] copied from the Electron app: {}",
                migration.copied.join(", ")
            );
        })
}

fn prefetch_startup_icons(state: &AppState, icons: &IconCache, net: &Network) {
    let startup_icons: Vec<String> = state
        .store()
        .catalog
        .achievements
        .iter()
        .take(STARTUP_PREFETCH_COUNT)
        .filter_map(|a| a.icon_path.clone())
        .collect();
    let (icons, net) = (icons.clone(), net.clone());
    tauri::async_runtime::spawn(async move {
        icons
            .prefetch(&net, startup_icons, PREFETCH_CONCURRENCY)
            .await;
    });
}

/// Notifies the pending tasks shortly after startup, then at every reset.
fn start_recurring_notifications<R: Runtime>(app: &AppHandle<R>) {
    let notifier = Arc::new(DesktopNotifier::new(app));
    let (startup_app, startup_notifier) = (app.clone(), Arc::clone(&notifier));
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(STARTUP_NOTIFICATION_DELAY).await;
        notify_pending(
            &startup_app.state::<AppState>(),
            &*startup_notifier,
            Utc::now(),
        );
    });
    for kind in RESET_KINDS {
        let (app, notifier) = (app.clone(), Arc::clone(&notifier));
        tauri::async_runtime::spawn(async move {
            let state = app.state::<AppState>();
            loop {
                notify_at_next_reset(&state, &*notifier, kind, &Utc::now).await;
            }
        });
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn take_over_electron_data_returns_none_when_nothing_to_migrate_or_on_error() {
        let root = tempfile::tempdir().unwrap();
        let paths = StorePaths {
            data_dir: root.path().join("data"),
            documents_dir: None,
        };
        assert_eq!(
            take_over_electron_data(&root.path().join("missing"), &paths),
            None
        );

        let electron = root.path().join("electron");
        std::fs::create_dir_all(&electron).unwrap();
        std::fs::write(electron.join("userdata.json"), r#"{"settings":{}}"#).unwrap();
        let migrated = take_over_electron_data(&electron, &paths).unwrap();
        assert_eq!(migrated.copied, ["userdata.json"]);
    }

    #[test]
    fn prepare_startup_migrates_electron_creates_icon_dir_and_seeds_snapshots() {
        let root = tempfile::tempdir().unwrap();
        let electron = root.path().join("electron");
        let resources = root.path().join("resources");
        std::fs::create_dir_all(&electron).unwrap();
        std::fs::create_dir_all(&resources).unwrap();
        std::fs::write(
            electron.join("userdata.json"),
            r#"{"settings":{"region":"na"}}"#,
        )
        .unwrap();
        std::fs::write(
            electron.join("window-state.json"),
            r#"{"width":1200,"height":800,"maximized":false}"#,
        )
        .unwrap();
        std::fs::write(
            resources.join("catalog-snapshot.json"),
            r#"{"generatedAt":"2026-12-01","achievements":[{"id":42,"name":"Test","description":"","points":10,"categoryId":1,"kindId":1,"iconPath":null,"obtainable":true,"patch":"7.0"}]}"#,
        )
        .unwrap();

        let paths = StorePaths {
            data_dir: root.path().join("data"),
            documents_dir: None,
        };
        let snapshots = Snapshots::in_dir(&resources);
        let bundle = prepare_startup(paths, Some(&electron), Some(&snapshots)).unwrap();

        assert!(bundle.icons.dir().is_dir());
        assert_eq!(
            bundle.state.store().user.settings.region,
            crate::models::settings::Region::Na
        );
        assert!(bundle.state.store().difficulties.contains_key(&42));
        assert_eq!(bundle.electron_bounds.unwrap().width, 1200.0);
    }
}
