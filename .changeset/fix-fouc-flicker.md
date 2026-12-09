---
'@casoon/castwright': patch
'@casoon/castwright-player': patch
'@casoon/astro-castwright': patch
---

Eliminate pre-upgrade FOUC flicker on `<castwright-demo>`:

- **Player:** mount above-the-fold inline casts synchronously in `connectedCallback()` instead of waiting for an async `IntersectionObserver` tick, re-fit when `document.fonts.ready` settles, and export `@casoon/castwright-player/styles.css` for flicker-free pre-upgrade styling in non-Astro frameworks.
- **Astro:** `<TerminalDemo />` now ships built-in pre-upgrade CSS (`:not([data-chrome])`) and inline `--castwright-cast-bg`/`--castwright-cast-fg` variables so the dark terminal frame renders immediately on SSR paint.
