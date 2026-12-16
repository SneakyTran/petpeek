<div align="center">

# PetPeek

**Tiny pets that live on your desktop: stack them, fling them, slingshot them. Windows and macOS.**

[![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-0078D6?logo=windows&logoColor=white)](#install)
[![macOS](https://img.shields.io/badge/macOS-12%2B-000000?logo=apple&logoColor=white)](#install)
[![Electron](https://img.shields.io/badge/Electron-33-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

**[Website](https://sneakytran.github.io/petpeek/)** · **[Download](https://github.com/SneakyTran/petpeek/releases/latest)**

<!-- Maintainer: record a 10–15 s loop (stacking, throwing, slingshot, dizzy stars) and save it as docs/demo.gif (keep it under ~8 MB). See docs/README-notes.md. -->
<img src="docs/demo.gif" alt="Kittens stacking on a big cat's head on the Windows desktop" width="720">

</div>

---

## Features

- **Lives on the wallpaper layer (Windows).** The pets sit behind your desktop icons, so they never cover your windows.
- **macOS too.** A transparent, click-through layer: clicks only land on pets, props and menus. Choose *above windows* (interactive) or *behind windows* (look only).
- **Grab them right on the desktop.** You can drag, throw and stack pets without Explorer drawing a selection box.
- **Physics:** kittens stack on the big cat's head, fall off when you knock the stack over, and get dizzy stars after a hard fall.
- **Expressions:** the big cat watches your cursor, changes pose, and blinks. Kittens hop around like slimes.
- **Kitten menu:** Slingshot, Do a trick, Line up, Come back.
- **Furniture:** 8 props (bookshelf, drawer cabinet, wardrobe, side table + lamp, cardboard box, plant pot, wall shelf, cat tree). Their tops work as platforms and their positions are saved.
- **7 species and colour sets:** Cat (8 colours: Midnight, Snow, Ginger, Tabby, Tuxedo, Calico, Siamese, Ribbon), Capybara, Hippo, Fox, Lion, Dog, Parrot.
- **13 UI languages**, all drawn as original SVG with no external art files.

## Controls

| Input | Action |
|---|---|
| Drag a pet | Pick it up and move it |
| Drag and release quickly | Throw it |
| Click a kitten | Open the menu: Slingshot · Do a trick · Line up · Come back |
| <kbd>Ctrl</kbd> + drag a kitten | Slingshot: pull back and release to shoot |
| Double-click a kitten | Come back (it hops home to the big cat) |
| Right-click on the desktop | Cancel the slingshot or close the menu |
| Drag furniture | Move it (saved automatically) |
| Tray icon → right-click | Settings…, Reset cats, Reset furniture, Reload wallpaper, Quit |
| Tray icon → double-click | Open Settings |

## Install

**Download** from [Releases](https://github.com/SneakyTran/petpeek/releases):

- **Windows:** the installer or the portable `.exe`. The build is unsigned, so SmartScreen may say "Windows protected your PC" → *More info* → *Run anyway*.
- **macOS:** the `.dmg` (Apple Silicon `arm64` or Intel `x64`). The build is unsigned: on first launch right-click the app → *Open*, or run `xattr -dr com.apple.quarantine "/Applications/PetPeek.app"`. The app lives in the menu bar (no Dock icon). On macOS use **Option**+drag instead of Ctrl+drag for the slingshot (Ctrl+click is a right-click there).

**Run from source** (needs [Node.js](https://nodejs.org/) 18 or newer):

```bash
git clone https://github.com/SneakyTran/petpeek.git
cd petpeek
npm install
npm start
```

The app runs in the system tray. To stop it, use **Quit** in the tray menu. Quitting this way also repaints your normal desktop.

## Settings

Open the settings from **tray icon → Settings…** or by double-clicking the tray icon. Changes apply right away.

- **Character set:** pick a species and colour variant. Each set is one big pet plus matching kittens.
- **Kittens:** 0–12.
- **Size:** 40–100%.
- **Furniture:** drag props onto a mini-map of your screen, move them, or remove them. You can also reset to the default layout.
- **Language:** "System default" or any of the 13 languages.

- **Layer (macOS):** above windows (interactive) or behind windows (look only). Changing it restarts the app.

Settings are saved to `config.json` in Electron's `userData` folder (`%APPDATA%\PetPeek\` on Windows, `~/Library/Application Support/PetPeek/` on macOS).

## Languages

English · Tiếng Việt · 简体中文 · 繁體中文 · 日本語 · 한국어 · Español · Français · Deutsch · Português (Brasil) · Русский · Bahasa Indonesia · ไทย

"System default" picks a language from your system locale. Any string that is missing in a language falls back to English.

## How it works

- **Platform layer.** `desktop.js` picks `desktop-win.js` on Windows and `desktop-overlay.js` elsewhere.
- **Windows: wallpaper layer.** `desktop-win.js` uses [koffi](https://koffi.dev/) to call `user32.dll`. It sends Progman the undocumented `0x052C` message so that Explorer creates the `WorkerW` window behind the icons. Then it calls `SetParent` to move the frameless Electron window into that `WorkerW`. This works with both the Windows 11 24H2+ layout and the older top-level layout. Explorer stops painting the wallpaper there, so the app draws your wallpaper itself (it reads `SPI_GETDESKWALLPAPER` plus the style and fit settings from the registry).
- **Input.** Windows on the wallpaper layer never get mouse events. The main process sends the cursor position to the page every ~16 ms. A `WH_MOUSE_LL` low-level hook catches left and right clicks that land on a pet, a prop or the menu, and blocks them so Explorer never sees the click and doesn't start a selection rectangle. All other clicks pass through normally.
- **macOS: overlay.** A transparent, always-on-top (or desktop-level) window that ignores the mouse except while the cursor is over a pet, prop or menu; the page reports its own button presses. Set `PETPEEK_OVERLAY=1` to try this mode on Windows.
- **Physics.** `pet.js` has its own fixed-step simulation (120 Hz). It handles gravity, throwing, platforms, stacking, knock-over and the dizzy state. There is no physics library.

## Project structure

| File | Purpose |
|---|---|
| `main.js` | Electron main process: windows, tray, config, mouse polling, hook click routing |
| `desktop.js` | Win32 via koffi: WorkerW reparenting, wallpaper path, low-level mouse hook |
| `index.html` / `pet.js` | Desktop layer page: wallpaper, pets, physics, menu, slingshot, furniture |
| `preload.js` | IPC bridge for the desktop page |
| `settings.html` / `settings.js` / `settings-preload.js` | Settings window |
| `assets.js` | SVG rig for the pets, the cat colour sets and the furniture props |
| `species.js` | Non-cat species (capybara, hippo, fox, lion, dog, parrot) |
| `i18n.js` | UI strings and language resolution (shared by main and pages) |

## Contributing

Issues and PRs are welcome. Every change goes through an issue and a pull request, and nobody pushes to `main` directly. Read **[CONTRIBUTING.md](CONTRIBUTING.md)** for the fork → branch → PR flow. The short version is below.

**Add a species or colour set.** Cat colours are entries in `ASSETS.sets` in `assets.js`. For a new animal, add an entry in `species.js`. Each animal uses the same eye rig and draws its own head, muzzle and body:

```js
A.species.push({ id: 'panda', name: 'Panda' });
A.sets.push({
  id: 'panda', species: 'panda', name: 'Panda', note: 'Black-and-white bamboo fan.',
  fur: '#F4F4F0', white: '#FFFFFF', ear: '#222',
  head: (s, small) => `<ellipse cx="60" cy="58" rx="54" ry="44" fill="${s.fur}"/>`, // 120-unit box, eyes at y≈62
  front: () => `<ellipse cx="60" cy="92" rx="6" ry="4" fill="#222"/>`,
  bodyFn: (s) => `<path d="M60 84C41 84 32 102 30 120C28 137 35 146 47 146H73C85 146 92 137 90 120C88 102 79 84 60 84Z" fill="${s.fur}"/>`,
});
```

**Add a translation.** In `i18n.js`, add the language to `LANGS` and add a matching block in `S`. You only need the keys you translate, because missing ones fall back to English:

```js
const LANGS = { /* … */ it: 'Italiano' };
const S = {
  /* … */
  it: { 'tray.settings': 'Impostazioni…', 'tray.quit': 'Esci', 'menu.sling': 'Fionda' /* … */ },
};
```

Copy the full list of keys from the `en` block. If the locale needs special matching (like `zh-HK` → `zh-TW`), add it in `resolve()`.

## Known limitations

- **Linux isn't packaged yet.** The overlay mode should work on X11 desktops; Wayland doesn't allow it. PRs welcome.
- **macOS: pets can't sit behind the desktop icons.** Finder's icon layer catches clicks there, so the interactive mode sits above windows instead. The macOS build is tested less than Windows; please report issues.
- **Primary monitor only.** Pets and the painted wallpaper cover the primary display. Other monitors are left alone.
- **Explorer restarts.** If `explorer.exe` restarts or crashes, the pet window can lose its connection to the desktop. Quit from the tray and start the app again.
- **Wallpaper changes aren't tracked live.** The app copies the wallpaper once at startup. Slideshows, Spotlight or a manual change won't show up until you click **tray → Reload wallpaper**.
- **Simple wallpaper modes only.** Span and per-monitor wallpapers aren't reproduced exactly.
- **Low-level mouse hook.** Some antivirus or anti-cheat tools flag apps that install `WH_MOUSE_LL`. The hook only blocks clicks that land on pets, props or the menu.
- **Changing Size** reloads the desktop page, so the pets reset to their starting positions.

## Credits

Inspired by a desktop-pet video. All characters and furniture are original SVG drawn for this project. No third-party art is included.

## License

[MIT](LICENSE) © 2026 SneakyTran
