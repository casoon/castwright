---
'@casoon/castwright': patch
'@casoon/castwright-player': patch
'@casoon/astro-castwright': patch
---

Fix behaviour that was documented but did not work:

- **Core:** JSON themes in `Set Theme`, `Sleep` between `Type` and `Enter` with `--allow-exec`, the time an `exec:` command runs on after its last output, and hot updates for a file that is both shown and imported.
- **Player:** a visible cursor in the authored shape, `--castwright-font` in the terminal, markers after the last output, and Play after seeking to the end.
- **Astro:** the `style` prop of `<TerminalDemo />`.
