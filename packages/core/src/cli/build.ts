// `castwright build <file> [-o dist] [--format cast|svg|gif|mp4]` — see docs/reference/cli.md.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { compile } from '../compiler/compile.js';
import { recordIntoSource } from '../exec/record.js';
import { resolveExecSteps } from '../exec/resolve.js';
import type { SvgStart } from '../exporters/svg.js';
import { parse } from '../parser/parse.js';
import { resolveShowSteps } from '../show/resolve.js';
import { isTapeFile, parseTape } from '../tape/parse.js';
import { tapeToSource } from '../tape/to-yaml.js';
import { CliUsageError } from './errors.js';
import { FORMAT_NAMES, getFormat } from './formats.js';
import { fsUsageError, outputBaseName, printWarning } from './util.js';

export interface BuildOptions {
  file: string;
  outDir: string;
  format: string;
  /** SVG only: drop the window title bar. */
  noChrome?: boolean;
  /** SVG only: play once and hold the final frame instead of looping. */
  noLoop?: boolean;
  /** SVG only: ms the last frame holds before the loop restarts. */
  loopDelay?: number;
  /** SVG only: open on the finished screen (default) or on the empty terminal. */
  start?: SvgStart;
  /** GIF/MP4 only: cap frame rate passed to `agg --fps-cap`. */
  fps?: number;
  /** GIF/MP4 only: font size in pixels passed to `agg --font-size`. */
  fontSize?: number;
  /** Let `exec:` steps run their commands. */
  allowExec?: boolean;
  /** Write what `exec:` steps produced back into the YAML file. Implies running them. */
  record?: boolean;
  /** Let `show:` read files outside the working directory. */
  allowShowOutsideRoot?: boolean;
}

export const USAGE =
  'usage: castwright build <file> [-o <dir>] [--format cast|svg|gif|mp4] [--no-chrome] [--no-loop] [--loop-delay <ms>] [--start final|beginning] [--fps <n>] [--font-size <n>] [--allow-exec [--record]] [--allow-show-outside-root]';

export function parseBuildArgs(args: string[]): BuildOptions {
  let file: string | undefined;
  let outDir = 'dist';
  let format = 'cast';
  let noChrome = false;
  let noLoop = false;
  let loopDelay: number | undefined;
  let start: SvgStart | undefined;
  let fps: number | undefined;
  let fontSize: number | undefined;
  let allowExec = false;
  let record = false;
  let allowShowOutsideRoot = false;

  let positionalOnly = false;
  for (let i = 0; i < args.length; i++) {
    const raw = args[i] as string;
    if (!positionalOnly && raw === '--') {
      positionalOnly = true;
      continue;
    }
    if (!positionalOnly && raw.startsWith('-')) {
      const eq = raw.startsWith('--') ? raw.indexOf('=') : -1;
      const arg = eq === -1 ? raw : raw.slice(0, eq);
      const inlineValue = eq === -1 ? undefined : raw.slice(eq + 1);
      const takeValue = (label: string): string => {
        const value = inlineValue ?? args[++i];
        if (value === undefined) throw new CliUsageError(`${label} requires a value\n${USAGE}`);
        return value;
      };

      if (arg === '-o' || arg === '--out') {
        outDir = takeValue(arg);
      } else if (arg === '--format') {
        format = takeValue('--format');
      } else if (arg === '--no-chrome' && inlineValue === undefined) {
        noChrome = true;
      } else if (arg === '--no-loop' && inlineValue === undefined) {
        noLoop = true;
      } else if (arg === '--loop-delay') {
        const value = inlineValue ?? args[++i];
        const ms = Number(value);
        if (value === undefined || value.trim() === '' || !Number.isInteger(ms) || ms < 0) {
          throw new CliUsageError(`--loop-delay requires a whole number of milliseconds\n${USAGE}`);
        }
        loopDelay = ms;
      } else if (arg === '--start') {
        const value = inlineValue ?? args[++i];
        if (value !== 'final' && value !== 'beginning') {
          throw new CliUsageError(`--start requires 'final' or 'beginning'\n${USAGE}`);
        }
        start = value;
      } else if (arg === '--fps') {
        const value = inlineValue ?? args[++i];
        const n = Number(value);
        if (
          value === undefined ||
          value.trim() === '' ||
          !Number.isInteger(n) ||
          n < 1 ||
          n > 120
        ) {
          throw new CliUsageError(`--fps requires a whole number between 1 and 120\n${USAGE}`);
        }
        fps = n;
      } else if (arg === '--font-size') {
        const value = inlineValue ?? args[++i];
        const n = Number(value);
        if (value === undefined || value.trim() === '' || !Number.isInteger(n) || n < 6 || n > 72) {
          throw new CliUsageError(`--font-size requires a whole number between 6 and 72\n${USAGE}`);
        }
        fontSize = n;
      } else if (arg === '--allow-exec' && inlineValue === undefined) {
        allowExec = true;
      } else if (arg === '--record' && inlineValue === undefined) {
        record = true;
      } else if (arg === '--allow-show-outside-root' && inlineValue === undefined) {
        allowShowOutsideRoot = true;
      } else {
        throw new CliUsageError(`unknown option '${raw}'\n${USAGE}`);
      }
    } else if (file === undefined) {
      file = raw;
    } else {
      throw new CliUsageError(`unexpected extra argument '${raw}'\n${USAGE}`);
    }
  }

  if (file === undefined) {
    throw new CliUsageError(`missing <file>\n${USAGE}`);
  }

  if ((noChrome || noLoop || loopDelay !== undefined || start !== undefined) && format !== 'svg') {
    const flag = noChrome
      ? '--no-chrome'
      : noLoop
        ? '--no-loop'
        : loopDelay !== undefined
          ? '--loop-delay'
          : '--start';
    throw new CliUsageError(`${flag} only applies to --format svg\n${USAGE}`);
  }

  if ((fps !== undefined || fontSize !== undefined) && format !== 'gif' && format !== 'mp4') {
    const flag = fps !== undefined ? '--fps' : '--font-size';
    throw new CliUsageError(`${flag} only applies to --format gif or mp4\n${USAGE}`);
  }

  // Recording runs the commands, and running them is never implied.
  if (record && !allowExec) {
    throw new CliUsageError(
      `--record runs the exec: steps, so it needs --allow-exec too\n${USAGE}`,
    );
  }

  return {
    file,
    outDir,
    format,
    ...(noChrome ? { noChrome } : {}),
    ...(noLoop ? { noLoop } : {}),
    ...(loopDelay === undefined ? {} : { loopDelay }),
    ...(start === undefined ? {} : { start }),
    ...(fps === undefined ? {} : { fps }),
    ...(fontSize === undefined ? {} : { fontSize }),
    ...(allowExec ? { allowExec } : {}),
    ...(record ? { record } : {}),
    ...(allowShowOutsideRoot ? { allowShowOutsideRoot } : {}),
  };
}

function readInput(file: string): string {
  try {
    return readFileSync(file, 'utf8');
  } catch (error) {
    throw fsUsageError('read', file, error);
  }
}

function writeOutput(file: string, write: () => void): void {
  try {
    write();
  } catch (error) {
    throw fsUsageError('write', file, error);
  }
}

/** @returns the written file's path, for the caller to print to stdout. */
export async function runBuild(options: BuildOptions): Promise<string> {
  const outputFormat = getFormat(options.format);
  if (!outputFormat) {
    throw new CliUsageError(
      `unknown --format '${options.format}' — known formats: ${FORMAT_NAMES.join(', ')}`,
    );
  }

  const onWarning = (message: string, line: number, column: number): void =>
    printWarning(options.file, message, line, column);
  let source = readInput(options.file);
  const tape = isTapeFile(options.file);
  // A tape has nowhere to keep recorded output: --record writes a new
  // .terminal.yaml next to it instead, and never over one that exists.
  const recordInto = tape
    ? join(dirname(options.file), `${outputBaseName(options.file)}.terminal.yaml`)
    : options.file;
  if (tape && options.record && existsSync(recordInto)) {
    throw new CliUsageError(
      `${recordInto} already exists — --record on a tape writes a new file; delete it to record again`,
    );
  }
  const parsed = tape
    ? parseTape(source, options.file, { exec: options.allowExec ?? false, onWarning })
    : parse(source, options.file, { onWarning });
  let script = parsed;
  let scriptFile = options.file;
  const executed = await resolveExecSteps(script, options.file, {
    ...(options.allowExec ? { allowExec: true } : {}),
    onWarning,
  });
  script = executed.script;
  if (options.record && (tape || executed.recordings.length > 0)) {
    // From here on the file replays what was recorded; build from that, so the
    // artifact matches what every later build will produce.
    const base = tape ? tapeToSource(parsed, basename(options.file)) : source;
    source = recordIntoSource(base, executed.recordings);
    writeOutput(recordInto, () => writeFileSync(recordInto, source));
    if (tape) process.stderr.write(`${recordInto}: recorded from ${options.file}\n`);
    scriptFile = recordInto;
    script = parse(source, scriptFile, { onWarning });
  }
  const { script: resolved } = await resolveShowSteps(script, scriptFile, {
    ...(options.allowShowOutsideRoot ? { allowOutsideRoot: true } : {}),
    onWarning,
  });
  const cast = compile(resolved);
  const content = await outputFormat.render(cast, {
    chrome: !options.noChrome,
    ...(options.noLoop ? { loop: false } : {}),
    ...(options.loopDelay === undefined ? {} : { loopDelay: options.loopDelay }),
    ...(options.start === undefined ? {} : { start: options.start }),
    ...(options.fps === undefined ? {} : { fps: options.fps }),
    ...(options.fontSize === undefined ? {} : { fontSize: options.fontSize }),
  });

  const outPath = join(options.outDir, `${outputBaseName(options.file)}.${outputFormat.extension}`);
  writeOutput(outPath, () => {
    mkdirSync(options.outDir, { recursive: true });
    writeFileSync(outPath, content);
  });
  return outPath;
}
