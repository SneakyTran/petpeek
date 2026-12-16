// Platform layer. Windows pins the pet window into the wallpaper layer (desktop-win.js);
// macOS and Linux use a transparent click-through overlay (desktop-overlay.js).
// PETPEEK_OVERLAY=1 forces overlay mode on Windows too (handy for testing the macOS path).
const overlay = process.platform !== 'win32' || process.env.PETPEEK_OVERLAY === '1';
module.exports = overlay ? require('./desktop-overlay') : require('./desktop-win');
