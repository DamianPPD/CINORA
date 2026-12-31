<p align="center">
  <img src="assets/images/mark.svg" width="82" alt="CINORA logo">
</p>
<h1 align="center">CINORA</h1>
<p align="center"><a href="README.md">Polski</a> · <strong>English</strong></p>
<p align="center"><strong>Your movie and TV library for Windows</strong></p>
<p align="center">0.6.6 · Pre-release · Windows 11 x64 · No installer</p>
<p align="center">
  <a href="https://github.com/DamianPPD/CINORA/releases/tag/v0.6.6">Download</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="docs/screenshots/README.md">Gallery</a> ·
  <a href="CHANGELOG.md">Changelog (PL)</a>
</p>

[![CINORA in English with a sortable library and movie details](docs/screenshots/Library-EN.png)](docs/screenshots/Library-EN.png)

CINORA brings movies and TV shows from different drives into one searchable catalog. Browse covers, find a movie by an actor's name or pick up where you left off. Importing a folder leaves your recordings in place.

## Quick start

1. Download **CINORA-0.6.6-Windows-x64.zip** from the [0.6.6 pre-release](https://github.com/DamianPPD/CINORA/releases/tag/v0.6.6). In Windows Explorer, choose **Extract all**.
2. Open the extracted folder and run **`CINORA.cmd`**. The first launch downloads Electron 45.8.3 from GitHub if needed, verifies its checksum and caches it locally. Allow about 151 MiB for the download. You can then use the local library offline. The launcher works without Node.js.
3. Explore the sample titles or choose **Add → Select folder**. CINORA also scans subfolders. Turn off the sample collection in **Settings → General**.

> **Upgrading from 0.6.5**  
> Save a full backup with **Ctrl+Shift+S**, close CINORA and extract the new folder next to the previous version. Both versions use the same local database under the same Windows account.

## Languages

Open **Settings → General → App language**. Choose **English**, **Polski** or **System default**. With the default setting, CINORA uses Polish on Polish systems and English elsewhere. The change takes effect immediately and is remembered on the device.

Set **TMDB metadata language** to follow the app or choose Polish or English independently. This affects new searches and downloads where translations are available. Switching languages leaves existing titles, notes, collections and files alone.

[![Language controls in General settings](docs/screenshots/Settings-EN.png)](docs/screenshots/Settings-EN.png)

## Using your library

- **Movies and TV shows.** Switch between posters and a table with customizable columns. Filter by genre, country, rating, year, file size or recording quality. Select a season and episode to see progress for the episode and the whole show.
- **Collections.** Set a viewing order for each collection. Library row numbers are independent. Add notes or keep a checklist of missing titles.
- **Statistics.** Click a chart bar to browse matching titles. See how the library breaks down by genre, country, video quality and language version.
- **Metadata.** Edit details by hand or enter a TMDB read access token in **Settings → Metadata**. In the editor, click **Fetch details** and review the selected fields before saving. The app keeps the token in memory until you refresh or close it.
- **File organization.** Build a naming template, preview the old and new paths, then confirm each file rename, folder rename or move separately.
- **Playback.** Resume in CINORA or open a video with the Windows default player. For AC-3, DTS or audio track switching, download the optional FFmpeg component under **Settings → Player**. This mode outputs stereo.
- **Reports.** Choose the scope and columns, then print your list or save a PDF or Excel workbook.

[Movie details in English](docs/screenshots/Movie-EN.png) · [Full screenshot gallery, including light mode](docs/screenshots/README.md)

## Data and backups

CINORA stores its SQLite database in the local app profile. A full `.cinora` backup includes catalog data, local paths and artwork. **Back up your videos and external subtitles separately.** Restoring the catalog cannot undo moves or renames on disk.

| Shortcut | Action |
| --- | --- |
| **Ctrl+Shift+S** | Save a full library backup |
| **Ctrl+O** | Open a saved backup |
| **F1** | Show keyboard shortcuts |

## Development

Use Node.js 24 and npm. From the directory containing `package.json`, run `npm ci` and then `npm start`.

| Command | Coverage |
| --- | --- |
| `npm test` | Media files, backups, database and file operations |
| `npm run smoke` | Startup, imports and library workflows in Electron |
| `npm run panels` | Settings, naming templates, printing, exports and TV shows |
| `npm run cinema` | Detail views, column presets, preferences and artwork |
| `npm run languages` | Language switching, saved preferences and simulated TMDB requests |

Desktop and database code lives in [desktop](desktop/). The interface uses [index.html](index.html), [js](js/) and [css](css/). See [js/i18n.js](js/i18n.js) for translations and [assets](assets/) for bundled artwork and components.

## Credits and components

**DamianPPD** · Concept, design and development<br>
**ASTRA** · Programming and AI assistance

[Inter](assets/fonts/OFL.txt) · [Lucide](assets/Lucide-LICENSE.txt) · [flag-icons](assets/Flags-LICENSE.txt) · [Natural Earth and world-atlas](assets/Map-LICENSE.txt) · [MediaInfo.js](assets/MediaInfo-LICENSE.txt) · [SheetJS](assets/SheetJS-LICENSE.txt) · [FFmpeg](https://ffmpeg.org/legal.html)

This product uses the TMDB API but is not endorsed or certified by TMDB.
