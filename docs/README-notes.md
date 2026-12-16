# Maintainer notes (pre-release)

These are private notes for publishing. You can delete this file, or leave it in `docs/`, once the repo is live.

## Repo metadata

- **Name:** `petpeek`
- **Description:** `Big-eyed cats that live on your Windows desktop wallpaper, behind your icons. Stack, throw and slingshot them. Electron + Win32.`
- **Topics:** `desktop-pet`, `electron`, `windows`, `windows-11`, `cats`, `desktop-toy`, `wallpaper`, `workerw`, `koffi`, `svg`, `physics`, `virtual-pet`
- **Website:** the Releases page, until there is a landing page.
- **Social preview** (Settings → General): a 1280×640 still of the big cat with stacked kittens.
- Turn on **Discussions**, because `ISSUE_TEMPLATE/config.yml` links to them. Otherwise, remove that `contact_links` entry.

## Screenshots and GIF

Use [ScreenToGif](https://www.screentogif.com/). It's free and open source, and it records, edits and exports GIFs. ShareX (also free) works too.

1. Pick a clean, bright wallpaper and hide most desktop icons (right-click desktop → View → untick "Show desktop icons" can hide them all, but keep a few to show that the pets sit *behind* icons).
2. Record at 30 fps on a 1280×720 region near the taskbar.
3. Shots to record (10–15 s total, looping):
   - kittens hopping, and the big cat's eyes following the cursor
   - dragging a kitten onto the big cat's head and stacking 3 of them
   - throwing one so it lands dizzy with stars
   - the click menu, then a Ctrl+drag slingshot shot
   - a kitten on top of furniture
4. Export as `docs/demo.gif`. Keep it under ~8 MB (ScreenToGif → Save as → GIF, with "Detect unchanged pixels" turned on). Optionally export an MP4 for the release notes too.
5. Add stills: `docs/settings.png` (the Settings window) and one `docs/species.png` showing all species side by side.

**Never use anything from `ref/`.** Those are frames from a third-party video.

## First release checklist

- [ ] Do the cleanup items below
- [ ] `ref/` is listed in `.gitignore`. Run `git status` before the first commit and confirm no `ref/` files are staged.
- [ ] Record `docs/demo.gif`
- [ ] Make a 256×256 (or larger) icon, `build/icon.ico` or `build/icon.png`. The current `icon.png` is 32×32, which is fine for the tray but too small for the installer.
- [ ] Add the electron-builder config (below), run `npm run dist`, and test the portable `.exe` on a clean Windows 10 and Windows 11 machine
- [ ] Tag `v0.1.0`, then create a GitHub Release with the `.exe`, a short changelog and the GIF
- [ ] Mention SmartScreen in the release notes. The unsigned exe triggers "Windows protected your PC" → More info → Run anyway.
- [ ] Apply the repository protection settings below

### electron-builder snippet (portable .exe)

Install it with `npm i -D electron-builder`, then merge this into `package.json`. **Not applied, edit it yourself:**

```json
{
  "productName": "PetPeek",
  "author": "SneakyTran",
  "license": "MIT",
  "repository": "github:SneakyTran/petpeek",
  "scripts": {
    "start": "electron .",
    "dist": "electron-builder --win portable --x64"
  },
  "build": {
    "appId": "io.github.sneakytran.petpeek",
    "productName": "PetPeek",
    "files": [
      "*.js", "*.html", "icon.png", "package.json",
      "!ref/**", "!docs/**", "!dist/**"
    ],
    "asarUnpack": ["node_modules/koffi/**"],
    "win": {
      "target": [{ "target": "portable", "arch": ["x64"] }],
      "icon": "build/icon.ico"
    },
    "portable": { "artifactName": "PetPeek-${version}-portable.exe" },
    "directories": { "output": "dist" }
  }
}
```

Notes:
- `koffi` ships prebuilt native binaries, and unpacking them from asar is the safe choice.
- The app is named `petpeek` with productName `PetPeek`, so settings live in `%APPDATA%\PetPeek`. `main.js` copies an old `cat-desktop-pet\config.json` over once, from before the rename.
- `"start": "electron ."` already exists in `package.json`, so no change is needed there.

## Cleanup before publishing

1. **`main.js`: remove the `--shot=` debug block** (in `app.whenReady`, the `const shot = …` through `}, 2500);`). It writes PNGs to any path passed on the command line and is only a dev helper. The `--settings` flag is harmless and can stay; document it or remove it.
2. **`ref/` folder:** it holds third-party video frames (`clip_*`, `frames/`) and `settings-shot*.png`. It's git-ignored, but if possible move it out of the project folder entirely so it can't be added by accident.
3. **Single instance:** `main.js` has no `app.requestSingleInstanceLock()`. Launching the app twice creates two desktop layers and two mouse hooks. Add the lock, and have the second launch open Settings instead.
4. **Default language:** `DEFAULTS.lang` is `'en'`, so on first run the app ignores the system locale, even though Settings offers "System default". Consider changing it to `'auto'`.
5. **Explorer restart:** nothing listens for the `TaskbarCreated` message, so after an Explorer restart the pet window stays detached until the app restarts. This is documented in the README as a known limitation. A fix would re-run `desktop.attach()` when it happens.
6. **`package.json`:** add `license`, `repository` and `author` (see the snippet). `"private": true` is fine because it prevents an accidental `npm publish`.
7. **Electron version:** `^33.2.1` is now old and out of support. Consider bumping to a current major and re-testing koffi and the hook before the first release.
8. **Console logging:** the `console.log` calls in `main.js` are fine for a toy. No hard-coded user paths or personal data were found in the source. `desktop.js` only uses `%APPDATA%` to locate `TranscodedWallpaper`.
9. **Comment in `assets.js`:** "generated from the design canvas" refers to a private tool. Reword it or keep it, it's harmless.
10. **Don't commit:** `node_modules/`, `dist/`, `ref/`, `*.log`, and any `config.json` or `wallpaper-*.img` copied out of `%APPDATA%`. The user's wallpaper is personal.

## Repository protection

The goal is that nobody, including outside contributors, can push to `main`. Every change arrives as a PR that is linked to an issue and approved by the code owner (`.github/CODEOWNERS` → `* @SneakyTran`).

### Settings to apply (web UI)

**Settings → General**
- Pull Requests: allow **squash merging** only. Untick merge commits and rebase merging, so each PR becomes one clean commit.
- Tick **Automatically delete head branches**.
- Features: Issues on, Discussions on (see above), Wiki off, Projects optional.

**Settings → Collaborators and teams**
- Keep it **empty**. Outsiders contribute through forks and need no write access.

**Settings → Rules → Rulesets → New branch ruleset**, named `protect-main`:
- Enforcement: **Active**
- Target branches: **Default branch** (`main`)
- Bypass list: **Repository admin**, with the mode set to **"For pull requests only"**. This lets you merge your own PRs (GitHub doesn't let you approve your own PR), while direct pushes stay blocked for you too. Leave the list empty if you want to be blocked as well and are happy to use a second account for approvals.
- Rules:
  - ☑ **Restrict deletions**
  - ☑ **Block force pushes**
  - ☑ **Require linear history** (optional, but it matches squash-only)
  - ☑ **Require a pull request before merging**
    - Required approvals: **1**
    - ☑ **Dismiss stale pull request approvals when new commits are pushed**
    - ☑ **Require review from Code Owners**
    - ☑ **Require conversation resolution before merging**
  - (Later, once you add CI) ☑ Require status checks to pass

**Settings → Actions → General**
- Fork pull request workflows from outside collaborators: **Require approval for all external contributors**.
- Workflow permissions: **Read repository contents and packages permissions**. Untick "Allow GitHub Actions to create and approve pull requests".

> Rulesets and branch protection are free for **public** repos. For a **private** repo on the Free plan they show up but **aren't enforced**. Make the repo public first (or use Pro).

### Same thing with `gh api`

Run this after the repo exists and is public (`gh auth login` as SneakyTran):

```bash
REPO=SneakyTran/petpeek

# 1) Ruleset on the default branch
gh api -X POST "repos/$REPO/rulesets" --input - <<'JSON'
{
  "name": "protect-main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "bypass_actors": [
    { "actor_id": 5, "actor_type": "RepositoryRole", "bypass_mode": "pull_request" }
  ],
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "required_linear_history" },
    { "type": "pull_request",
      "parameters": {
        "required_approving_review_count": 1,
        "dismiss_stale_reviews_on_push": true,
        "require_code_owner_review": true,
        "require_last_push_approval": false,
        "required_review_thread_resolution": true
      } }
  ]
}
JSON

# 2) Merge settings: squash only, delete branches after merge, no wiki
gh api -X PATCH "repos/$REPO" \
  -F allow_squash_merge=true -F allow_merge_commit=false -F allow_rebase_merge=false \
  -F delete_branch_on_merge=true -F has_wiki=false -F has_discussions=true

# 3) Actions: require approval before running workflows from any external contributor's fork PR
gh api -X PUT "repos/$REPO/actions/permissions/fork-pr-contributor-approval" \
  -f approval_policy=all_external_contributors

# 4) Actions: read-only GITHUB_TOKEN, cannot approve PRs
gh api -X PUT "repos/$REPO/actions/permissions/workflow" \
  -f default_workflow_permissions=read -F can_approve_pull_request_reviews=false

# 5) Verify
gh api "repos/$REPO/rulesets" --jq '.[] | {id, name, enforcement}'
gh api "repos/$REPO/collaborators" --jq '.[].login'   # should list only SneakyTran
```

- `actor_id: 5` with `RepositoryRole` is the built-in **Repository admin** role. Remove the `bypass_actors` entry (use `[]`) to block yourself too.
- To change the ruleset later, run `gh api repos/$REPO/rulesets` to get its `id`, then `gh api -X PUT repos/$REPO/rulesets/<id> --input file.json`.
