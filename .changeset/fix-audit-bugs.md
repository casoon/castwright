---
'@casoon/castwright': minor
'@casoon/castwright-player': minor
'@casoon/astro-castwright': minor
---

Fix bugs across the player, Astro component, CLI, Vite plugin, exporters, parser, and tape frontend (including breaking output-byte fix for `key:` steps):

- **Compiler (breaking):** `key` steps now emit terminal output sequences (`backspace` → `\b \b`, `ctrl+c` → `^C\r\n`, `ctrl+d` → `^D\r\n`, `ctrl+l` → `\x1b[2J\x1b[H`, `escape` → `""`) so they render properly in xterm.js instead of being ignored or corrupting subsequent bytes.

- **Player:** exclude inline `<script data-castwright-cast>` JSON from the copy button, set `box-sizing: content-box` and `direction: ltr` on `.castwright-screen`, keep `controls="hover"` usable on touch devices, prevent `prefers-reduced-motion` + `loop` from animating on scroll-back, handle end-of-cast `poster` and `seek(NaN)`, make `mount().destroy()` idempotent and restore children, unmirror nested `<style>` nodes under CSP, omit empty theme fields, and add `HTMLElementTagNameMap`.
- **Astro:** add `speed`, `speedControl`, and `copy` props to `<TerminalDemo />`, widen `poster` to `number | string`, and harden `jsonForScript` / `reservedHeightPx`.
- **Core / CLI / Vite / Exporters:** add `handleHotUpdate` for `show:` files in the Vite plugin, escape HTML in `castwright dev`, strip ANSI before `exec:` secret warnings, fix alternate-screen and shrink-resize SVG output, guard prototype lookups in CLI and `.tape`, validate `show:` themes and uppercase extensions, and fix emoji/CRLF parser offsets and `columnWidth()` carriage-return handling.
