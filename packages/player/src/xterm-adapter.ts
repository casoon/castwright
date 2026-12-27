// The real xterm.js terminal behind the TerminalAdapter interface.
//
// Everything xterm-specific is confined to this file, which is what lets the
// rest of the player be tested without a browser: mount() takes a factory, and
// tests pass a fake that records writes.

import * as xterm from '@xterm/xterm';
import { repairInlineStyles } from './csp.js';
import { toXtermTheme } from './theme.js';
import type { TerminalAdapter, TerminalInit } from './types.js';

// xterm.js ships a CJS `main` and an ESM `module` with no `exports` map, so
// what a namespace import yields depends on who resolved it: a bundler reads
// the ESM build and puts `Terminal` on the namespace, while Node reads the CJS
// build and puts the whole UMD object on `default`. Reading through `default`
// first covers both — and, more to the point, a namespace import of a CJS
// module always *loads*, where `import { Terminal } from …` throws at parse
// time under Node. That is what makes this package importable during SSR at
// all; see the note in README.md.
function interop<T>(module: T): T {
  return (module as { default?: T }).default ?? module;
}

const { Terminal } = interop(xterm);

const CURSOR_SHAPES = ['block', 'underline', 'bar'] as const;

export function createXtermTerminal(init: TerminalInit): TerminalAdapter {
  const terminal = new Terminal({
    cols: init.cols,
    rows: init.rows,
    // The terminal is a presentation, never an input — see meta/constraints.md.
    disableStdin: true,
    scrollback: 0,
    cursorBlink: init.cursorBlink ?? true,
    cursorStyle: init.cursorStyle ?? 'block',
    // An unfocused xterm draws every cursor as an outline, whatever shape the
    // cast asks for, and this one is never focused. The player's own CSS draws
    // it instead, from the attributes set in open().
    cursorInactiveStyle: 'none',
    ...(init.fontFamily ? { fontFamily: init.fontFamily } : {}),
    ...(init.theme ? { theme: toXtermTheme(init.theme) } : {}),
  });

  let stopRepairing = (): void => {};

  return {
    open(container) {
      // Before open(), so the <style> elements xterm creates while opening are
      // mirrored as they appear.
      stopRepairing = repairInlineStyles(container);
      terminal.open(container);

      const showCursor = (shape: string, blink: boolean): void => {
        container.setAttribute('data-cursor', shape);
        container.toggleAttribute('data-cursor-blink', blink);
      };
      const defaultCursor = (): void =>
        showCursor(init.cursorStyle ?? 'block', init.cursorBlink ?? true);
      defaultCursor();
      if (init.theme) {
        container.style.setProperty('--castwright-cursor', init.theme.cursor);
        container.style.setProperty('--castwright-cursor-text', init.theme.background);
      }
      // DECSCUSR (`ESC [ n SP q`) and RIS, read where they occur in the stream.
      // Returning false leaves xterm's own handling in place.
      terminal.parser.registerCsiHandler({ intermediates: ' ', final: 'q' }, (params) => {
        const n = Number(params[0] ?? 0);
        const shape = CURSOR_SHAPES[Math.ceil(n / 2) - 1];
        if (shape) showCursor(shape, n % 2 === 1);
        else defaultCursor();
        return false;
      });
      terminal.parser.registerEscHandler({ final: 'c' }, () => {
        defaultCursor();
        return false;
      });
      // xterm hides the cursor until the terminal is first focused or a program
      // switches screen buffers. Switching there and back is the only one of the
      // two that does not take the page's focus.
      terminal.write('\x1b[?47h\x1b[?47l');

      // xterm inserts a helper textarea to capture input. Since input is not the
      // point here, take it out of the tab order so the demo can never become a
      // keyboard trap (meta/constraints.md).
      const textarea = container.querySelector('textarea');
      textarea?.setAttribute('tabindex', '-1');
      textarea?.setAttribute('aria-hidden', 'true');
    },
    write(data) {
      terminal.write(data);
    },
    reset() {
      // In-band (RIS, ESC c) rather than terminal.reset(): xterm parses write()
      // data asynchronously, and an immediate reset would let output still
      // queued from before it land on the fresh screen — a seek or restart
      // during playback then showed two runs' worth of output.
      terminal.write('\x1bc');
    },
    resize(cols, rows) {
      terminal.resize(cols, rows);
    },
    remeasure() {
      // xterm measures only when the font option changes; repeating the generic
      // family changes the string and not the font.
      const font = terminal.options.fontFamily ?? 'monospace';
      const again = ', monospace, monospace';
      terminal.options.fontFamily = font.endsWith(again)
        ? font.slice(0, -again.length)
        : font + again;
    },
    dispose() {
      terminal.dispose();
      stopRepairing();
    },
  };
}
