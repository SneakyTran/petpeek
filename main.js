const { app, BrowserWindow, screen, Tray, Menu, nativeImage, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const desktop = require('./desktop');
const i18n = require('./i18n');
const updater = require('./updater');

let win, tray, poll, settingsWin = null, catching = false;

// Settings live in userData/config.json. props: [{ kind, x, y }] in pet-window pixels, null = default layout.
const DEFAULTS = { lang: 'en', layer: 'top', set: 'midnight', kittens: 7, size: 0.6, props: null };
const langCode = () => i18n.resolve(config.lang, app.getLocale());
const t = (k) => i18n.make(langCode())(k);
// what the pages receive: the stored config plus the resolved language code
const pageConfig = () => ({ ...config, locale: langCode(), overlay: desktop.overlay, platform: process.platform });
let config = { ...DEFAULTS };
const configFile = () => path.join(app.getPath('userData'), 'config.json');
function loadConfig() {
  // one-time move from the pre-rename folder (cat-desktop-pet) so settings survive the rename
  const old = path.join(app.getPath('appData'), 'cat-desktop-pet', 'config.json');
  try { if (!fs.existsSync(configFile()) && fs.existsSync(old)) { fs.mkdirSync(path.dirname(configFile()), { recursive: true }); fs.copyFileSync(old, configFile()); } } catch { /* ignore */ }
  try { config = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(configFile(), 'utf8')) }; } catch { config = { ...DEFAULTS }; }
}
function saveConfig() {
  try { fs.writeFileSync(configFile(), JSON.stringify(config, null, 1)); } catch (e) { console.log('config save failed', e.message); }
}
function screenInfo() {
  const d = screen.getPrimaryDisplay();
  return { width: d.bounds.width, height: d.bounds.height, floor: d.workArea.y + d.workArea.height - d.bounds.y };
}
function toSettings() {
  if (settingsWin && !settingsWin.isDestroyed()) settingsWin.webContents.send('config', { config: pageConfig(), screen: screenInfo() });
}
function setConfig(patch) {
  const resize = 'size' in patch && patch.size !== config.size;
  const relaunch = 'layer' in patch && patch.layer !== config.layer;
  config = { ...config, ...patch };
  saveConfig();
  if (relaunch) { app.relaunch(); app.exit(0); return; }   // the window type can only be set at creation
  if (win && !win.isDestroyed()) { if (resize) win.webContents.reload(); else win.webContents.send('config', pageConfig()); }
  if ('lang' in patch) { buildTray(); if (settingsWin && !settingsWin.isDestroyed()) settingsWin.setTitle('PetPeek – ' + t('set.title')); }
  toSettings();
}

function openSettings() {
  if (settingsWin && !settingsWin.isDestroyed()) { settingsWin.show(); settingsWin.focus(); return; }
  settingsWin = new BrowserWindow({
    width: 1000, height: 760, minWidth: 820, minHeight: 600, title: 'PetPeek – ' + t('set.title'), autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.png'), backgroundColor: '#F4F1EA',
    webPreferences: { preload: path.join(__dirname, 'settings-preload.js') },
  });
  settingsWin.loadFile('settings.html');
  settingsWin.webContents.on('console-message', (_e, level, msg, line) => { if (level >= 2) console.log('[settings]', msg, 'line', line); });
  settingsWin.on('closed', () => { settingsWin = null; });
}
let rects = [], grabbing = false, pendingGrab = null, captureRight = false, menuOpen = false, rightDown = false, pendingRight = false, pendingOutside = false;

function readReg(key, name) {
  try {
    const out = execFileSync('reg', ['query', key, '/v', name], { encoding: 'utf8' });
    const m = out.match(new RegExp(name + '\\s+REG_\\w+\\s+(.*)'));
    return m ? m[1].trim() : '';
  } catch { return ''; }
}

// Copy the current wallpaper next to the app so the page can show it.
function wallpaperInfo() {
  // the overlay is transparent, so the real desktop shows through
  if (desktop.overlay) return { url: '', size: 'auto', repeat: 'no-repeat', color: 'transparent' };
  const src = desktop.wallpaper();
  let file = '';
  if (src) {
    file = path.join(app.getPath('userData'), 'wallpaper-' + Date.now() + '.img');
    for (const f of fs.readdirSync(app.getPath('userData'))) if (f.startsWith('wallpaper-')) fs.rmSync(path.join(app.getPath('userData'), f), { force: true });
    fs.copyFileSync(src, file);
  }
  const style = readReg('HKCU\\Control Panel\\Desktop', 'WallpaperStyle');
  const tile = readReg('HKCU\\Control Panel\\Desktop', 'TileWallpaper');
  const fit = { '10': 'cover', '6': 'contain', '2': '100% 100%', '22': 'cover', '0': 'auto' }[style] || 'cover';
  const rgb = (readReg('HKCU\\Control Panel\\Colors', 'Background') || '0 0 0').split(/\s+/).map(Number);
  return { url: file ? 'file:///' + file.replace(/\\/g, '/') : '', size: fit, repeat: tile === '1' ? 'repeat' : 'no-repeat', color: `rgb(${rgb.join(',')})` };
}

function geometry() {
  const d = screen.getPrimaryDisplay();
  return { width: d.bounds.width, height: d.bounds.height, floor: d.workArea.y + d.workArea.height - d.bounds.y, wallpaper: wallpaperInfo() };
}

function create() {
  const d = screen.getPrimaryDisplay();
  // macOS/Linux: 'top' = interactive overlay above windows, 'desktop' = behind all windows (look only)
  const behind = desktop.overlay && config.layer === 'desktop';
  win = new BrowserWindow({
    x: d.bounds.x, y: d.bounds.y, width: d.bounds.width, height: d.bounds.height,
    frame: false, show: false, skipTaskbar: true, resizable: false, focusable: false,
    backgroundColor: desktop.overlay ? '#00000000' : '#000000',
    ...(desktop.overlay ? { transparent: true, hasShadow: false, enableLargerThanScreen: true, acceptFirstMouse: true, movable: false } : {}),
    ...(behind ? { type: 'desktop' } : {}),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
  });
  if (desktop.overlay) {
    win.setIgnoreMouseEvents(true, { forward: true });
    if (!behind) win.setAlwaysOnTop(true, 'floating');
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
  }
  win.loadFile('index.html');
  win.webContents.on('console-message', (_e, level, msg, line) => { if (level >= 2) console.log('[page]', msg, 'line', line); });
  win.once('ready-to-show', () => {
    const layout = desktop.attach(win, Math.round(d.bounds.width * d.scaleFactor), Math.round(d.bounds.height * d.scaleFactor));
    console.log(desktop.overlay ? 'overlay mode: ' + (behind ? 'behind windows' : 'above windows') : 'attached to wallpaper layer: ' + layout);
    win.showInactive();
  });

  // The wallpaper layer gets no mouse input, so feed it global mouse state.
  poll = setInterval(() => {
    if (!win || win.isDestroyed()) return;
    const p = screen.getCursorScreenPoint();
    if (desktop.overlay && !behind) {
      // only catch the mouse over something interactive; everywhere else clicks fall through
      const x = p.x - d.bounds.x, y = p.y - d.bounds.y;
      const over = grabbing || rects.some((r) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]);
      if (over !== catching) { catching = over; win.setIgnoreMouseEvents(!over, { forward: true }); }
    }
    win.webContents.send('mouse', { x: p.x - d.bounds.x, y: p.y - d.bounds.y, down: grabbing, grab: pendingGrab, right: pendingRight, outside: pendingOutside });
    pendingGrab = null; pendingRight = false; pendingOutside = false;
  }, 16);
}

ipcMain.handle('geometry', () => geometry());
// overlay mode: the page reports its own button presses (there is no global hook)
ipcMain.on('dom-mouse', (_e, m) => {
  if (m.type === 'down') { grabbing = true; pendingGrab = { x: m.x, y: m.y, ctrl: m.ctrl }; }
  else if (m.type === 'up') grabbing = false;
  else if (m.type === 'right') pendingRight = true;
});
ipcMain.on('config:get-sync', (e) => { e.returnValue = pageConfig(); });
ipcMain.handle('settings:get', () => ({ config: pageConfig(), screen: screenInfo(), langs: i18n.LANGS }));
ipcMain.on('settings:set', (_e, patch) => setConfig(patch));
ipcMain.on('props-moved', (_e, list) => { config.props = list; saveConfig(); toSettings(); });
ipcMain.on('rects', (_e, r) => { rects = r.rects; captureRight = r.right; menuOpen = r.menu; });

// Swallow the press/release that grabs a cat so Explorer never starts a selection box.
function onHookClick(msg, phys, overDesktop) {
  const d = screen.getPrimaryDisplay();
  if (msg === 0x0201) {
    if (!overDesktop) return false;
    const p = screen.screenToDipPoint(phys);
    const x = p.x - d.bounds.x, y = p.y - d.bounds.y;
    const hit = rects.some((r) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]);
    if (!hit) { if (menuOpen || captureRight) pendingOutside = true; return false; }
    grabbing = true;
    pendingGrab = { x, y, ctrl: desktop.ctrlDown() };
    return true;
  }
  if (msg === 0x0202 && grabbing) { grabbing = false; return true; }
  // right click cancels the slingshot / closes the menu
  if (msg === 0x0204 && (captureRight || menuOpen) && overDesktop) { rightDown = true; pendingRight = true; return true; }
  if (msg === 0x0205 && rightDown) { rightDown = false; return true; }
  return false;
}

// The update item changes with the check: "Check for updates…", "Checking…", "Update to version X…",
// "Downloading update… N%". A manual check always answers in a dialog; the automatic one stays quiet.
function updateItem() {
  const u = updater.state, fill = (k) => t(k).replace('{v}', u.version || '').replace('{p}', u.progress);
  if (u.status === 'checking') return { label: fill('tray.updateChecking'), enabled: false };
  if (u.status === 'downloading') return { label: fill('tray.updateDownloading'), enabled: false };
  if (u.status === 'available') return { label: fill('tray.updateAvailable'), click: offerUpdate };
  return { label: t('tray.update'), click: () => checkNow() };
}

async function checkNow() {
  const u = await updater.check();
  if (u.status === 'available') return offerUpdate();
  const msg = u.status === 'latest' ? t('upd.latest').replace('{v}', app.getVersion()) : t('upd.failed');
  dialog.showMessageBox({ type: u.status === 'latest' ? 'info' : 'warning', title: 'PetPeek', message: msg, buttons: [t('upd.ok')] });
}

async function offerUpdate() {
  const u = updater.state;
  const { response } = await dialog.showMessageBox({
    type: 'info', title: 'PetPeek', message: t('upd.availableMsg').replace('{v}', u.version).replace('{cur}', app.getVersion()),
    buttons: [updater.canInstall() ? t('upd.install') : t('upd.download'), t('upd.later')], defaultId: 0, cancelId: 1,
  });
  if (response === 0) updater.install();
}

function buildTray() {
  const u = updater.state;
  tray.setToolTip(u.status === 'available' ? `${t('tray.tip')} – ${t('tray.updateAvailable').replace('{v}', u.version)}` : t('tray.tip'));
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: t('tray.settings'), click: openSettings },
    { type: 'separator' },
    { label: t('tray.resetCats'), click: () => win.webContents.send('reset') },
    { label: t('tray.resetProps'), click: () => setConfig({ props: null }) },
    ...(desktop.overlay ? [] : [{ label: t('tray.wallpaper'), click: () => win.webContents.send('wallpaper', wallpaperInfo()) }]),
    { type: 'separator' },
    updateItem(),
    { label: t('tray.quit'), click: () => app.quit() },
  ]));
}

// one copy only: a second launch just opens Settings in the first
if (!app.requestSingleInstanceLock()) app.quit();
else app.on('second-instance', () => openSettings());

app.whenReady().then(() => {
  loadConfig();
  create();
  if (!desktop.overlay && !desktop.installMouseHook(onHookClick)) console.log('mouse hook failed');
  if (process.platform === 'darwin' && app.dock) app.dock.hide();   // menu-bar app, no Dock icon
  let icon = nativeImage.createFromPath(path.join(__dirname, 'icon.png'));
  if (process.platform === 'darwin') icon = icon.resize({ width: 18, height: 18 });
  tray = new Tray(icon);
  buildTray();
  updater.start(() => { if (tray && !tray.isDestroyed()) buildTray(); });
  tray.on('double-click', openSettings);
  if (process.argv.includes('--settings')) openSettings();
});

app.on('before-quit', () => {
  clearInterval(poll);
  desktop.removeMouseHook();
  if (win && !win.isDestroyed()) win.destroy();
  desktop.restoreWallpaper();
});
app.on('window-all-closed', () => app.quit());
