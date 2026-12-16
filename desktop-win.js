// Win32 helpers: pin a window into the wallpaper layer (behind desktop icons)
// and read global mouse state, since that layer never receives mouse input.
const koffi = require('koffi');
const fs = require('fs');
const path = require('path');

const user32 = koffi.load('user32.dll');

const POINT = koffi.struct('POINT', { x: 'long', y: 'long' });
const EnumProc = koffi.proto('bool __stdcall EnumProc(intptr hwnd, intptr lParam)');

const FindWindowW = user32.func('intptr __stdcall FindWindowW(str16 cls, str16 name)');
const FindWindowExW = user32.func('intptr __stdcall FindWindowExW(intptr parent, intptr after, str16 cls, str16 name)');
const SendMessageTimeoutW = user32.func('intptr __stdcall SendMessageTimeoutW(intptr hwnd, uint msg, uintptr wp, intptr lp, uint flags, uint timeout, _Out_ uintptr *result)');
const EnumWindows = user32.func('bool __stdcall EnumWindows(EnumProc *cb, intptr lParam)');
const SetParent = user32.func('intptr __stdcall SetParent(intptr child, intptr parent)');
const SetWindowPos = user32.func('bool __stdcall SetWindowPos(intptr hwnd, intptr after, int x, int y, int cx, int cy, uint flags)');
const GetSystemMetrics = user32.func('int __stdcall GetSystemMetrics(int idx)');
const GetAsyncKeyState = user32.func('short __stdcall GetAsyncKeyState(int vk)');
const GetCursorPos = user32.func('bool __stdcall GetCursorPos(_Out_ POINT *pt)');
const WindowFromPoint = user32.func('intptr __stdcall WindowFromPoint(POINT pt)');
const GetClassNameW = user32.func('int __stdcall GetClassNameW(intptr hwnd, _Out_ uint16_t *buf, int max)');
const SystemParametersInfoGet = user32.func('bool __stdcall SystemParametersInfoW(uint action, uint param, _Out_ uint16_t *buf, uint winIni)');
const SystemParametersInfoSet = user32.func('bool __stdcall SystemParametersInfoW(uint action, uint param, str16 value, uint winIni)');

function className(hwnd) {
  const buf = new Uint16Array(256);
  const n = GetClassNameW(hwnd, buf, 256);
  return String.fromCharCode(...buf.slice(0, n));
}

function findWallpaperHost() {
  const progman = FindWindowW('Progman', null);
  const out = [0];
  // Ask Explorer to create the WorkerW that sits behind the icons.
  SendMessageTimeoutW(progman, 0x052C, 0xD, 0x1, 0, 1000, out);
  SendMessageTimeoutW(progman, 0x052C, 0, 0, 0, 1000, out);
  // Windows 11 24H2+: WorkerW is a child of Progman, below SHELLDLL_DefView.
  let worker = FindWindowExW(progman, 0, 'WorkerW', null);
  if (worker) return { host: worker, layout: 'child' };
  // Older layout: the top-level WorkerW right after the one holding the icons.
  const cb = koffi.register((hwnd) => {
    if (FindWindowExW(hwnd, 0, 'SHELLDLL_DefView', null)) worker = FindWindowExW(0, hwnd, 'WorkerW', null);
    return true;
  }, koffi.pointer(EnumProc));
  EnumWindows(cb, 0);
  koffi.unregister(cb);
  if (worker) return { host: worker, layout: 'toplevel' };
  return { host: progman, layout: 'progman' };
}

function hwndOf(win) {
  const b = win.getNativeWindowHandle();
  return b.length >= 8 ? Number(b.readBigUInt64LE(0)) : b.readUInt32LE(0);
}

// Physical-pixel rect of the primary monitor inside the virtual screen.
function attach(win, physW, physH) {
  const { host, layout } = findWallpaperHost();
  const hwnd = hwndOf(win);
  SetParent(hwnd, host);
  const vx = GetSystemMetrics(76), vy = GetSystemMetrics(77); // SM_XVIRTUALSCREEN / SM_YVIRTUALSCREEN
  // SWP_NOACTIVATE | SWP_SHOWWINDOW
  SetWindowPos(hwnd, 0, -vx, -vy, physW, physH, 0x0010 | 0x0040);
  return layout;
}

const DESKTOP_CLASSES = new Set(['SysListView32', 'SHELLDLL_DefView', 'Progman', 'WorkerW',
  'Chrome_WidgetWin_1', 'Chrome_RenderWidgetHostHWND', 'Intermediate D3D Window']);

function mouse() {
  const pt = {};
  GetCursorPos(pt);
  const under = WindowFromPoint(pt);
  return {
    down: (GetAsyncKeyState(0x01) & 0x8000) !== 0,
    overDesktop: DESKTOP_CLASSES.has(className(under)),
  };
}

function wallpaper() {
  const buf = new Uint16Array(520);
  SystemParametersInfoGet(0x0073, 520, buf, 0); // SPI_GETDESKWALLPAPER
  let p = String.fromCharCode(...buf).replace(/\0.*$/s, '');
  const transcoded = path.join(process.env.APPDATA || '', 'Microsoft', 'Windows', 'Themes', 'TranscodedWallpaper');
  if (!p || !fs.existsSync(p)) p = fs.existsSync(transcoded) ? transcoded : '';
  return p;
}

// Re-applying the current wallpaper makes Explorer repaint the desktop on exit.
function restoreWallpaper() {
  const p = wallpaper();
  if (p) SystemParametersInfoSet(0x0014, 0, p, 0x02); // SPI_SETDESKWALLPAPER, SPIF_SENDCHANGE
}

// Low-level mouse hook: lets us swallow the click that grabs a cat, so the
// desktop icon view never sees it and doesn't draw its selection rectangle.
const MSLLHOOKSTRUCT = koffi.struct('MSLLHOOKSTRUCT', { pt: POINT, mouseData: 'uint32', flags: 'uint32', time: 'uint32', extra: 'uintptr' });
const LowLevelMouseProc = koffi.proto('intptr __stdcall LowLevelMouseProc(int code, uintptr wp, void *lp)');
const SetWindowsHookExW = user32.func('intptr __stdcall SetWindowsHookExW(int id, LowLevelMouseProc *proc, intptr hmod, uint32 thread)');
const CallNextHookEx = user32.func('intptr __stdcall CallNextHookEx(intptr hhk, int code, uintptr wp, void *lp)');
const UnhookWindowsHookEx = user32.func('bool __stdcall UnhookWindowsHookEx(intptr hhk)');
const kernel32 = koffi.load('kernel32.dll');
const GetModuleHandleW = kernel32.func('intptr __stdcall GetModuleHandleW(str16 name)');

let hook = 0, hookCb = null;
// handler(msg, {x, y} physical, overDesktop) -> true to swallow the event
function installMouseHook(handler) {
  hookCb = koffi.register((code, wp, lp) => {
    if (code >= 0 && (wp === 0x0201 || wp === 0x0202 || wp === 0x0204 || wp === 0x0205)) {
      try {
        const info = koffi.decode(lp, MSLLHOOKSTRUCT);
        const over = DESKTOP_CLASSES.has(className(WindowFromPoint(info.pt)));
        if (handler(wp, info.pt, over)) return 1;
      } catch (e) { /* never block the mouse on an error */ }
    }
    return CallNextHookEx(hook, code, wp, lp);
  }, koffi.pointer(LowLevelMouseProc));
  hook = SetWindowsHookExW(14, hookCb, GetModuleHandleW(null), 0); // WH_MOUSE_LL
  return hook !== 0;
}
function removeMouseHook() {
  if (hook) UnhookWindowsHookEx(hook);
  hook = 0;
  if (hookCb) koffi.unregister(hookCb);
  hookCb = null;
}

const ctrlDown = () => (GetAsyncKeyState(0x11) & 0x8000) !== 0;

module.exports = { overlay: false, attach, mouse, wallpaper, restoreWallpaper, installMouseHook, removeMouseHook, ctrlDown };
