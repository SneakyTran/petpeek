<div align="center">

<img src="docs/images/banner.png" alt="PetPeek: tiny pets that live on your desktop. A black cat with two kittens stacked on its head, a fox on a cabinet and a capybara." width="100%">

[![Windows 10/11](https://img.shields.io/badge/Windows-10%20%7C%2011-0078D6?logo=windows&logoColor=white)](#install)
[![macOS 11+](https://img.shields.io/badge/macOS-11%2B-000000?logo=apple&logoColor=white)](#install)
[![Electron](https://img.shields.io/badge/Electron-33-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Latest release](https://img.shields.io/github/v/release/SneakyTran/petpeek?label=release&color=E0893A)](https://github.com/SneakyTran/petpeek/releases/latest)
[![GitHub stars](https://img.shields.io/github/stars/SneakyTran/petpeek?style=flat&color=E8B04B)](https://github.com/SneakyTran/petpeek/stargazers)

**[Download](#install)** · **[Try it in your browser](https://sneakytran.github.io/petpeek/)** · **[Contribute](CONTRIBUTING.md)**

</div>

**PetPeek** puts big-eyed pets on your desktop. On Windows they live *behind your icons*. On macOS they live on a click-through layer, so they never get in your way. Grab them, stack them on the big pet's head, fling them across the screen, or load one into a slingshot. Then get back to work.

Every pet and prop is hand-drawn SVG, so the app ships no image files. PetPeek is free and MIT licensed.

<!-- Maintainer: record a 10–15 s loop (stacking, throwing, slingshot, dizzy stars) and save it as docs/demo.gif (< ~8 MB), then uncomment:
<p align="center"><img src="docs/demo.gif" alt="PetPeek running on a Windows desktop" width="720"></p>
-->

## Features

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/images/feat-desktop.png" alt="A ginger cat sitting behind desktop icons" width="100%"><br>
<b>Lives on the desktop itself.</b> On Windows the pets are drawn into the wallpaper layer behind your icons, so windows always cover them. macOS gets a transparent layer that only catches clicks on pets.
</td>
<td width="50%" valign="top">
<img src="docs/images/feat-stack.png" alt="Two kittens stacked on a big tabby cat's head" width="100%"><br>
<b>Stack and throw.</b> Drop kittens on the big pet's head and build a tower. Knock it over, or throw them across the screen. The physics is home-made.
</td>
</tr>
<tr>
<td valign="top">
<img src="docs/images/feat-sling.png" alt="A kitten in a slingshot with a dotted flight path" width="100%"><br>
<b>Slingshot.</b> <kbd>Ctrl</kbd>+drag a kitten (<kbd>Option</kbd> on macOS), pull back and let go.
</td>
<td valign="top">
<img src="docs/images/feat-dizzy.png" alt="A dizzy fox kitten with stars circling its head" width="100%"><br>
<b>Little reactions.</b> Kittens get dizzy stars after a real fall and hop around like slimes. The big pet follows your cursor, changes pose and blinks.
</td>
</tr>
<tr>
<td valign="top">
<img src="docs/images/feat-menu.png" alt="Kitten menu with Slingshot, Do a trick, Line up and Come back" width="100%"><br>
<b>Click a kitten</b> to make it do a trick, line everyone up, or come back home.
</td>
<td valign="top">
<img src="docs/images/feat-furniture.png" alt="Siamese kittens on a cat tree and a cat on a cabinet" width="100%"><br>
<b>Furniture.</b> 8 draggable props, and their tops are platforms. Kittens hop up and nap there. The layout is saved.
</td>
</tr>
</table>

## Meet the pets

7 species in 26 colours. Each set is one big pet plus matching kittens.

<p align="center"><img src="docs/images/species.png" alt="The seven species: cat, capybara, hippo, fox, lion, dog and parrot, each with a kitten" width="100%"></p>

<details>
<summary><b>All 26 colour variants</b></summary>
<br>
<p align="center"><img src="docs/images/colours.png" alt="All colour variants grouped by species" width="100%"></p>
</details>

<details>
<summary><b>The 8 furniture props</b></summary>
<br>
<p align="center"><img src="docs/images/furniture.png" alt="Bookshelf, drawer cabinet, wardrobe, side table, cardboard box, plant pot, wall shelf and cat tree, with kittens on top" width="100%"></p>
</details>

<p align="center"><a href="https://sneakytran.github.io/petpeek/"><img src="docs/images/landing.png" alt="The PetPeek website" width="720"></a><br><sub>The <a href="https://sneakytran.github.io/petpeek/">website</a> has an interactive demo you can play in the browser.</sub></p>

## Controls

| Input | Action |
|---|---|
| Drag a pet | Pick it up and move it |
| Drag and let go quickly | Throw it |
| Click a kitten | Menu: Slingshot · Do a trick · Line up · Come back |
| <kbd>Ctrl</kbd>+drag a kitten (<kbd>Option</kbd>+drag on macOS) | Slingshot: pull back and release |
| Double-click a kitten | Come back to the big pet |
| Right-click | Cancel the slingshot or close the menu |
| Drag furniture | Move it (saved automatically) |
| Tray / menu-bar icon | Settings…, Reset cats, Reset furniture, Reload wallpaper (Windows), Quit |
| Double-click the tray icon | Open Settings |

## Settings

<img src="docs/images/settings.png" alt="PetPeek settings window with species list, colour variants, sliders" width="440" align="right">

Open Settings from the **tray icon → Settings…**. Changes apply right away.

- **Characters:** a species, then a colour
- **Kittens:** 0–12
- **Size:** 40–100%
- **Furniture:** drag props onto a mini-map of your screen
- **Language:** System default or one of 13
- **Layer** (macOS): above windows (interactive) or behind windows (look only)

Settings are saved in `config.json` in the app's data folder: `%APPDATA%\PetPeek\` on Windows, `~/Library/Application Support/PetPeek/` on macOS.

<br clear="right">

## Install

| Platform | Download |
|---|---|
| **Windows 10 / 11** | [Installer](https://github.com/SneakyTran/petpeek/releases/latest/download/PetPeek-Setup.exe) · [Portable](https://github.com/SneakyTran/petpeek/releases/latest/download/PetPeek-Portable.exe) |
| **macOS 11+** | [Any Mac (universal)](https://github.com/SneakyTran/petpeek/releases/latest/download/PetPeek-mac-universal.dmg) · [Apple Silicon](https://github.com/SneakyTran/petpeek/releases/latest/download/PetPeek-mac-arm64.dmg) · [Intel](https://github.com/SneakyTran/petpeek/releases/latest/download/PetPeek-mac-x64.dmg) |

Other files and release notes are on the [releases page](https://github.com/SneakyTran/petpeek/releases/latest).

The builds are not code-signed yet, so the first launch needs one extra click:

- **Windows:** SmartScreen may say *Windows protected your PC*. Click **More info → Run anyway**.
- **macOS:** right-click the app and choose **Open** (on macOS 15+: try to open it once, then **System Settings → Privacy & Security → Open Anyway**), or run `xattr -dr com.apple.quarantine /Applications/PetPeek.app`. PetPeek lives in the menu bar and has no Dock icon.

**Run from source** (needs [Node.js](https://nodejs.org/) 18+):

```bash
git clone https://github.com/SneakyTran/petpeek.git
cd petpeek
npm install
npm start
```

To stop PetPeek, choose **Quit** from the tray. On Windows this also repaints your normal desktop.

## Languages

English · Tiếng Việt · 简体中文 · 繁體中文 · 日本語 · 한국어 · Español · Français · Deutsch · Português (Brasil) · Русский · Bahasa Indonesia · ไทย

*System default* follows your OS language. Any string that hasn't been translated yet shows in English.

## How it works

<details>
<summary><b>The technical bits</b></summary>

- **Windows: wallpaper layer.** `desktop-win.js` uses [koffi](https://koffi.dev/) to call `user32.dll`. It sends Progman the undocumented `0x052C` message so that Explorer creates the `WorkerW` window behind the icons. Then it moves the frameless Electron window into that `WorkerW` with `SetParent`. This works with the Windows 11 24H2+ layout and the older one. Explorer stops painting the wallpaper there, so PetPeek paints your wallpaper itself.
- **Windows: input.** Windows on the wallpaper layer never get mouse events. The main process sends the cursor position to the page every ~16 ms. A `WH_MOUSE_LL` low-level hook blocks only the clicks that land on a pet, a prop or the menu, so Explorer never draws its selection rectangle. Every other click passes through.
- **macOS: overlay.** `desktop-overlay.js` uses a transparent window that ignores the mouse, except when the cursor is over a pet, prop or menu. Set `PETPEEK_OVERLAY=1` to try this mode on Windows.
- **Physics.** `pet.js` runs its own fixed-step simulation at 120 Hz: gravity, throwing, one-way platforms, stacking, knock-over and dizziness. There is no physics library.

</details>


## Project structure

| File | Purpose |
|---|---|
| `main.js` | Electron main process: windows, tray, config, mouse routing |
| `desktop.js` | Chooses the platform layer |
| `desktop-win.js` | Win32 via koffi: WorkerW reparenting, wallpaper, low-level mouse hook |
| `desktop-overlay.js` | macOS / Linux transparent click-through overlay |
| `index.html` · `pet.js` · `preload.js` | Desktop page: pets, physics, menu, slingshot, furniture |
| `settings.html` · `settings.js` · `settings-preload.js` | Settings window |
| `assets.js` | SVG rig, cat colour sets, furniture |
| `species.js` | Other species and their colour variants |
| `i18n.js` | UI strings for 13 languages |
| `docs/site/` | Landing page (GitHub Pages) |
| `docs/images/` | README images (`src/` has the pages that render them) |

## Contributing

Contributions are welcome. All changes go through an **issue and a pull request**, and the owner reviews and merges them. See **[CONTRIBUTING.md](CONTRIBUTING.md)** for:

- the fork → branch → PR flow
- adding a **species or colour set** (`species.js`)
- adding a **translation** (`i18n.js`)

Have an idea for a new pet? Open a [new species issue](https://github.com/SneakyTran/petpeek/issues/new/choose).

## Known limitations

- **Linux** isn't packaged yet. The overlay mode should work on X11, but not on Wayland.
- **macOS:** pets can't sit behind Finder's desktop icons, so the interactive mode sits above windows. The macOS build gets less testing than Windows.
- **Primary monitor only.**
- **Explorer restarts** (Windows) can detach the pets from the desktop. Quit from the tray and start PetPeek again.
- **Wallpaper changes aren't tracked live.** Slideshows and Spotlight won't update until you click **tray → Reload wallpaper**. Span and per-monitor wallpapers aren't reproduced exactly.
- **Low-level mouse hook.** Some antivirus or anti-cheat tools flag apps that use `WH_MOUSE_LL`.
- **Changing Size** resets the pets to their starting spots.

## Credits

Inspired by a desktop-pet video. Every character and prop is original SVG drawn for this project, and no third-party art is included. Fonts on the website: [Caveat](https://fonts.google.com/specimen/Caveat) and [Nunito](https://fonts.google.com/specimen/Nunito) (SIL OFL).

## License

[MIT](LICENSE) © 2026 SneakyTran
