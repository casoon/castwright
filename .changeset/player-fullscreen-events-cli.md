---
'@casoon/castwright': minor
'@casoon/castwright-player': minor
'@casoon/astro-castwright': minor
---

Add fullscreen toggle, richer player events and shortcuts, inline SVG icons, CLI `--flag=value` / `--` support, extensionless `show:` filenames, and Vite SSR caching:

- **Player:** optional `fullscreen` attribute/option, `castwright:marker` / `castwright:seek` / `castwright:speedchange` events, `[` / `]` marker jump shortcuts, `ArrowUp`/`ArrowDown`/`PageUp`/`PageDown` on the seek slider, inline `<svg>` transport icons, and immediate `aria-valuetext` updates on marker changes.
- **Astro:** add `fullscreen` prop and forward extra HTML attributes (`id`, `data-*`, etc.) in `<TerminalDemo />`.
- **Core / CLI / Vite / Exporters:** add `{bg-#rrggbb}`, `{inverse}` and `{strikethrough}` markup tags; support custom inline `terminal.theme` objects and VHS JSON themes; add `shell:` option on `exec:` steps; add `--no-loop` for SVG and `--fps`/`--font-size` for GIF/MP4; support `--flag=value` and `--` delimiter in CLI commands; detect common extensionless files (`Dockerfile`, `Makefile`, `Justfile`, `.bashrc`, `.zshrc`, `.env`) in `show:`; and cache compiled modules in the Vite plugin to avoid duplicate SSR/client work.
