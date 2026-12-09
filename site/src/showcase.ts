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
    title: 'Install & run',
    globKey: '../../examples/basic.terminal.yaml',
    file: 'examples/basic.terminal.yaml',
    lang: 'yaml',
    tags: ['run', 'output', 'colour'],
    description: 'Commands typed at a prompt, line-by-line output with `delay:`, and a final hold.',
    notes: (cast) => {
      const s = castStats(cast);
      return [
        {
          term: 'run:',
          text: 'Types each command character by character and presses Enter.',
          result: '2 commands',
        },
        {
          term: 'delay: 250',
          text: 'Prints a multi-line block one line every 250 ms.',
          result: '3 paced lines',
        },
        {
          term: '{green}',
          text: 'Named colour tags compile to theme-aware ANSI SGR.',
          result: 'works across all 7 themes',
        },
        {
          term: 'Cast',
          text: 'Deterministic asciicast v2 produced at build time.',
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
    title: 'Keys & jitter',
    globKey: '../../examples/interactive.terminal.yaml',
    file: 'examples/interactive.terminal.yaml',
    lang: 'yaml',
    tags: ['type', 'key', 'jitter', 'seed'],
    description:
      'Tab completion, a mid-session `prompt:` change, and seeded typing jitter that stays reproducible.',
    notes: (cast) => {
      const s = castStats(cast);
      return [
        {
          term: 'seed: 1',
          text: 'Seeds per-character jitter so human typing never drifts in CI.',
          result: 'byte-identical builds',
        },
        {
          term: 'type + key',
          text: 'Separates typing from Tab and Enter for exact pauses.',
          result: 'tab completion flow',
        },
        {
          term: 'prompt:',
          text: 'Switches the prompt mid-session with inline markup.',
          result: 'green arrow prompt',
        },
        {
          term: 'Cast',
          text: 'Deterministic asciicast v2 ready for player or SVG.',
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
    title: 'Markers & cursor',
    globKey: './demos/player-features.terminal.yaml',
    file: 'site/src/demos/player-features.terminal.yaml',
    lang: 'yaml',
    tags: ['marker', 'backspace', 'cursor', 'v0.8'],
    description:
      'Chapter ticks via `marker:`, real `key: backspace` erasing for a fixed typo, and a blinking bar cursor.',
    notes: (cast) => {
      const s = castStats(cast);
      return [
        {
          term: 'marker:',
          text: 'Adds clickable chapter ticks on the seek bar ([ and ] keys).',
          result: `${s.markers} chapters (typo, export)`,
        },
        {
          term: 'backspace',
          text: 'Erases mistyped characters visibly before retyping.',
          result: 'emits \\b \\b sequences',
        },
        {
          term: 'cursor',
          text: 'Sets cursor shape (block, bar, underline) and blink.',
          result: 'blinking bar cursor',
        },
        {
          term: 'Cast',
          text: 'Also playable live on the Demo page with speed & fullscreen.',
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
    title: 'Colour & style',
    globKey: '../../examples/colors.terminal.yaml',
    file: 'examples/colors.terminal.yaml',
    lang: 'yaml',
    tags: ['markup', 'sgr', 'true-colour'],
    description:
      'Named colours follow the theme palette; `#rrggbb` and `bg-#rrggbb` emit exact 24-bit colour.',
    notes: (cast) => {
      const s = castStats(cast);
      return [
        {
          term: '{green}',
          text: 'Named colours map to palette indices 0–15 and adapt to themes.',
          result: 'theme-aware ANSI SGR',
        },
        {
          term: '{#a6e3a1}',
          text: 'Hex foreground and background tags emit 24-bit true colour.',
          result: 'exact brand colours',
        },
        {
          term: 'Styles',
          text: 'Bold, dim, italic, underline, inverse and strikethrough nest cleanly.',
          result: 'stack-based SGR emitter',
        },
        {
          term: 'Cast',
          text: 'Stores the catppuccin-mocha palette in the asciicast header.',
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
    title: 'Highlighted file',
    globKey: '../../examples/show.terminal.yaml',
    file: 'examples/show.terminal.yaml',
    lang: 'yaml',
    tags: ['show', 'shiki', 'true-colour'],
    description:
      '`show:` highlights a real project file with Shiki at build time into 24-bit ANSI — nothing extra in the browser.',
    notes: (cast) => {
      const s = castStats(cast);
      return [
        {
          term: 'show:',
          text: 'Reads snippets/astro.config.ts relative to the demo file.',
          result: 'always in sync with code',
        },
        {
          term: 'Shiki',
          text: 'Highlights tokens into 24-bit ANSI during the build.',
          result: '0 KB highlighter in browser',
        },
        {
          term: 'Auto lang',
          text: 'Detects language from extensions, Dockerfile, Makefile or dotfiles.',
          result: 'TypeScript from .ts',
        },
        {
          term: 'Cast',
          text: 'Vite hot-reloads the demo whenever the source file changes.',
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
    title: 'Recorded CLI',
    globKey: '../../examples/recorded.terminal.yaml',
    file: 'examples/recorded.terminal.yaml',
    lang: 'yaml',
    tags: ['exec', 'record', 'raw'],
    description:
      'Real CLI output captured once via `exec:` + `--record` and saved back as `output.raw` for deterministic builds.',
    notes: (cast) => {
      const s = castStats(cast);
      return [
        {
          term: '--record',
          text: 'Runs exec: once in a PTY and writes the output back into YAML.',
          result: 'authentic, repeatable output',
        },
        {
          term: 'raw:',
          text: 'Passes recorded ANSI and literal braces through untouched.',
          result: 'no escaping needed',
        },
        {
          term: 'Opt-in',
          text: 'Never executes commands without an explicit --allow-exec flag.',
          result: 'safe for CI & docs builds',
        },
        {
          term: 'Cast',
          text: 'Builds anywhere without re-running the recorded command.',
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
    title: 'VHS tape',
    globKey: '../../examples/vhs.tape',
    file: 'examples/vhs.tape',
    lang: 'bash',
    tags: ['vhs', 'tape', 'migration'],
    description:
      'Unchanged Charm VHS `.tape` syntax compiled directly — including `Set Theme`, `Hide`/`Show` setup and `Type`.',
    notes: (cast) => {
      const s = castStats(cast);
      return [
        {
          term: '.tape',
          text: 'Reads Set, Type, Enter, Sleep, Hide/Show and JSON themes.',
          result: 'drop-in VHS compatibility',
        },
        {
          term: 'Hide/Show',
          text: 'Runs setup commands silently before the visible recording starts.',
          result: 'clean start frame',
        },
        {
          term: '--record',
          text: 'Writes a deterministic .terminal.yaml right beside the tape.',
          result: 'converts .tape to YAML',
        },
        {
          term: 'Cast',
          text: 'Compiled during this build via the castwright Vite plugin.',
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
