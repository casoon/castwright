import { type Cast, serializeCast } from '@casoon/castwright';
import type { TerminalYamlModule } from '@casoon/castwright/vite';
import { ansiToHtml } from '@casoon/pages-theme/ansi';
import type { ShowcaseExample } from '@casoon/pages-theme/showcase';

// Raw sources and Vite-compiled modules for both repository examples and the
// 0.8 feature showcase demo. Every cast below is produced during this build by
// castwright's own Vite plugin — nothing is hand-faked.
const exampleSources = import.meta.glob<string>(
  ['../../examples/*.terminal.yaml', '../../examples/*.tape'],
  { query: '?raw', import: 'default', eager: true },
);
const exampleCompiled = import.meta.glob<TerminalYamlModule>(
  ['../../examples/*.terminal.yaml', '../../examples/*.tape'],
  { eager: true },
);

const demoSources = import.meta.glob<string>('./demos/player-features.terminal.yaml', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const demoCompiled = import.meta.glob<TerminalYamlModule>('./demos/player-features.terminal.yaml', {
  eager: true,
});

function loadEntry(key: string): { source: string; cast: Cast } {
  const source = exampleSources[key] ?? demoSources[key];
  const cast = exampleCompiled[key]?.cast ?? demoCompiled[key]?.cast;
  if (source === undefined || !cast) {
    throw new Error(`showcase: ${key} was not compiled`);
  }
  return { source, cast };
}

/**
 * Collapses single-character backspace erasures (`X\b \b`) before converting
 * the joined output stream to static HTML, so demos that type a typo and fix
 * it (like `player-features.terminal.yaml`) show the clean final screen.
 */
function collapseBackspaces(text: string): string {
  let result = text;
  // biome-ignore lint/suspicious/noControlCharactersInRegex: intentional terminal backspace sequence
  const pattern = /[^\r\n\u0008]\u0008 \u0008/g;
  let next = result.replace(pattern, '');
  while (next !== result) {
    result = next;
    next = result.replace(pattern, '');
  }
  return result;
}

function renderFinalFrame(cast: Cast): string {
  const ansi = cast.events
    .filter((event): event is [number, 'o', string] => event[1] === 'o')
    .map((event) => event[2])
    .join('');
  return ansiToHtml(collapseBackspaces(ansi));
}

function formatCastPreview(cast: Cast, maxLines = 22): string {
  const lines = serializeCast(cast).trimEnd().split('\n');
  if (lines.length <= maxLines) return lines.join('\n');
  const omitted = lines.length - maxLines;
  return `${lines.slice(0, maxLines).join('\n')}\n// … ${omitted} more asciicast v2 events`;
}

function castStats(cast: Cast): {
  duration: string;
  events: number;
  markers: number;
  grid: string;
} {
  const lastTime = cast.events.length > 0 ? cast.events[cast.events.length - 1][0] : 0;
  const markers = cast.events.filter((e) => e[1] === 'm').length;
  return {
    duration: `${lastTime.toFixed(2)}s`,
    events: cast.events.length,
    markers,
    grid: `${cast.header.width}×${cast.header.height}`,
  };
}

interface EntrySpec {
  slug: string;
  group: string;
  title: string;
  /** Glob key in `exampleSources`/`demoSources`. */
  globKey: string;
  /** Display path shown in the UI header. */
  file: string;
  lang: string;
  tags: string[];
  description: string;
  notes: (cast: Cast) => NonNullable<ShowcaseExample['notes']>;
  steps: NonNullable<ShowcaseExample['steps']>;
}

const entries: EntrySpec[] = [
  {
    slug: 'basic',
    group: 'Authoring',
    title: 'Install and run',
    globKey: '../../examples/basic.terminal.yaml',
    file: 'examples/basic.terminal.yaml',
    lang: 'yaml',
    tags: ['run', 'output', 'colour'],
    description:
      'The shape most demos take: a command typed at a prompt, line-by-line output with `delay:`, and a hold at the end.',
    notes: (cast) => {
      const s = castStats(cast);
      return [
        {
          term: 'run:',
          text: 'Types the command one character at a time at the current prompt and presses Enter.',
          result: '2 commands compiled into timed "o" events',
        },
        {
          term: 'delay: 250',
          text: 'Prints a multi-line output block one line every 250 ms instead of all at once.',
          result: '3 checklist lines paced over 0.5s',
        },
        {
          term: '{green} / {cyan}',
          text: 'Inline colour tags compile to standard ANSI SGR sequences that follow the active theme.',
          result: 'portable across all 7 bundled themes',
        },
        {
          term: 'Compiled cast',
          text: 'Deterministic asciicast v2 NDJSON produced at build time.',
          result: `${s.grid} · ${s.events} events · ${s.duration}`,
        },
      ];
    },
    steps: [
      {
        title: 'Compile to asciicast v2',
        body: 'Produces a standard `.cast` file playable by `@casoon/castwright-player` or `asciinema play`.',
        code: 'npx castwright build examples/basic.terminal.yaml',
      },
      {
        title: 'Export an animated SVG',
        body: 'Zero-JS vector animation that plays inside a plain `<img>` on GitHub READMEs.',
        code: 'npx castwright build examples/basic.terminal.yaml --format svg',
      },
      {
        title: 'Embed in Astro or Vite',
        body: 'Import the `.terminal.yaml` directly through the Vite plugin and hand it to `<TerminalDemo />`.',
        code: "import demo from './basic.terminal.yaml';\n<TerminalDemo demo={demo} autoplay loop />",
      },
    ],
  },
  {
    slug: 'interactive',
    group: 'Authoring',
    title: 'Keys, prompts and jitter',
    globKey: '../../examples/interactive.terminal.yaml',
    file: 'examples/interactive.terminal.yaml',
    lang: 'yaml',
    tags: ['type', 'key', 'jitter', 'seed'],
    description:
      'Tab completion, a mid-session `prompt:` change, and seeded per-character typing jitter that stays 100% reproducible.',
    notes: (cast) => {
      const s = castStats(cast);
      return [
        {
          term: 'seed: 1',
          text: 'Seeds the mulberry32 PRNG used for `jitter: 0.15`, so human-looking typing never causes noisy diffs in CI.',
          result: 'byte-identical .cast on every build',
        },
        {
          term: 'type: + key:',
          text: 'Splits typing from pressing `tab` and `enter`, letting you pause between keystrokes.',
          result: 'fine-grained timing control',
        },
        {
          term: 'prompt:',
          text: 'Switches the prompt mid-session with inline colour markup (`{green}➜{/} `).',
          result: 'applies to every following run: step',
        },
        {
          term: 'Compiled cast',
          text: 'Deterministic asciicast v2 output ready for the web player or SVG export.',
          result: `${s.grid} · ${s.events} events · ${s.duration}`,
        },
      ];
    },
    steps: [
      {
        title: 'Validate in CI',
        body: 'Checks YAML structure, keys and line widths with `castwright validate` before building.',
        code: 'npx castwright validate examples/interactive.terminal.yaml',
      },
      {
        title: 'Preview while editing',
        body: 'Opens a live browser preview that hot-reloads every time you tweak timing or jitter.',
        code: 'npx castwright dev examples/interactive.terminal.yaml',
      },
      {
        title: 'Build for production',
        body: 'Same seed, same bytes — safe to commit or verify in pull requests.',
        code: 'npx castwright build examples/interactive.terminal.yaml --format svg',
      },
    ],
  },
  {
    slug: 'features',
    group: 'Authoring',
    title: 'Markers, backspace & cursor',
    globKey: './demos/player-features.terminal.yaml',
    file: 'site/src/demos/player-features.terminal.yaml',
    lang: 'yaml',
    tags: ['marker', 'backspace', 'cursor', 'v0.8'],
    description:
      'Chapter markers (`marker:`) on the seek bar, real `key: backspace` erasing (`\\b \\b`) for a fixed typo, and a blinking bar cursor.',
    notes: (cast) => {
      const s = castStats(cast);
      return [
        {
          term: 'marker:',
          text: 'Emits asciicast v2 `"m"` events that appear as clickable chapter ticks on the seek bar (`[` / `]` keys).',
          result: `${s.markers} chapter markers (typo, export)`,
        },
        {
          term: 'key: backspace',
          text: 'Emits `\\b \\b` to visibly erase a mistyped command character by character before retyping it.',
          result: 'realistic typo correction',
        },
        {
          term: 'cursor: bar',
          text: 'Configures the cursor shape (`block`, `bar`, `underline`) and blink state right in the terminal header.',
          result: 'carried into both player & SVG',
        },
        {
          term: 'Compiled cast',
          text: 'Watch this exact cast live on the Live demo page with speed control, copy and fullscreen enabled.',
          result: `${s.grid} · ${s.events} events · ${s.duration}`,
        },
      ];
    },
    steps: [
      {
        title: 'Enable full player controls',
        body: 'Turn on the speed toggle (`0.5×–2×`), clipboard copy button and fullscreen mode.',
        code: '<TerminalDemo demo={demo} speedControl copy fullscreen />',
      },
      {
        title: 'Jump straight to a marker',
        body: 'Pass `poster="marker:export"` to open the static preview directly on a named chapter.',
        code: '<TerminalDemo demo={demo} poster="marker:export" />',
      },
      {
        title: 'Export a non-looping SVG',
        body: 'Use `--no-loop` when you want the animation to play once and hold its final frame.',
        code: 'npx castwright build player-features.terminal.yaml --format svg --no-loop',
      },
    ],
  },
  {
    slug: 'colours',
    group: 'Styling & code',
    title: 'Colour and style',
    globKey: '../../examples/colors.terminal.yaml',
    file: 'examples/colors.terminal.yaml',
    lang: 'yaml',
    tags: ['markup', 'sgr', 'true-colour'],
    description:
      'Inline markup compiles to ANSI SGR: named colours follow the theme palette, `{#rrggbb}` and `{bg-#rrggbb}` emit exact 24-bit colour.',
    notes: (cast) => {
      const s = castStats(cast);
      return [
        {
          term: '{green} / {bg-blue}',
          text: 'Named foreground and background tags map to palette indices 0–15, so switching themes recolours them automatically.',
          result: 'theme-aware ANSI SGR',
        },
        {
          term: '{#a6e3a1}',
          text: 'Hex foreground (`{#rrggbb}`) and background (`{bg-#rrggbb}`) tags emit 24-bit true-colour sequences.',
          result: 'exact brand colours in any theme',
        },
        {
          term: 'Nested styles',
          text: '`{bold}`, `{dim}`, `{italic}`, `{underline}`, `{inverse}` and `{strikethrough}` nest cleanly and restore the outer style on `{/}`.',
          result: 'stack-based SGR emitter',
        },
        {
          term: 'Compiled cast',
          text: 'Carries the `catppuccin-mocha` palette in the asciicast v2 header.',
          result: `${s.grid} · ${s.events} events · ${s.duration}`,
        },
      ];
    },
    steps: [
      {
        title: 'Pick a bundled or custom theme',
        body: 'Set `theme:` to one of 7 bundled palettes or pass an inline `{ background, foreground, palette }` object.',
        code: 'terminal:\n  theme: catppuccin-mocha',
      },
      {
        title: 'Build with exact colours',
        body: 'True-colour SGR sequences work identically in the web player, SVG, GIF and MP4 exports.',
        code: 'npx castwright build examples/colors.terminal.yaml --format svg',
      },
      {
        title: 'Override the theme at render time',
        body: 'Because named colours stay palette-indexed, you can re-skin one cast on the page.',
        code: '<TerminalDemo demo={demo} theme="github-light" />',
      },
    ],
  },
  {
    slug: 'show',
    group: 'Styling & code',
    title: 'A file, highlighted',
    globKey: '../../examples/show.terminal.yaml',
    file: 'examples/show.terminal.yaml',
    lang: 'yaml',
    tags: ['show', 'shiki', 'true-colour'],
    description:
      '`show:` reads a real source file at build time and syntax-highlights it with Shiki into 24-bit ANSI — zero highlighter shipped to the browser.',
    notes: (cast) => {
      const s = castStats(cast);
      return [
        {
          term: 'show:',
          text: 'Reads `snippets/astro.config.ts` relative to the demo file (sandboxed inside the project root by default).',
          result: 'always in sync with real source files',
        },
        {
          term: 'Shiki at build',
          text: 'Highlights tokens into 24-bit SGR escape sequences during compilation; the browser player needs no Shiki bundle.',
          result: '0 KB syntax highlighter in browser',
        },
        {
          term: 'Auto-detection',
          text: 'Infers the language from the extension or filename (`Dockerfile`, `Makefile`, dotfiles), or accepts `lang:` and `lines:`.',
          result: 'TypeScript detected from .ts',
        },
        {
          term: 'Compiled cast',
          text: 'Vite hot-reloads the demo automatically whenever the referenced source file changes.',
          result: `${s.grid} · ${s.events} events · ${s.duration}`,
        },
      ];
    },
    steps: [
      {
        title: 'Reference any project file',
        body: 'Point `show:` at a real file — optionally slice it with `lines: 1..20` or set a custom `theme:`.',
        code: '- run: cat astro.config.ts\n- show: snippets/astro.config.ts',
      },
      {
        title: 'Validate paths & line ranges',
        body: '`castwright validate` verifies that every `show:` file exists and its `lines:` range is in bounds.',
        code: 'npx castwright validate examples/show.terminal.yaml',
      },
      {
        title: 'Build to SVG or web player',
        body: 'The highlighted 24-bit ANSI renders identically in `<TerminalDemo />` and static SVGs.',
        code: 'npx castwright build examples/show.terminal.yaml --format svg',
      },
    ],
  },
  {
    slug: 'recorded',
    group: 'Real commands & tapes',
    title: 'A recorded command',
    globKey: '../../examples/recorded.terminal.yaml',
    file: 'examples/recorded.terminal.yaml',
    lang: 'yaml',
    tags: ['exec', 'record', 'raw'],
    description:
      'Real CLI output captured once via `exec:` + `--record` and written back into the YAML as `output.raw`, so future builds never re-run the command.',
    notes: (cast) => {
      const s = castStats(cast);
      return [
        {
          term: '--record',
          text: 'Runs each `exec:` step once in a real PTY and rewrites the step in-place into `run:` + `output: { raw: ... }`.',
          result: 'authentic output, deterministic builds',
        },
        {
          term: 'output.raw',
          text: 'Passes recorded bytes through untouched — preserving real ANSI codes and literal `{braces}` without markup parsing.',
          result: 'no escaping needed',
        },
        {
          term: 'Safe by default',
          text: '`exec:` never runs without an explicit `--allow-exec` flag, and scans output for leaked secrets or home paths.',
          result: 'safe to run in CI & docs builds',
        },
        {
          term: 'Compiled cast',
          text: 'After recording, the file builds anywhere with zero external tools or network access.',
          result: `${s.grid} · ${s.events} events · ${s.duration}`,
        },
      ];
    },
    steps: [
      {
        title: 'Start with an exec: step',
        body: 'Write the real command you want to capture (optionally setting `shell:`, `cwd:` or `env:`).',
        code: 'steps:\n  - exec: castwright validate broken.terminal.yaml',
      },
      {
        title: 'Record once into the YAML',
        body: 'Captures the real stdout/stderr and replaces `exec:` with `run:` + `output.raw` in the same file.',
        code: 'npx castwright build examples/recorded.terminal.yaml --allow-exec --record',
      },
      {
        title: 'Build reproducibly everywhere',
        body: 'Commit the recorded YAML — subsequent builds no longer need `--allow-exec`.',
        code: 'npx castwright build examples/recorded.terminal.yaml --format svg',
      },
    ],
  },
  {
    slug: 'vhs',
    group: 'Real commands & tapes',
    title: 'A VHS tape, built as is',
    globKey: '../../examples/vhs.tape',
    file: 'examples/vhs.tape',
    lang: 'bash',
    tags: ['vhs', 'tape', 'migration'],
    description:
      'Unchanged Charm VHS `.tape` syntax compiled directly by castwright — including `Set Theme`, `Hide`/`Show` setup and `Type`/`Sleep`.',
    notes: (cast) => {
      const s = castStats(cast);
      return [
        {
          term: '.tape parser',
          text: 'Reads `Set`, `Type`, `Enter`, `Sleep`, `Hide`/`Show`, `Ctrl+…` and JSON themes straight from existing VHS files.',
          result: 'drop-in migration from Charm VHS',
        },
        {
          term: 'Hide / Show',
          text: 'Hidden setup commands (`cd snippets && clear`) execute in the shell without appearing in the final recording.',
          result: 'clean start frame',
        },
        {
          term: 'Record to YAML',
          text: 'Pass `--allow-exec --record` on a `.tape` file to write a deterministic `.terminal.yaml` right beside it.',
          result: 'converts .tape → .terminal.yaml',
        },
        {
          term: 'Compiled cast',
          text: 'Built directly during this site build with `castwright({ allowExec: true })`.',
          result: `${s.grid} · ${s.events} events · ${s.duration}`,
        },
      ];
    },
    steps: [
      {
        title: 'Build an existing .tape directly',
        body: 'Point `castwright build` at any `.tape` file — no manual rewrite required.',
        code: 'npx castwright build examples/vhs.tape --format svg --allow-exec',
      },
      {
        title: 'Convert to deterministic YAML',
        body: 'Records the shell output once into `vhs.terminal.yaml` so CI never needs to run the commands again.',
        code: 'npx castwright build examples/vhs.tape --allow-exec --record',
      },
      {
        title: 'Export GIF or MP4 too',
        body: 'Tune frame rate and font size with `--fps` and `--font-size` when rendering raster video.',
        code: 'npx castwright build examples/vhs.tape --format gif --fps 30 --allow-exec',
      },
    ],
  },
];

export const examples: ShowcaseExample[] = entries.map(({ globKey, lang, notes, ...meta }) => {
  const { source, cast } = loadEntry(globKey);
  return {
    ...meta,
    input: { code: source.trimEnd(), lang },
    output: {
      html: renderFinalFrame(cast),
      kind: 'terminal',
      source: formatCastPreview(cast),
      sourceLang: 'json',
      sourceLabel: 'asciicast v2',
    },
    notes: notes(cast),
  };
});
