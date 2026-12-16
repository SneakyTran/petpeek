// macOS / Linux: no wallpaper reparenting and no global mouse hook. The pet window is a
// transparent overlay; main.js makes it click-through except over pets, furniture and menus,
// and the page reports its own mouse buttons (see pet.js, "overlay input").
module.exports = {
  overlay: true,
  attach: () => 'overlay',
  wallpaper: () => '',
  restoreWallpaper: () => {},
  installMouseHook: () => false,
  removeMouseHook: () => {},
  ctrlDown: () => false,
};
