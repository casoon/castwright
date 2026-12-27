# @casoon/castwright

## 0.8.3

### Patch Changes

- 99b6d1d: Fix behaviour that was documented but did not work:
  
  - **Core:** JSON themes in `Set Theme`, `Sleep` between `Type` and `Enter` with `--allow-exec`, the time an `exec:` command runs on after its last output, and hot updates for a file that is both shown and imported.
  - **Player:** a visible cursor in the authored shape, `--castwright-font` in the terminal, markers after the last output, and Play after seeking to the end.
  - **Astro:** the `style` prop of `<TerminalDemo />`.
- Updated dependencies [99b6d1d]
  - @casoon/castwright-player@0.8.3

## 0.8.1

### Patch Changes

- 2b09171: Eliminate pre-upgrade FOUC flicker on `<castwright-demo>`:
  
  - **Player:** mount above-the-fold inline casts synchronously in `connectedCallback()` instead of waiting for an async `IntersectionObserver` tick, re-fit when `document.fonts.ready` settles, and export `@casoon/castwright-player/styles.css` for flicker-free pre-upgrade styling in non-Astro frameworks.
  - **Astro:** `<TerminalDemo />` now ships built-in pre-upgrade CSS (`:not([data-chrome])`) and inline `--castwright-cast-bg`/`--castwright-cast-fg` variables so the dark terminal frame renders immediately on SSR paint.
- Updated dependencies [2b09171]
  - @casoon/castwright-player@0.8.1

## 0.8.0

### Minor Changes

- 22671a3: Add fullscreen toggle, richer player events and shortcuts, inline SVG icons, CLI `--flag=value` / `--` support, extensionless `show:` filenames, and Vite SSR caching:
  
  - **Player:** optional `fullscreen` attribute/option, `castwright:marker` / `castwright:seek` / `castwright:speedchange` events, `[` / `]` marker jump shortcuts, `ArrowUp`/`ArrowDown`/`PageUp`/`PageDown` on the seek slider, inline `<svg>` transport icons, and immediate `aria-valuetext` updates on marker changes.
  - **Astro:** add `fullscreen` prop and forward extra HTML attributes (`id`, `data-*`, etc.) in `<TerminalDemo />`.
  - **Core / CLI / Vite / Exporters:** add `{bg-#rrggbb}`, `{inverse}` and `{strikethrough}` markup tags; support custom inline `terminal.theme` objects and VHS JSON themes; add `shell:` option on `exec:` steps; add `--no-loop` for SVG and `--fps`/`--font-size` for GIF/MP4; support `--flag=value` and `--` delimiter in CLI commands; detect common extensionless files (`Dockerfile`, `Makefile`, `Justfile`, `.bashrc`, `.zshrc`, `.env`) in `show:`; and cache compiled modules in the Vite plugin to avoid duplicate SSR/client work.

### Patch Changes

- Updated dependencies [22671a3]
  - @casoon/castwright-player@0.8.0

## 0.7.0

### Minor Changes

- b034329: Fix bugs across the player, Astro component, CLI, Vite plugin, exporters, parser, and tape frontend (including breaking output-byte fix for `key:` steps):
  
  - **Compiler (breaking):** `key` steps now emit terminal output sequences (`backspace` → `\b \b`, `ctrl+c` → `^C\r\n`, `ctrl+d` → `^D\r\n`, `ctrl+l` → `\x1b[2J\x1b[H`, `escape` → `""`) so they render properly in xterm.js instead of being ignored or corrupting subsequent bytes.
  
  - **Player:** exclude inline `<script data-castwright-cast>` JSON from the copy button, set `box-sizing: content-box` and `direction: ltr` on `.castwright-screen`, keep `controls="hover"` usable on touch devices, prevent `prefers-reduced-motion` + `loop` from animating on scroll-back, handle end-of-cast `poster` and `seek(NaN)`, make `mount().destroy()` idempotent and restore children, unmirror nested `<style>` nodes under CSP, omit empty theme fields, and add `HTMLElementTagNameMap`.
  - **Astro:** add `speed`, `speedControl`, and `copy` props to `<TerminalDemo />`, widen `poster` to `number | string`, and harden `jsonForScript` / `reservedHeightPx`.
  - **Core / CLI / Vite / Exporters:** add `handleHotUpdate` for `show:` files in the Vite plugin, escape HTML in `castwright dev`, strip ANSI before `exec:` secret warnings, fix alternate-screen and shrink-resize SVG output, guard prototype lookups in CLI and `.tape`, validate `show:` themes and uppercase extensions, and fix emoji/CRLF parser offsets and `columnWidth()` carriage-return handling.

### Patch Changes

- Updated dependencies [b034329]
  - @casoon/castwright-player@0.7.0

## 0.6.0

### Minor Changes

- 879470e: Fixes from a project review, with two breaking changes. A `show:` file must now live
  inside the project root unless `--allow-show-outside-root` (or the Vite plugin option
  `allowShowOutsideRoot`) is set, and `pause` on a `wait` step is an error. Also: `terminal.cursor`
  takes effect, `castwright --version` and per-command `--help`, `validate` checks `show:` steps,
  asciicast v3 and `idle_time_limit` in the player, a seek slider with drag scrubbing, markers,
  keyboard shortcuts, playback speed and an optional copy button, and a fix for inline cast JSON
  that could break out of its `<script>` tag. The root CHANGELOG has the full list.

### Patch Changes

- Updated dependencies [879470e]
  - @casoon/castwright-player@0.6.0

## 0.5.2

### Patch Changes

- c0d7dde: A closing `wait:` now holds the final screen: the compiled cast ends with an empty output event at the end of the wait, so the player, the SVG, GIF and MP4 exports all keep the last screen up for that long before the loop hold starts.
- @casoon/castwright-player@0.5.2

## 0.5.1

### Patch Changes

- 9bb98b8: Published from a tag workflow with npm Trusted Publishing: the packages carry provenance and no longer depend on a maintainer's machine.
- Updated dependencies [9bb98b8]
  - @casoon/castwright-player@0.5.1

## 0.5.0

### Minor Changes

- d7e5a94: The animated SVG opens on the finished screen, held for `--loop-delay`, and then plays from
  the beginning; `--start beginning` keeps the old behaviour. After a `clear:` the previous
  screen stays up until the next prompt instead of a blank terminal.

### Patch Changes

- @casoon/castwright-player@0.5.0

## 0.4.0

### Minor Changes

- 78b351d: `castwright build demo.tape --allow-exec --record` writes the recorded tape to a new
  `demo.terminal.yaml` next to it: each command as `run:` with exactly what it printed,
  hidden setup left out. The YAML then builds without running anything. An existing file
  is never overwritten.
  
  `--record` no longer writes an empty `output:` step for a command that printed nothing.

### Patch Changes

- @casoon/castwright-player@0.4.0

## 0.3.1

### Patch Changes

- 69bbcd3: The `vite` peer range includes `^8.0.0`. Astro 7 ships Vite 8, so installing
  `@casoon/astro-castwright` in an Astro 7 project warned about an unmet peer.
- @casoon/castwright-player@0.3.1

## 0.3.0

### Minor Changes

- e693ac0: VHS `.tape` files as input: `castwright build demo.tape`, `castwright validate`,
  `castwright dev` and the Vite plugin accept them next to `*.terminal.yaml`. With
  `--allow-exec` (or `allowExec: true`) each typed command runs as an `exec:` step and its
  output is recorded; commands typed between `Hide` and `Show` run silently before each
  visible one. Without it the typing is shown and the build says the output is missing.
  A documented subset of VHS: unsupported keys and settings are reported, `Output` points
  at `--format`, `Source` is an error.

### Patch Changes

- @casoon/castwright-player@0.3.0

## 0.2.1

### Patch Changes

- 97d8b1f: `--record` no longer folds long lines when it rewrites the file. A recorded line stays
  exactly as the program printed it, and the rest of the file keeps its layout.
- @casoon/castwright-player@0.2.1

## 0.2.0

### Minor Changes

- 881c875: New `exec:` step: runs a real command in a pseudo-terminal the size of the demo and
  records its output with the timing it had. Options: `cwd`, `env`, `timeout`, `idle`,
  plus `speed`, `prompt` and `pause` as for `run:`.
  
  Nothing runs unless allowed: `castwright build --allow-exec`, `castwright dev
  --allow-exec`, or `castwright({ allowExec: true })` in the Vite plugin.
  `castwright build --allow-exec --record` runs the commands once and rewrites the file
  with `run:` + `output: { raw }`, after which the demo replays the same bytes on every
  build. The build warns on token-like output, the home directory path, a non-zero exit,
  and `exec:` in CI.
  
  node-pty is an optional peer dependency, imported only when a script uses `exec:`; a
  plain install pulls no native build.
- 5971ee8: New `show:` step: a file's contents on screen, syntax-highlighted at build time with
  Shiki and written into the cast as 24-bit colour — nothing extra reaches the browser.
  Options: `lines` (a line or a range), `lang` (default: the extension), `theme` (default:
  the Shiki theme matching the terminal theme), plus `delay` and `pause`.
  
  Shiki is an optional peer dependency, loaded only when a script uses `show:`.
  `resolveShowSteps()` runs between `parse()` and `compile()`, which stays synchronous and
  free of I/O; the CLI and the Vite plugin call it, and the plugin registers the shown file
  so editing it recompiles the demo. Errors — a missing file, a range past its end, an
  unknown language — point at the step's line and column.
- e5f6193: `castwright build --format svg|gif|mp4`. `svg` is a self-contained animated SVG — real
  text, no script, the cast's theme, reduced-motion aware — rendered by castwright itself on
  `@xterm/headless`. `gif` shells out to agg and `mp4` additionally to ffmpeg; a missing
  tool is reported with an install hint.
- ac839f6: `--format svg` output is about a fifth of its previous size for longer demos — a
  53-second demo went from 570 KB to 120 KB — and places non-ASCII glyphs exactly.
  
  - Timelines follow terminal lines instead of whole frames: typing changes one line, and
    scrolling moves one strip of lines rather than redrawing every row.
  - Each non-ASCII glyph (emoji, CJK, symbols) sits at its own column instead of being
    stretched along with its neighbours, which shifted them by up to half a cell.
  - New `--no-chrome` and `--loop-delay <ms>` options for `--format svg`.
  
  Checked frame by frame against the previous encoding in Chromium and WebKit, including
  scrolling, `clear` and the alternate screen, and seen animating in a GitHub README.

### Patch Changes

- 200608e: `--format svg`: escape `"` when writing XML. The cast's title is interpolated into the
  root element's `aria-label`, so a title containing a double quote closed the attribute
  early and the document stopped being well-formed XML — which for an SVG means a browser
  renders nothing at all, with no error at build time.
- Updated dependencies [e5f6193]
- Updated dependencies [1b77b2f]
- Updated dependencies [ac839f6]
- Updated dependencies [1b77b2f]
  - @casoon/castwright-player@0.2.0

## 0.1.0

### Minor Changes

- 2a19c55: Write and read real asciicast v2, validate every numeric DSL value, and stop shipping tests
  
  **The cast files were not asciicast v2.** The header carried xterm's field names
  (`foreground`, `background`, `cursor`, a palette array) where the spec has `fg`, `bg`
  and a colon-joined `palette`, so a `.cast` loaded in castwright and nowhere else —
  while the documentation promised `asciinema play` and `agg` compatibility. Reading a
  real recording failed the same way: the palette string was indexed as an array, giving
  xterm `black: '#'`, `red: '1'`. The in-memory model and the file format are now
  separate, with one conversion module on each side of the boundary.
  
  asciicast v2 has no field for the cursor colour, so it is no longer written to a
  `.cast`; readers fall back to the foreground, which is the terminal default. Casts
  inlined by the Vite plugin or the Astro component still carry it.
  
  The output is now checked against the reference implementations rather than against our
  own reading of the spec: `pnpm test:compat` runs every example through `asciinema` and
  `agg`, asserts the theme survives into asciinema's own model and that agg renders with
  it, and fails if the old header spelling can still be read.
  
  **The player is importable during server-side rendering.** It never was: xterm.js
  resolves to its CJS build under Node, so `import { Terminal }` threw at parse time, and
  `class extends HTMLElement` is a ReferenceError before any guard could run. SvelteKit,
  Nuxt, Remix, SolidStart and Qwik can now import the package from a module that also runs
  on the server — it registers nothing, and what renders is the light-DOM fallback.
  
  **Resize and input events are handled.** `r` events are applied at the point in the
  stream where they happened, in the player and in the final-frame renderer; `i` events
  are skipped rather than replayed. Previously both were treated as chapter markers.
  
  **Numeric DSL values are range-checked.** `cols: 0.5`, `rows: -2`, `pause: -700` and
  `.inf` all parsed before; a negative pause compiled to a cast whose timestamps ran
  backwards. `terminal.cols`/`rows` are now whole numbers from 1 to 1000, every duration
  is 0 to one hour, `seed` is a uint32, and the player applies the same bounds to its
  attributes instead of handing xterm a 0.
  
  **`finalFrameText` returns the visible screen**, not the whole scrollback, so a demo
  that prints a thousand lines no longer hands a screen reader all thousand. Pass
  `includeScrollback: true` for the old behaviour.
  
  **`<castwright-demo>` survives being removed and re-inserted.** A fetch still in flight
  is aborted, a stale response can no longer mount a second player, and the original
  children are restored instead of being nested one level deeper on every cycle.
  
  **The published tarballs are clean.** Compiled tests are no longer built into `dist`,
  and every package now ships a README and a LICENCE. A new pack smoke test installs all
  three tarballs into a throwaway project and checks the bin, the exports and the written
  header for real.
  
  `castwright dev` declares `@casoon/castwright-player` as the optional peer dependency it
  always needed, and says so when it is missing instead of failing inside Vite's module
  graph.

### Patch Changes

- Updated dependencies [2a19c55]
  - @casoon/castwright-player@0.1.0
