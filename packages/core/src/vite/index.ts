// @casoon/castwright/vite — compile *.terminal.yaml (and VHS *.tape) at build time.
//
// This, not the Astro integration, is the piece that makes castwright
// universal: one plain Vite plugin covers Astro, SvelteKit, Nuxt, Remix,
// SolidStart, Qwik, VitePress and plain Vite.
//
// `vite` is a type-only peer dependency — a plugin is a plain object, so
// nothing from vite is imported at runtime and installing castwright in a
// project without Vite costs nothing.

import { readFile, stat } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { compile } from '../compiler/compile.js';
import { finalFrameText } from '../compiler/final-frame.js';
import { resolveExecSteps } from '../exec/resolve.js';
import { CastwrightParseError } from '../parser/errors.js';
import { parse } from '../parser/parse.js';
import { resolveShowSteps } from '../show/resolve.js';
import { isTapeFile, parseTape } from '../tape/parse.js';

/** The shape of a Vite plugin, declared locally to avoid importing vite. */
interface VitePluginLike {
  name: string;
  enforce?: 'pre' | 'post';
  transform?: (
    this: { addWatchFile(id: string): void; warn(message: string): void },
    code: string,
    id: string,
  ) => Promise<{ code: string; map: null } | null> | { code: string; map: null } | null;
  configResolved?: (config: { root: string }) => void;
  handleHotUpdate?: (ctx: {
    file: string;
    /** What Vite would update for this file on its own. */
    modules: unknown[];
    server: {
      moduleGraph: {
        getModulesByFile(file: string): Set<unknown> | undefined;
        invalidateModule(mod: unknown): void;
      };
      ws: { send: (p: unknown) => void };
    };
  }) => unknown[] | undefined;
}

export interface CastwrightPluginOptions {
  /** Which files to compile. Default: anything ending in `.terminal.yaml` or `.tape`. */
  include?: (id: string) => boolean;
  /**
   * Also emit the final terminal contents as plain text, for the accessibility
   * fallback. Default true — it costs one headless replay per demo at build
   * time and is what keeps the demo readable before (and without) JavaScript.
   */
  emitFinalFrame?: boolean;
  /**
   * Let `exec:` steps run their commands. Default false: a demo file is not a
   * script anyone should be surprised to find executing. The commands run again
   * on every rebuild of the demo — record them with `castwright build --record`
   * for anything that ships.
   */
  allowExec?: boolean;
  /** The project root `show:` files must live inside. Default: Vite's `root`. */
  root?: string;
  /** Let `show:` read files outside the project root. Default false. */
  allowShowOutsideRoot?: boolean;
}

// Vite's own query suffixes mean "give me this file as X" — `?raw` in
// particular asks for the source text. Compiling those would hand the caller a
// module where they asked for a string, so they are left alone.
const PASSTHROUGH_QUERIES = ['raw', 'url', 'inline', 'worker'];

const DEFAULT_INCLUDE = (id: string): boolean => {
  const [path, query] = id.split('?');
  if (!path?.endsWith('.terminal.yaml') && !path?.endsWith('.tape')) return false;
  if (query === undefined) return true;
  const params = new URLSearchParams(query);
  return !PASSTHROUGH_QUERIES.some((name) => params.has(name));
};

/**
 * The module a `*.terminal.yaml` import evaluates to.
 *
 * ```ts
 * import demo from './install.terminal.yaml';
 * demo.cast        // the compiled Cast, ready for the player
 * demo.finalFrame  // the end state as plain text, for the a11y fallback
 * ```
 */
export interface TerminalYamlModule {
  cast: import('../types.js').Cast;
  finalFrame: string;
}

export function castwright(options: CastwrightPluginOptions = {}): VitePluginLike {
  const include = options.include ?? DEFAULT_INCLUDE;
  const emitFinalFrame = options.emitFinalFrame ?? true;
  const allowExec = options.allowExec ?? false;
  let root = options.root;
  // Maps resolved `show:` file paths to the demo module IDs that depend on them,
  // so editing a shown snippet invalidates and reloads the demo in Vite dev.
  const showDeps = new Map<string, Set<string>>();
  const depsByModule = new Map<string, Set<string>>();
  // Cache compiled modules by file + source + show-dep timestamps so SSR and
  // client transforms of the same file do not run `exec:` or xterm twice.
  const cache = new Map<string, { source: string; depsSig: string; code: string }>();

  async function depsSignature(deps: Iterable<string>): Promise<string> {
    const parts: string[] = [];
    for (const dep of deps) {
      try {
        const info = await stat(dep);
        parts.push(`${dep}:${info.mtimeMs}:${info.size}`);
      } catch {
        parts.push(`${dep}:missing`);
      }
    }
    return parts.join('|');
  }

  return {
    name: 'castwright',
    // Run before Vite's own asset handling, which would otherwise treat the
    // YAML file as a static asset and never hand it here.
    enforce: 'pre',

    configResolved(config) {
      root ??= config.root;
    },

    handleHotUpdate({ file, modules, server }) {
      const resolved = resolve(file);
      cache.delete(resolved);
      const dependents = showDeps.get(resolved);
      if (!dependents || dependents.size === 0) return;
      const affected: unknown[] = [];
      for (const id of dependents) {
        cache.delete(id);
        const mods = server.moduleGraph.getModulesByFile(id);
        if (!mods) continue;
        for (const mod of mods) {
          server.moduleGraph.invalidateModule(mod);
          affected.push(mod);
        }
      }
      // The returned list replaces Vite's: a shown file the app also imports has
      // to stay in it, or editing it would update the demo and not the app.
      return affected.length > 0 ? [...new Set([...modules, ...affected])] : undefined;
    },

    async transform(code, id) {
      if (!include(id)) return null;

      const file = id.split('?')[0] ?? id;
      // `code` is what Vite read; fall back to reading ourselves if a previous
      // plugin handed us something else (e.g. an asset URL stub).
      const source = code.trimStart().startsWith('export ') ? await readFile(file, 'utf8') : code;

      const cached = cache.get(file);
      if (cached && cached.source === source) {
        const deps = depsByModule.get(file) ?? [];
        const sig = await depsSignature(deps);
        if (sig === cached.depsSig) {
          for (const dep of deps) this.addWatchFile(dep);
          return { code: cached.code, map: null };
        }
      }

      let cast: import('../types.js').Cast;
      try {
        const onWarning = (message: string, line: number, column: number): void =>
          this.warn(`${file}:${line}:${column}: ${message}`);
        const parsed = isTapeFile(file)
          ? parseTape(source, file, { exec: allowExec, onWarning })
          : parse(source, file, { onWarning });
        const executed = await resolveExecSteps(parsed, file, { allowExec, onWarning });
        // A file shown with `show:` is part of this module: editing it must
        // recompile the demo, in dev (HMR) and in watch builds alike. Watched
        // before it is read, so a file that does not exist yet is picked up
        // when it appears.
        const prevDeps = depsByModule.get(file);
        if (prevDeps) {
          for (const dep of prevDeps) {
            const set = showDeps.get(dep);
            set?.delete(file);
            if (set?.size === 0) showDeps.delete(dep);
          }
        }
        const nextDeps = new Set<string>();
        for (const step of executed.script.steps) {
          if (step.kind === 'show') {
            const dep = resolve(dirname(file), step.file);
            this.addWatchFile(dep);
            nextDeps.add(dep);
            const set = showDeps.get(dep) ?? new Set<string>();
            set.add(file);
            showDeps.set(dep, set);
          }
        }
        if (nextDeps.size > 0) depsByModule.set(file, nextDeps);
        else depsByModule.delete(file);
        const { script } = await resolveShowSteps(executed.script, file, {
          ...(root === undefined ? {} : { root }),
          ...(options.allowShowOutsideRoot ? { allowOutsideRoot: true } : {}),
          onWarning,
        });
        cast = compile(script);
      } catch (error) {
        if (error instanceof CastwrightParseError) {
          // A compile error must be a build error with file/line/column, not a
          // blank box at runtime. Vite prints `message` and uses `loc`.
          const enriched = Object.assign(new Error(error.message), {
            id: file,
            loc: { file, line: error.position.line, column: error.position.column },
          });
          throw enriched;
        }
        throw error;
      }

      const finalFrame = emitFinalFrame ? await finalFrameText(cast) : '';
      const outputCode = `export const cast = ${JSON.stringify(cast)};
export const finalFrame = ${JSON.stringify(finalFrame)};
export default { cast, finalFrame };
`;
      const deps = depsByModule.get(file) ?? [];
      cache.set(file, { source, depsSig: await depsSignature(deps), code: outputCode });

      return {
        code: outputCode,
        map: null,
      };
    },
  };
}

export default castwright;
