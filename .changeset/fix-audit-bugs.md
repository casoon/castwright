---
'@casoon/castwright': patch
'@casoon/castwright-player': patch
'@casoon/astro-castwright': patch
---

Fix bugs across the player, Astro component, CLI, Vite plugin, exporters, parser, and tape frontend:

- **Player:** exclude inline `<script data-castwright-cast>` JSON from the copy button, set `box-sizing: content-box` and `direction: ltr` on `.castwright-screen`, keep `controls="hover"` usable on touch devices, prevent `prefers-reduced-motion` + `loop` from animating on scroll-back, handle end-of-cast `poster` and `seek(NaN)`, make `mount().destroy()` idempotent and restore children, unmirror nested `<style>` nodes under CSP, omit empty theme fields, and add `HTMLElementTagNameMap`.
- **Astro:** add `speed`, `speedControl`, and `copy` props to `<TerminalDemo />`, widen `poster` to `number | string`, and harden `jsonForScript` / `reservedHeightPx`.
- **Core / CLI / Vite / Exporters:** add `handleHotUpdate` for `show:` files in the Vite plugin, escape HTML in `castwright dev`, strip ANSI before `exec:` secret warnings, fix alternate-screen and shrink-resize SVG output, guard prototype lookups in CLI and `.tape`, validate `show:` themes and uppercase extensions, and fix emoji/CRLF parser offsets and `columnWidth()` carriage-return handling.
