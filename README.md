<p align="center">
  <img src="./assets/midas/logo.svg" width="88" height="88" alt="Midas Code gem" />
</p>

<h1 align="center">Midas Code</h1>
<p align="center"><strong>The real coding-agent app, with Midas Megavault turned all the way up.</strong></p>

**Midas Code is an unofficial fork of [T3 Code](https://github.com/pingdotgg/t3code). It is not affiliated with, endorsed by, or maintained by T3 Tools, Inc.** The original MIT license and upstream attribution are preserved. Midas has its own name, gem artwork, desktop identity and casino interface.

This repository contains the actual upstream application and its history: agent providers, server, web client, Electron desktop client, terminal, source control, worktrees, approvals, settings and the other upstream packages. Midas Megavault lives inside that application and reacts to native provider activity.

[Source](https://github.com/How1337ItIs/midas-code) · [Issues](https://github.com/How1337ItIs/midas-code/issues) · [Architecture](./docs/internals/01_architecture.md) · [MIT license](./LICENSE)

## Midas Megavault

A dark purple, hot pink and gold casino treatment surrounds a native five-reel slot cabinet: gilded trim, animated reels, illuminated controls, collectible symbols, particle celebrations and jackpot reveals. The matching Midas theme is built into the regular app, including the chat workspace.

- **Actual agent completions earn rewards.** While a Midas client is open and observing a run, each newly observed successful native provider completion grants three spins and 75 XP. Persisted run IDs prevent repeated awards in that client, and the activity feed identifies the real thread that completed.
- **A playable cabinet.** Nine paylines, wild substitutions and expansion, scatter free spins, cascades up to 3×, a five-spin 2× fever mode, and a collectible every fifth spin. Duplicate collectibles grant 150 cosmetic credits.
- **A local wallet and collection.** New profiles receive 12 welcome spins and 1,280 cosmetic credits. The wallet, collection and preferences persist locally per browser origin or Electron profile. They are not account-wide or shared between devices.
- **Adjustable spectacle.** Sound starts muted, effects can be adjusted, and reduced motion follows the system preference initially. Spins are user-triggered. Optional auto play stops when the cabinet closes, the page is hidden, a jackpot lands or spins run out.
- **A showcase button.** Preview the jackpot celebration without changing the wallet.

Credits and spins are cosmetic game counters with no cash value. There are no deposits, purchases or cash payouts. Casino progress is stored locally in each client; it is separate from server-synced chat history. Clearing that local storage also clears the wallet and its reward history.

## Run from source

Install [Vite+](https://viteplus.dev/guide/) first. The `vp` tool uses the Node and package-manager versions pinned by this repository. You also need Git and at least one supported coding agent installed and signed in on your computer.

### macOS or Linux

```sh
git clone -c core.longpaths=true https://github.com/How1337ItIs/midas-code.git
cd midas-code
vp i
vp run dev --home-dir "$HOME/.midas-code/dev-source" --no-seed
```

### Windows PowerShell

```powershell
git clone -c core.longpaths=true https://github.com/How1337ItIs/midas-code.git
cd midas-code
vp i
vp run dev --home-dir "$env:USERPROFILE\.midas-code\dev-source" --no-seed
```

Open the **pairing URL printed by the dev runner**. A bare localhost address does not authenticate a new browser. Add a local project and choose an installed provider in Settings. For example, an existing Codex or Claude Code login can supply the underlying agent; see the upstream [provider setup guide](./docs/user/install.md#providers) for supported options.

The commands above start the real server and web app with hot reload. Midas Megavault is available from its native dock and the command palette. Complete a real provider turn to earn additional spins.

### Electron desktop development

From the repository root, start the desktop instead:

```sh
vp run dev:desktop --home-dir "$HOME/.midas-code/desktop-source" --no-seed
```

On Windows, use `"$env:USERPROFILE\.midas-code\desktop-source"` for that path. This launches the fork's Electron application from source. No signed Midas installer is supplied by this source change.

### Keep Midas and an existing T3 installation separate

The explicit `--home-dir` and `--no-seed` flags in the examples give this checkout its own state and skip importing an existing database. Keep them when using the upstream development runner: its unmodified implicit home and seeding rules still refer to T3 directories.

Built Midas desktop apps default to `~/.midas-code` for backend data and separate `midas-code` / `midas-code-dev` Electron profiles. They do not automatically read or copy upstream T3 credential profiles. An explicitly configured `T3CODE_HOME` still takes precedence for compatibility, so choose a Midas directory when setting it.

Internal `@t3tools/*` package names, `T3CODE_*` environment variables and the existing protocol remain compatible with upstream. The `t3` CLI name is also preserved internally. **The upstream `npx t3`, Homebrew, WinGet and app-store packages install the upstream application; use this checkout to run Midas.**

## Desktop builds and updates

The upstream packaging entry points remain available for building this checkout. For example:

```sh
vp run dist:desktop:artifact --platform win --target nsis --arch x64
vp run dist:desktop:artifact --platform mac --target dmg --arch arm64
vp run dist:desktop:artifact --platform linux --target AppImage --arch x64
```

Build on the supported host for the target platform. Signing, Apple entitlements, native dependencies and release credentials require the builder's own setup; consult the retained [operations documentation](./docs/operations/00_development.md).

Midas installers have their own application identity and artifact names. **Desktop update feeds are disabled by default.** The build only enables a GitHub feed when `T3CODE_DESKTOP_UPDATE_REPOSITORY` explicitly names a fork repository; `GITHUB_REPOSITORY` alone does not enable updates, and the official `pingdotgg/t3code` repository is rejected. A future Midas release pipeline can opt into `How1337ItIs/midas-code` after publishing compatible builds. The existing `T3CODE_DISABLE_AUTO_UPDATE` runtime option remains available.

## Mobile and hosted services

The complete upstream mobile source remains in the repository, but this customization targets the web and Electron clients. Native iOS/Android app names, bundle identifiers, authentication setup and store listings have not been republished as Midas products. Use the web client for the Midas interface on a phone.

The fork does not include ownership of T3's hosted services, signing certificates, application registrations or commercial infrastructure. Local provider/server operation remains the source-run path. Optional hosted integrations need their documented configuration and accounts; they should not be mistaken for services operated by Midas.

## Documentation and development

The retained upstream docs describe the original architecture and workflows. Their T3 names, official installers and hosted URLs remain historical/upstream references; use the Midas instructions above for this fork.

- [Architecture](./docs/internals/01_architecture.md)
- [Development runbook](./docs/operations/00_development.md)
- [Permission modes](./docs/user/permission-modes.md)
- [Source control](./docs/user/source-control.md)
- [Provider setup](./docs/user/install.md#providers)
- [Full documentation](./docs/README.md)

Follow [AGENTS.md](./AGENTS.md) and run the repository's changed-file checks before contributing:

```sh
vp run check:changed
```

## License and attribution

The application source is licensed under the [MIT License](./LICENSE), with the original copyright notice retained. See [TRADEMARK.md](./TRADEMARK.md) for the upstream trademark policy. T3 Code, T3 Connect and T3 Tools are upstream names used only for attribution and compatibility; this project is independently branded **Midas Code**.
