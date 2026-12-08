// KeyName → the terminal output bytes emitted for that key in an asciicast `o`
// stream. The key list is in docs/reference/dsl.mdx ("Steps").
//
// `o` events carry terminal *output*, not keyboard input: DEL (0x7F), ETX
// (0x03), EOT (0x04) and bare ESC (0x1B) are ignored by VT output parsers (or
// swallow the following byte). Each key therefore maps to the visible effect a
// real terminal echoes for it.

import type { KeyName } from '../types.js';

const ESC = '\x1b';

/** `ESC[2J ESC[H` — clears the screen and homes the cursor. */
export const CLEAR_SCREEN = `${ESC}[2J${ESC}[H`;

const KEY_BYTES: Record<KeyName, string> = {
  enter: '\r\n',
  tab: '\t',
  escape: '',
  backspace: '\b \b',
  up: `${ESC}[A`,
  down: `${ESC}[B`,
  right: `${ESC}[C`,
  left: `${ESC}[D`,
  'ctrl+c': '^C\r\n',
  'ctrl+d': '^D\r\n',
  'ctrl+l': CLEAR_SCREEN,
};

export function keyBytes(key: KeyName): string {
  return KEY_BYTES[key];
}
