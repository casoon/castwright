# Changelog

All notable changes to this project are documented here, following
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [0.8.3] - 2026-12-27

### Changed

- **Site:** the project site uses the current shared theme (0.30.4): docs pages carry their last change date, the footer links castwright's casoon.de page, and the start pages load the hero cast as a file, so they pass the theme's script check.

### Fixed

- **Astro:** `<TerminalDemo style="…">` applies the style instead of dropping it.
- **exec:** the time a command runs on after its last output is part of the demo, capped by `idle`.
- **Player:** the cursor is visible, in the shape `terminal.cursor` asks for, and blinks while the demo plays.
- **Player:** `--castwright-font` sets the terminal's font, not only the window's, and every authored column stays visible whatever the font's width.
- **Player:** a marker after the last output is reached, at the end of the demo.
- **Player:** Play starts over after seeking to the end, instead of doing nothing visible.
- **Tape:** `Set Theme` with a JSON theme is applied, bare as VHS writes it or quoted.
- **Tape:** with `--allow-exec`, a `Sleep` or correction while a command is typed is kept, also by `--record`.
- **Vite:** editing a file that a demo shows with `show:` and the app imports updates both.

## [0.8.2] - 2026-12-09

### Added

- **CLI:** `castwright validate` writes GitHub Actions annotations (`::error` and `::warning` with file, line and column) to stdout when `GITHUB_ACTIONS` is `true`, and `CastwrightParseError` exposes `.reason` (the message without file/position/excerpt).

### Changed

- **CLI:** `castwright validate` and `castwright build` render parse errors through [`@casoon/runemark`](https://www.npmjs.com/package/@casoon/runemark) — heading `file:line:column`, reason, and source line under a caret, coloured on a TTY, plain text in a pipe, and windowed to the terminal width.
- **Site:** switched `/showcase/` to the interactive explorer layout on `@casoon/pages-theme@0.26.0` with 7 grouped examples (including `vhs.tape` and 0.8 player features), compiler notes, raw `asciicast v2` output, and reproducible how-to steps on both the explorer and every detail page.

## [0.8.1] - 2026-12-09

### Fixed

- **Player & Astro:** eliminate pre-upgrade FOUC flicker — above-the-fold inline `<castwright-demo>` elements mount synchronously in `connectedCallback`, re-fit once web fonts settle (`document.fonts.ready`), `<TerminalDemo />` ships built-in pre-upgrade dark terminal CSS, and `@casoon/castwright-player/styles.css` exports the same pre-upgrade stylesheet for non-Astro frameworks.

## [0.8.0] - 2026-12-09

### Added

- **DSL:** `{bg-#rrggbb}` true-colour background markup, plus `{inverse}` (SGR 7) and `{strikethrough}` (SGR 9) style tags.
- **Themes & Tape:** custom inline `terminal.theme` objects (`{ foreground, background, cursor?, palette? }`), and direct support for VHS JSON themes in `Set Theme`.
- **exec:** optional `shell` key on `exec:` steps (e.g. `bash` or `zsh`, default `/bin/sh`).
- **Exporters & CLI:** `--no-loop` for single-play SVGs (`animation-iteration-count: 1`), `--fps` and `--font-size` for GIF/MP4 (`agg`), `--flag=value` syntax and `--` end-of-options delimiter across `build`, `validate` and `dev`.
- **Player:** optional `fullscreen` attribute and option adds a fullscreen toggle button to the transport row (`Enter fullscreen` / `Exit fullscreen`), omitted where the Fullscreen API is unavailable.
- **Player:** `castwright:marker`, `castwright:seek` and `castwright:speedchange` DOM events, `[` / `]` keyboard shortcuts to jump between markers, and `ArrowUp` / `ArrowDown` / `PageUp` / `PageDown` keyboard support on the seek slider.
- **Astro:** `<TerminalDemo />` supports `fullscreen` and forwards extra HTML attributes (`id`, `data-*`, etc.) to `<castwright-demo>`.
- **show:** automatic language detection for common extensionless files and dotfiles (`Dockerfile`, `Makefile`, `Justfile`, `.bashrc`, `.zshrc`, `.profile`, `.env`).

### Changed

- **Player:** transport buttons now use crisp inline `<svg>` icons instead of Unicode symbols that rendered as emoji on mobile browsers; `aria-valuetext` also updates when switching markers within the same second.
- **Vite:** compiled demo modules are cached by file, source content and `show:` dependency timestamps so SSR + client builds do not re-run `exec:` or headless xterm twice.

## [0.7.0] - 2026-12-09

### Breaking

- **Compiler:** `key` steps now emit terminal output sequences instead of raw keyboard input bytes — `backspace` emits `\b \b` (actually erasing the previous character in xterm.js), `ctrl+c` emits `^C\r\n`, `ctrl+d` emits `^D\r\n`, `ctrl+l` clears the screen (`\x1b[2J\x1b[H`), and `escape` emits `""` instead of a bare `\x1b` that corrupted the following character.

### Added

- **Astro:** `<TerminalDemo />` forwards `speed`, `speedControl`, and `copy` props and accepts `poster="marker:<label>"` in TypeScript.
- **Player:** `HTMLElementTagNameMap` declaration for `<castwright-demo>`.

### Changed

- **Pages:** the project site uses the current shared theme (0.23.2).

### Fixed

- **Player:** the copy button excludes the inline `<script type="application/json" data-castwright-cast>` payload instead of copying raw JSON alongside the terminal text.
- **Player:** `.castwright-screen` sets `box-sizing: content-box` so global `border-box` resets no longer clip the bottom terminal row; screen and transport force `direction: ltr` on RTL pages; `controls="hover"` stays visible on touch-only devices (`@media (hover: none)`).
- **Player:** `prefers-reduced-motion: reduce` combined with `loop` no longer starts animating after scrolling out and back into view; `poster` at the end of a cast restarts cleanly on Play and honours `autoplay`; non-finite `seek()` inputs like `NaN` are ignored; `mount().destroy()` is idempotent and restores the host's original children; nested `<style>` elements are unmirrored cleanly under strict CSP; empty theme fields are omitted for xterm.js.
- **Astro:** `jsonForScript(undefined)` serialises as `null` instead of throwing, and `reservedHeightPx()` ignores non-positive or non-finite row counts.
- **Vite:** `handleHotUpdate` invalidates dependent demo modules when a `show:` snippet is edited in dev mode.
- **SVG & Raster:** pure alternate-screen casts no longer render blank SVGs; shrink-resize events clear ghost rows; headless terminals are always disposed in `try/finally`; `loopDelay` and `animation-duration` are clamped; signal-terminated `agg`/`ffmpeg` runs report the signal instead of `exit null`.
- **Parser, Tape & `show:`:** fixed emoji and CRLF source offsets, carriage-return `columnWidth()` resets, `env: null` validation, prototype lookups in CLI formats/commands and `.tape` keys, case-insensitive `Ctrl+c` and duration/repeat limits in `.tape`, `Set Padding ""`, uppercase extensions and `..`-prefixed filenames in `show:`, `show:` theme validation in `castwright validate`, and defensive copies in `resolveTheme()`.

### Security

- **CLI:** HTML-escape the filename in the `castwright dev` page template.
- **exec:** strip ANSI escape sequences before scanning output for secrets and home-directory paths so coloured tokens no longer bypass warnings.


## [0.6.0] - 2026-11-08

### Breaking

- **show:** a `show:` file must live inside the project root (the working directory, or Vite's `root`); a path outside it is an error unless `--allow-show-outside-root` or the plugin option `allowShowOutsideRoot` is set. Shown text also gets the secret and home-directory warnings that `exec:` output has.
  Details: [DSL reference](https://casoon.github.io/castwright/docs/reference/dsl/).
- **Parser:** `pause` on a `wait` step is a positioned error instead of being silently ignored.

### Added

- **CLI:** `castwright --version` and per-command `--help`.
- **CLI:** `castwright validate` checks `show:` steps (file, `lines:` range, language) without running the highlighter.
- **CLI:** an `exec:` step on Windows stops with a clear "not supported on Windows" message instead of a spawn failure.
- **Cursor:** `terminal.cursor` takes effect — the cast carries it as DECSCUSR at t=0, and the SVG export draws block, bar or underline (no blink).
- **Player:** plays asciicast v3 recordings, honours `idle_time_limit`, skips truncated or malformed event lines with a warning, and rejects v1 and unknown versions with a clear error.
- **Player:** the progress bar is an accessible seek slider; while focus is inside the demo, Left/Right/Home/End seek and `k` toggles play/pause.
- **Player:** `castwright:ready`, `castwright:play`, `castwright:pause`, `castwright:ended` and `castwright:error` events, and `poster="marker:<label>"`.
- **Astro:** `<TerminalDemo src="…">` takes the accessibility fallback as slot content and warns at build time when none is given.
- **npm:** `node-pty` is declared as an optional peer dependency of `@casoon/castwright`.
- **Player:** marker ticks on the seek bar, plus `handle.markers` and `handle.seekToMarker(label)`; the slider's value text names the latest marker passed.
- **Player:** drag scrubbing on the seek bar for mouse, touch and pen; it pauses while dragging and restores the previous play state on release.
- **Player:** `speed` attribute and option (0.25–4×) and `handle.speed`; optional `speed-control` adds a labelled speed button to the transport row.
- **Player:** optional `copy` attribute adds a button that copies the terminal's final text, with an `aria-live` confirmation.

### Changed

- **Parser:** "unknown markup tag" hints at the `{{` escape for shell braces such as `awk '{print $1}'`.
- **Parser:** the `output` line-width warning measures terminal columns — escape sequences are ignored, wide characters and emoji count twice.
- **Record:** `--record` writes `raw` output as a double-quoted scalar.
- **Player:** changing attributes or `cast` on a mounted `<castwright-demo>` rebuilds the player; playback pauses in hidden tabs.
- **Astro:** the reserved height includes the title bar and transport row and honours `rows`, `chrome` and `controls`.
- **Pages:** the project site uses the current shared theme (0.12.6).
- **Contributors:** CI runs on Node 22 and 24 and builds on Windows and macOS; the publish gate runs the asciicast compatibility check; a tag creates a GitHub Release; issue and pull request templates and `SECURITY.md` added.

### Fixed

- **Compiler:** `output` with `delay > 0` no longer appends a newline the text did not have, so `--record` replays match the live screen.
- **Parser:** a double-quoted `output.raw` is no longer decoded twice — `"C:\\Users"` keeps its backslashes.
- **Parser:** error positions inside block and quoted scalars point at the offending character, including bad `raw` escapes.
- **SVG:** characters forbidden in XML 1.0 are dropped instead of producing a malformed file, and non-`#rrggbb` theme colours are rejected.
- **Record:** `--record` keeps comments written on an `exec:` step.
- **Tape:** a line edited with an unsupported key such as `Home` is typed but not run, and `Backspace` removes a whole grapheme.
- **CLI:** a missing or unwritable file prints `castwright: cannot read|write <file>: …` instead of a stack trace, and `castwright dev` checks the file exists.
- **Vite:** the plugin forwards YAML parse warnings and watches `show:` files before reading them, so creating a missing file recompiles the demo.
- **Player:** a looping demo no longer restarts or keeps playing after it scrolls out of view during the final-frame hold.
- **Player:** the terminal size is restored on seek, restart and loop after a recording's resize events.
- **Player:** switching `prefers-reduced-motion` on while a demo plays stops it and shows the final frame.
- **Player:** disconnecting restores the host element's attributes and `--castwright-*` properties; `controls="hover"` controls no longer capture clicks while invisible.

### Security

- **Astro:** the inline cast JSON no longer breaks out of its `<script>` block when a demo's output contains `</script>` or `<!--`.
- **Dependencies:** development and build dependencies updated to clear all `pnpm audit` advisories (Vitest 4, happy-dom 21, Vite 7.3.7, Astro 7.4.4 and their transitive packages); the published packages' runtime dependencies are unchanged.

## [0.5.2] - 2026-10-30

### Changed

- **Project page:** the start page now carries a release teaser and an FAQ (theme 0.11.1).

### Fixed

- **Compiler:** a closing `wait:` holds the final screen in the player and in the SVG, GIF and
  MP4 exports, before the loop hold; it used to be dropped.
  Details: [Player reference](https://casoon.github.io/castwright/docs/reference/player/).

## [0.5.1] - 2026-10-27

### Changed

- **Releases:** the packages are published from a tag workflow with npm Trusted Publishing (provenance, no stored token), after approval in the `npm` environment.

## [0.5.0] - 2026-10-26

### Added

- **SVG:** `--start final|beginning` chooses where the loop's first pass starts.
  Details: [CLI reference](https://casoon.github.io/castwright/docs/reference/cli/#formats).

### Changed

- **SVG:** opens on the finished screen, held for `--loop-delay`, and then plays from the
  beginning — instead of an almost empty terminal while the first command is typed.
  `--start beginning` keeps the old behaviour.
- **Project page:** the start page shows a scene as castwright's own animated SVG export,
  says who castwright is for, and explains the way from a `.terminal.yaml` file to the web
  player, SVG, GIF and MP4 in a diagram, also in the
  [documentation](https://casoon.github.io/castwright/docs/).

### Fixed

- **SVG:** after a `clear:` the previous screen stays up until the next prompt, instead of
  a blank terminal for the length of the step's pause.

## [0.4.0] - 2026-09-28

### Added

- `castwright build demo.tape --allow-exec --record` writes the recorded tape to a new
  `demo.terminal.yaml` next to it: each command as `run:` with exactly what it printed,
  hidden setup left out. The YAML then builds without running anything. An existing file
  is never overwritten.

### Changed

- `--record` no longer writes an empty `output:` step for a command that printed nothing.

### Fixed

- `@casoon/castwright` accepts Vite 8 as a peer. Astro 7 ships Vite 8, so installing
  `@casoon/astro-castwright` in an Astro 7 project warned about an unmet `vite` peer.

## [0.3.0] - 2026-09-26

### Added

- VHS `.tape` files as input: `castwright build`, `validate` and `dev` and the Vite plugin
  take them next to `*.terminal.yaml`. With `--allow-exec` each typed command runs as an
  `exec:` step and its output is recorded; commands typed between `Hide` and `Show` run
  silently before each visible one. A documented subset, listed in the VHS tapes
  reference.

## [0.2.1] - 2026-09-25

### Fixed

- `--record` no longer folds long lines when it rewrites the file: a recorded line stays
  exactly as the program printed it, and the rest of the file keeps its layout.

## [0.2.0] - 2026-09-25

The first release on npm: `@casoon/castwright`, `@casoon/castwright-player` and
`@casoon/astro-castwright`.

### Added

- DSL parser and `Script` IR: `*.terminal.yaml` with `run`, `type`, `key`, `output`,
  `wait`, `clear`, `prompt` and `marker`, inline colour markup, raw ANSI, and validation
  errors carrying file, line, column and the offending source line.
- Compiler from `Script` to asciicast v2, deterministic by construction: no wall clock, no
  unseeded randomness, grapheme-cluster typing, and snapshot tests over the whole example
  corpus to keep it that way.
- Seven bundled themes, embedded in the cast header so a `.cast` looks right wherever it
  is played.
- `castwright` CLI: `build`, `validate` and `dev`.
- `<castwright-demo>`, a framework-agnostic web player on xterm.js — lazy, pausing when
  scrolled out of view, with seek implemented as replay rather than a skip.
- Accessibility: the element's light-DOM children are the terminal's final text, generated
  at build time; the live terminal is hidden from assistive technology; reduced motion
  shows the final frame immediately; the terminal is never a keyboard trap.
- `chrome="none"` and `controls="hover"` for a bare looping demo that still has a real,
  focus-revealed pause control.
- Vite plugin at `@casoon/castwright/vite`, covering every bundler-based framework, and a
  thin Astro integration with `<TerminalDemo />` on top of it.
- A self-contained player bundle, so the no-bundler path needs no CDN.
- `castwright build --format svg`: one self-contained animated SVG — real text, the cast's
  theme, no script, reduced-motion aware — that plays inside a plain `<img>`, as a GitHub
  README embeds it. Each terminal line animates only when it changes, so a minute of demo
  is around 120 kB. `--no-chrome` and `--loop-delay` shape it.
- `--format gif` and `--format mp4`, through `agg` and `ffmpeg`, with an install hint when
  either is missing.
- `show:` puts a file on screen, syntax-highlighted at build time with Shiki (an optional
  peer dependency) — with `lines`, `lang` and `theme`.
- `exec:` runs a real command in a pseudo-terminal and records its output with real timing,
  only with `--allow-exec` / `allowExec: true`. `--record` writes the output back into the
  file as `run:` + `output: { raw }`, so the demo replays the same bytes on every build.
  node-pty is an optional peer dependency.
- The player works under a strict `style-src` (no `'unsafe-inline'`), such as Astro's
  hash-based CSP. In Firefox, 24-bit colours additionally need
  `style-src-attr 'unsafe-inline'`.

### Fixed

- Seeking or restarting during playback could leave two runs' worth of output on screen.
- Page styles now override the player's defaults (`castwright-demo { --castwright-… }`),
  as the theming guide describes.
- The window frame is as wide as the terminal instead of stretching across a wide page.
