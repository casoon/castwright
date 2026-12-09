// Output format registry: `--format` dispatch is structured so later renderers
// are registrations rather than if-branches; `build.ts` never grows an
// `if (format === ...)` chain.

import { serializeCast } from '../compiler/serialize.js';
import { type RasterOptions, renderGif, renderMp4 } from '../exporters/raster.js';
import { renderSvg, type SvgOptions } from '../exporters/svg.js';
import type { Cast } from '../types.js';

export interface FormatRenderOptions extends SvgOptions, RasterOptions {}

export interface OutputFormat {
  /** File extension without the dot, e.g. 'cast'. */
  extension: string;
  /** Formats read only the options that apply to them. */
  render: (
    cast: Cast,
    options: FormatRenderOptions,
  ) => string | Uint8Array | Promise<string | Uint8Array>;
}

const FORMATS: Record<string, OutputFormat> = {
  cast: { extension: 'cast', render: (cast) => serializeCast(cast) },
  svg: { extension: 'svg', render: renderSvg },
  gif: { extension: 'gif', render: (cast, options) => renderGif(cast, options) },
  mp4: { extension: 'mp4', render: (cast, options) => renderMp4(cast, options) },
};

export const FORMAT_NAMES: readonly string[] = Object.keys(FORMATS);

export function getFormat(name: string): OutputFormat | undefined {
  return Object.hasOwn(FORMATS, name) ? FORMATS[name] : undefined;
}
