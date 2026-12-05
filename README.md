# 🏆 FFXIV Achievement Tracker

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue.svg)](https://www.typescriptlang.org/)
[![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB.svg)](https://tauri.app/)
[![Rust](https://img.shields.io/badge/Rust-stable-B7410E.svg)](https://www.rust-lang.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB.svg)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC.svg)](https://tailwindcss.com/)
[![CI](https://github.com/tristan-spinnewyn/Achievement-tracker/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/tristan-spinnewyn/Achievement-tracker/actions/workflows/ci.yml)
[![FFXIV Patch](https://img.shields.io/badge/FFXIV%20Patch-7.56%20Dawntrail-purple.svg)](https://na.finalfantasyxiv.com/)

A modern, fast, and **100% local** desktop application designed for **Final Fantasy XIV** players to track, prioritize, and manage achievements, item collections, daily/weekly routines, and the new **Beastmaster Bestiary (Patch 7.56)**.

Synchronize your progress directly from your public **Lodestone** profile, plan goals using priorities and a drag-and-drop **Focus** list, manage recurring resets, and never lose your data thanks to automatic mirror backup.

---

## 🌟 Key Features

### 🏆 Achievement Tracking & Smart Suggestions
- **Comprehensive Catalog**: Over 4,000 achievements updated with official XIVAPI v2 data.
- **One-Click Lodestone Sync**: Automatically import all unlocked achievements and completion timestamps from your Lodestone character profile.
- **Virtualized Master Table**: Instant search (accent-insensitive, with `AND` / `OR` / `NOT`), multi-criteria filters (category, patch, status, points, obtainability), and high-performance scrolling across thousands of entries.
- **Intelligent Difficulty Scoring**: Automatic heuristic rating based on content type (Ultimates, Savages, Extremes, relic grinds, PvP ranks, seasonal events) with visual badges and custom sorting.
- **Smart Suggestions**: Adaptive recommendation engine highlighting accessible, high-reward achievements tailored to your preferences.

### 🦁 Beastmaster Bestiary (Patch 7.56) & Collections
- **Full Beastmaster Bestiary**: Track all 50 capturable beasts for the Beastmaster limited job, grouped by their 8 official families (*Beasts, Vilekin, Cloudkin, Seedkin, Wavekin, Scaleblades, Forgekin, Spoken* / *Thériens, Insectoïdes, Ptériens, Floréens, Hydrides, Cuirassiens, Animides, Nécroïdes*).
- **Capture Assistance**: Precise target monster names, required levels, zones, X/Y map coordinates, and quest requirements.
- **12 Integrated Collection Types**:
  - 🐎 Mounts & 🐾 Minions
  - 🎵 Orchestrion Rolls
  - 💃 Emotes & 💇 Hairstyles
  - 👗 Fashion Accessories & 👓 Glasses / Face Accessories
  - 🛡️ Chocobo Bardings & 🎖️ Titles
  - 🔮 Blue Mage Spells
  - 🃏 Triple Triad Cards
  - 🦁 Beastmaster Bestiary

### 📋 Productivity & In-Game Routines
- **Priorities & Focus List**: Drag-and-drop reordering for your current in-game goals.
- **Notes, Tags & Deadlines**: Add custom memos, strategy links, tags, and deadlines to any achievement.
- **Recurring Reset Checklist**:
  - Daily Reset (15:00 UTC): Roulettes, Beast Tribe / Allied Society quests, etc.
  - Weekly Reset (Tuesday 08:00 UTC): Raids, Faux Hollows, Wondrous Tails.
  - Grand Company Supply/Provisioning Reset (20:00 UTC).
  - Real-time countdowns, launch alerts, and **streak tracking**.

### 🛡️ Data Safety & Automatic Mirror Backup
- **100% Local & Private**: No cloud account, no telemetry, no tracking. Your data never leaves your computer.
- **Automatic Mirror Backup to "Documents"**: Every modification (checking an achievement, catching a beast, updating a note) is automatically written to `Documents\FFXIV Achievement Tracker\userdata-backup.json` using atomic file writes.
- **Cloud-Ready**: The Documents directory syncs effortlessly with OneDrive, Google Drive, Dropbox, or any backup solution.
- **Zero-Effort Auto-Recovery**: Moving to a new PC or reinstalling? Launch the app and it will automatically detect and restore your saved progress from your Documents folder.
- **Manual Import / Export**: Full JSON backups can be exported or imported anytime via Settings.

---

## 🚀 Installation (Windows)

Download the latest release from the [Releases](https://github.com/tristan-spinnewyn/Achievement-tracker/releases) tab or build it from source:

* **Setup Installer**: `FFXIV-Achievement-Tracker-Setup-x.y.z.exe` (per-user install, no admin rights required, with a Start Menu shortcut). The app then updates itself: it looks for a new version at launch, downloads it and installs it when you quit, or right away from the banner.

### ⬆️ Upgrading from 2.x

Version 3 is a rewrite of the app with Tauri (smaller and lighter than the Electron 2.x app). An installed 2.x app updates itself to it like to any other version. You can also run the 3.x installer by hand. Either way:

* the installer removes the 2.x app, and its shortcuts now open the new one;
* your progress, catalog, collections and window position are taken over on the first launch. The 2.x data folder (`%APPDATA%\ffxiv-achievement-tracker`) is left untouched.

The portable and Linux (AppImage) versions stop at 2.1.1.

### 🔐 Verifying a download

Each release ships a `SHA256SUMS.txt` file and a signed [build provenance attestation](https://docs.github.com/en/actions/security-for-github-actions/using-artifact-attestations) proving the binaries were built by this repository's release workflow:

```bash
gh attestation verify FFXIV-Achievement-Tracker-Setup-x.y.z.exe -R tristan-spinnewyn/Achievement-tracker
```

> The executables are not code-signed yet, so Windows SmartScreen may show a warning on first launch.

---

## ⚙️ Lodestone Synchronization Setup

1. Make your achievements public on the official [Lodestone](https://na.finalfantasyxiv.com/lodestone/) website:
   * Character Profile > **Achievement Privacy Settings** > Set to **Public**.
2. In the app, navigate to **Settings**:
   * Choose your region (EU, NA, JP, OC).
   * Enter your **Lodestone Character ID** (the numbers in your character URL `.../character/12345678/`).
3. Click **Synchronize** (or enable auto-sync on launch).

---

## 💻 Development

### Prerequisites
- [Node.js](https://nodejs.org/) (version 20+ recommended)
- npm or pnpm
- [Rust](https://www.rust-lang.org/tools/install) (stable) and the [Tauri prerequisites](https://tauri.app/start/prerequisites/) for Windows

### Common Commands

```bash
# Install dependencies
npm install

# Start development app with Hot-Reload (Vite + Tauri)
npm run tauri:dev

# Run TypeScript typechecks
npm run typecheck

# Run test suites (Vitest, then the Rust backend)
npm test
npm run test:rust

# Build data catalogs from XIVAPI & FFXIV Collect
npm run build:catalog        # Rebuild achievement catalog
npm run build:collections    # Rebuild collections & beastmaster bestiary

# Package the Windows installer (src-tauri/target/release/bundle/nsis/)
npm run tauri:build
```

### Releasing

`package.json` is the single source of truth for the version. `main` is protected, so the version is bumped through a pull request:

1. Run the **Prepare release** workflow (Actions tab, or `gh workflow run prepare-release.yml -f bump=minor`) and pick `patch`, `minor` or `major`. It bumps `package.json` + `package-lock.json` (and the Tauri crate version in `src-tauri/Cargo.toml` + `Cargo.lock`) on a `release/vX.Y.Z` branch, opens the PR and runs CI on it.
2. Merge the PR. The **Tag release** workflow sees a version with no tag yet and starts the **Release** workflow, which builds the Windows installer and publishes the `vX.Y.Z` tag and GitHub Release.

Do not push the tag yourself: the release would run twice. The Release workflow fails early if the tag does not match `package.json`.

The installer is signed for the Tauri updater with the key stored in the `TAURI_SIGNING_PRIVATE_KEY` repository secret (its public key is `plugins.updater.pubkey` in `src-tauri/tauri.conf.json`). The release also carries `latest.json`, the feed the installed apps read through `releases/latest/download/latest.json`. Without that key, no update can be shipped to the installed apps: keep a copy of it outside GitHub.

---

## 🏗️ Tech Stack

- **Framework**: [Tauri 2](https://tauri.app/), with a [Rust](https://www.rust-lang.org/) backend (data, Lodestone sync, catalogs, updates) and a [Vite](https://vite.dev/) front-end
- **Frontend / UI**: [React 18](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [Tailwind CSS](https://tailwindcss.com/)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Tables & Virtualization**: [@tanstack/react-table](https://tanstack.com/table) & [@tanstack/react-virtual](https://tanstack.com/virtual)
- **Drag and Drop**: [@dnd-kit](https://dndkit.com/)
- **Search Engine**: accent-insensitive search with `AND` / `OR` / `NOT`, in the Rust backend
- **Unit Testing**: [Vitest](https://vitest.dev/) for the front-end, `cargo test` with [cargo-llvm-cov](https://github.com/taiki-e/cargo-llvm-cov) for the backend
- **Data Persistence**: Atomic local JSON files (app data folder + automatic `Documents` mirror)

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

FINAL FANTASY XIV © 2010 - 2026 SQUARE ENIX CO., LTD. All Rights Reserved.
This project is an independent community tool and is not affiliated with Square Enix.
