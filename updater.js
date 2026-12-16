// Update check for the tray menu. Asks GitHub for the latest release; no data about the user is sent.
// Windows installs download the new installer and run it (it closes PetPeek, installs, and starts it again).
// macOS and the portable .exe open the right download in the browser instead, because they cannot
// replace themselves without a paid code signature.
const { app, shell, net } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const REPO = 'SneakyTran/petpeek';
const DL = `https://github.com/${REPO}/releases/latest/download/`;
const AUTO_EVERY = 6 * 60 * 60 * 1000;

// status: idle | checking | latest | available | downloading | error
const state = { status: 'idle', version: null, progress: 0 };
let onChange = () => {};

const parse = (v) => String(v).replace(/^v/, '').split(/[.-]/).slice(0, 3).map((n) => parseInt(n, 10) || 0);
const newer = (a, b) => {
  const x = parse(a), y = parse(b);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
};
const set = (patch) => { Object.assign(state, patch); onChange(state); };

const portable = () => !!process.env.PORTABLE_EXECUTABLE_FILE;
// only an installed Windows build can update itself
const canInstall = () => process.platform === 'win32' && app.isPackaged && !portable();
const downloadUrl = () => {
  if (process.platform === 'darwin') return DL + `PetPeek-mac-${process.arch === 'arm64' ? 'arm64' : 'x64'}.dmg`;
  return DL + (portable() ? 'PetPeek-Portable.exe' : 'PetPeek-Setup.exe');
};

async function check() {
  if (state.status === 'checking' || state.status === 'downloading') return state;
  set({ status: 'checking' });
  try {
    const res = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'PetPeek-updater' },
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const { tag_name: tag } = await res.json();
    const version = String(tag).replace(/^v/, '');
    set(newer(version, app.getVersion()) ? { status: 'available', version } : { status: 'latest', version: app.getVersion() });
  } catch (e) {
    console.log('update check failed:', e.message);
    set({ status: 'error' });
  }
  return state;
}

// Windows installer: download it next to the temp files, run it, and quit so it can replace the app.
async function install() {
  if (!canInstall()) { shell.openExternal(downloadUrl()); return; }
  set({ status: 'downloading', progress: 0 });
  try {
    const res = await net.fetch(DL + 'PetPeek-Setup.exe');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const total = Number(res.headers.get('content-length')) || 0;
    const file = path.join(os.tmpdir(), `PetPeek-Setup-${state.version}.exe`);
    const out = fs.createWriteStream(file);
    const reader = res.body.getReader();
    let got = 0, shown = -1;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      got += value.length;
      if (!out.write(Buffer.from(value))) await new Promise((r) => out.once('drain', r));
      const pct = total ? Math.floor((got / total) * 100) : 0;
      if (pct !== shown && pct % 5 === 0) { shown = pct; set({ progress: pct }); }
    }
    await new Promise((r, j) => out.end((err) => (err ? j(err) : r())));
    spawn(file, ['--updated', '/S', '--force-run'], { detached: true, stdio: 'ignore' }).unref();
    app.quit();
  } catch (e) {
    console.log('update download failed:', e.message);
    set({ status: 'error' });
    shell.openExternal(downloadUrl());
  }
}

function start(listener) {
  onChange = listener;
  if (!app.isPackaged) return;                 // no background checks while developing
  setTimeout(check, 15000);
  setInterval(() => { if (state.status !== 'downloading') check(); }, AUTO_EVERY);
}

module.exports = { state, start, check, install, canInstall };
