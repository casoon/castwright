// Argument parsing for `castwright dev`, split from dev.ts so the CLI can
// validate the command line without importing Vite.

import { CliUsageError } from './errors.js';

export interface DevArgs {
  file: string;
  port: number;
  /** Let `exec:` steps run their commands — on every save. */
  allowExec?: boolean;
  /** Let `show:` read files outside the working directory. */
  allowShowOutsideRoot?: boolean;
}

export const USAGE =
  'usage: castwright dev <file> [--port <n>] [--allow-exec] [--allow-show-outside-root]';
const DEFAULT_PORT = 4321;

export function parseDevArgs(args: string[]): DevArgs {
  let file: string | undefined;
  let port = DEFAULT_PORT;
  let allowExec = false;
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
      if (arg === '--port' || arg === '-p') {
        const value = inlineValue ?? args[++i];
        if (value === undefined) throw new CliUsageError(`${arg} requires a value\n${USAGE}`);
        const parsed = Number(value);
        if (value.trim() === '' || !Number.isInteger(parsed) || parsed <= 0 || parsed > 65535) {
          throw new CliUsageError(`${arg} must be a port number, got '${value}'\n${USAGE}`);
        }
        port = parsed;
      } else if (arg === '--allow-exec' && inlineValue === undefined) {
        allowExec = true;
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

  if (file === undefined) throw new CliUsageError(`missing <file>\n${USAGE}`);
  return {
    file,
    port,
    ...(allowExec ? { allowExec } : {}),
    ...(allowShowOutsideRoot ? { allowShowOutsideRoot } : {}),
  };
}
