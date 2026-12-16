# Contributing to PetPeek

Thanks for helping. This is a small hobby project. It is maintained by [@SneakyTran](https://github.com/SneakyTran), who reviews and merges every change.

## Ground rules

- **Nobody pushes to `main` directly.** Every change goes through a pull request.
- **Start with an issue.** Open a new issue, or comment on an existing one, before you write code. This keeps you from spending time on something that won't be merged.
- **Every PR references its issue** with `Closes #123` (or `Refs #123` if the PR doesn't fully resolve it).
- **The owner reviews and merges.** PRs need an approval from the code owner. Please don't ask for admin access.
- Keep PRs small and focused: one feature, one fix, or one translation each.

## Workflow

1. **Open an issue.** Use the bug report, feature request or new species form. Wait for a quick 👍 on larger changes.
2. **Fork** the repo to your account.
3. **Create a branch** from `main`:
   ```bash
   git checkout -b feat/panda-species   # or fix/…, i18n/…, docs/…
   ```
4. **Make your change** and test it locally (Windows 10/11 or macOS):
   ```bash
   npm install
   npm start
   ```
   Check the pets on the desktop and in the Settings window, then quit from the tray menu.
5. **Open a pull request** against `main` and fill in the template. It must include `Closes #<issue>`. Add a screenshot or GIF for any visual change.
6. **Address review comments** by pushing more commits to the same branch. The owner squash-merges when it's ready.

## Adding a species or colour set

All art is inline SVG strings. The project uses no image files and no third-party art. Please only submit art you drew yourself.

- **New cat colour:** add an entry to `ASSETS.sets` in `assets.js`. Copy an existing cat (for example `midnight`) and change `id`, `name`, `note`, `fur`, `ear`, `white` and optionally `stroke`.
- **New animal:** add it in `species.js`. Every animal shares the same eye rig and draws its own head, muzzle (`front`) and body:

```js
A.species.push({ id: 'panda', name: 'Panda' });
A.sets.push({
  id: 'panda', species: 'panda', name: 'Panda', note: 'Black-and-white bamboo fan.',
  fur: '#F4F4F0', white: '#FFFFFF', ear: '#222',
  // 120-unit-wide head box; the big pet's eyes sit around y = 62. `small` is true for kittens.
  head: (s, small) => `<ellipse cx="60" cy="58" rx="54" ry="44" fill="${s.fur}"/>`,
  front: () => `<ellipse cx="60" cy="92" rx="6" ry="4" fill="#222"/>`,
  bodyFn: (s) => pear(s.fur) + feet('#222'),   // helpers defined at the top of species.js
});
```

Check the big pet and the kittens at sizes 40% and 100%, and check the dizzy and blink states.

## Adding a translation

1. In `i18n.js`, add the language code and native name to `LANGS`.
2. Add a block with the same code to `S`. Copy the `en` block and translate the values. Keep the keys as they are.
3. Missing keys fall back to English. A partial translation still works, but please aim for complete.
4. If your locale needs special matching (like `zh-HK` → `zh-TW`), add it in `resolve()`.

```js
const LANGS = { /* … */ it: 'Italiano' };
const S = {
  /* … */
  it: { 'tray.settings': 'Impostazioni…', 'tray.quit': 'Esci', 'menu.sling': 'Fionda' /* … */ },
};
```

Open the Settings window to check that the longer strings still fit.

## Code style

- Plain JavaScript with no build step, no framework and no new runtime dependencies unless discussed in an issue first.
- Match the surrounding style: 2-space indent, single quotes, short comments that explain *why*.
- Keep Win32 code in `desktop.js`. Never let the mouse hook block a click it doesn't own.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
