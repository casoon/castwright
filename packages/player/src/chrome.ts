// The DOM around the terminal: window chrome, transport controls, and the
// wrapper that keeps the element's original light-DOM children as the
// accessibility fallback. No shadow DOM — see meta/decisions.md.

import type { ChromeMode, ControlsMode } from './types.js';

export interface ChromeOptions {
  title: string | undefined;
  chrome: ChromeMode;
  controls: ControlsMode;
  speedControl?: boolean;
  copy?: boolean;
  fullscreen?: boolean;
}

export interface Chrome {
  root: HTMLElement;
  /** The padded box that clips and sizes the terminal. */
  screen: HTMLElement;
  /** The transform target inside `screen` — the terminal opens into this. */
  scaler: HTMLElement;
  playPause: HTMLButtonElement;
  restart: HTMLButtonElement;
  /** The seek slider (role="slider"); `progressBar` is its fill. */
  progress: HTMLElement;
  progressBar: HTMLElement;
  time: HTMLElement;
  /** Present only with `speedControl`. */
  speed: HTMLButtonElement | undefined;
  /** Present only with `copy`. */
  copy: HTMLButtonElement | undefined;
  /** The aria-live region that confirms a copy. Present only with `copy`. */
  copyStatus: HTMLElement | undefined;
  /** Present only with `fullscreen`. */
  fullscreen: HTMLButtonElement | undefined;
  fallback: HTMLElement;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

export type IconName =
  | 'play'
  | 'pause'
  | 'restart'
  | 'copy'
  | 'fullscreen-enter'
  | 'fullscreen-exit';

const ICON_PATHS: Record<IconName, { d: string; fill?: boolean }> = {
  play: { d: 'M5 3.5v9l8-4.5-8-4.5z', fill: true },
  pause: { d: 'M4.5 3.5h2.5v9H4.5zm4.5 0h2.5v9H9z', fill: true },
  restart: { d: 'M3.5 8a4.5 4.5 0 1 1 1.3 3.2M3.5 4.5V8h3.5' },
  copy: { d: 'M5.5 5.5h7v8h-7zM3.5 10.5V3.5h7' },
  'fullscreen-enter': { d: 'M3 6V3h3M10 3h3v3M13 10v3h-3M6 13H3v-3' },
  'fullscreen-exit': { d: 'M6 3v3H3M13 6h-3V3M10 13v-3h3M3 10h3v3' },
};

/** Replaces a button's visual icon with an inline SVG (never rendered as emoji). */
export function setIcon(el: HTMLButtonElement, icon: IconName): void {
  const doc = el.ownerDocument;
  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const spec = ICON_PATHS[icon];
  const path = doc.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', spec.d);
  if (spec.fill) {
    path.setAttribute('fill', 'currentColor');
  } else {
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.6');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
  }
  svg.appendChild(path);
  el.replaceChildren(svg);
}

function button(
  doc: Document,
  action: string,
  label: string,
  content: string | IconName,
  isIcon = false,
): HTMLButtonElement {
  const el = doc.createElement('button');
  el.type = 'button';
  el.className = 'castwright-btn';
  el.setAttribute('data-action', action);
  el.setAttribute('aria-label', label);
  if (isIcon) setIcon(el, content as IconName);
  else el.textContent = content;
  return el;
}

/**
 * Rebuilds `host`'s contents: existing children move into a visually hidden
 * fallback, and the chrome is appended around a fresh screen container.
 */
export function buildChrome(host: HTMLElement, options: ChromeOptions): Chrome {
  const doc = host.ownerDocument;
  // Styling hooks, so both the attribute path and mount() options land in the
  // same place for CSS to react to.
  host.setAttribute('data-chrome', options.chrome);
  host.setAttribute('data-controls', options.controls);

  const fallback = doc.createElement('div');
  fallback.className = 'castwright-fallback';
  while (host.firstChild) fallback.appendChild(host.firstChild);

  const bar = doc.createElement('div');
  bar.className = 'castwright-chrome';

  const dots = doc.createElement('span');
  dots.className = 'castwright-dots';
  dots.setAttribute('aria-hidden', 'true');
  dots.append(doc.createElement('i'), doc.createElement('i'), doc.createElement('i'));

  const titleEl = doc.createElement('span');
  titleEl.className = 'castwright-title';
  titleEl.setAttribute('aria-hidden', 'true'); // decorative; the name comes from `label`
  titleEl.textContent = options.title ?? '';

  bar.append(dots, titleEl);

  // The live terminal is presentational: the fallback carries the real text, so
  // exposing both would make a screen reader read the same content twice.
  const screen = doc.createElement('div');
  screen.className = 'castwright-screen';
  screen.setAttribute('aria-hidden', 'true');

  // A demo authored at 80 columns is physically wider than a phone. Rather than
  // overflow (which cuts off the controls) or reflow (which would re-wrap lines
  // the author composed), the terminal keeps its authored geometry and the
  // whole thing is scaled down to fit — see fitToWidth() in player.ts.
  const scaler = doc.createElement('div');
  scaler.className = 'castwright-scaler';
  screen.appendChild(scaler);

  const transport = doc.createElement('div');
  transport.className = 'castwright-transport';

  const playPause = button(doc, 'playpause', 'Play', 'play', true);
  const restart = button(doc, 'restart', 'Restart', 'restart', true);

  const progress = doc.createElement('div');
  progress.className = 'castwright-progress';
  // A real slider, so the position is seekable by pointer and keyboard. Its
  // value attributes are updated once per whole second, not per frame, so
  // assistive technology is not flooded (see render() in player.ts).
  progress.setAttribute('role', 'slider');
  progress.setAttribute('tabindex', '0');
  progress.setAttribute('aria-label', 'Seek');
  progress.setAttribute('aria-valuemin', '0');
  progress.setAttribute('aria-valuenow', '0');
  const progressBar = doc.createElement('div');
  progressBar.className = 'castwright-progress-bar';
  progress.appendChild(progressBar);

  const time = doc.createElement('span');
  time.className = 'castwright-time';
  time.setAttribute('aria-hidden', 'true');

  transport.append(playPause, restart, progress, time);

  let speed: HTMLButtonElement | undefined;
  if (options.speedControl && options.controls !== 'none') {
    speed = button(doc, 'speed', 'Playback speed', '1×');
    transport.append(speed);
  }

  let copy: HTMLButtonElement | undefined;
  let copyStatus: HTMLElement | undefined;
  if (options.copy && options.controls !== 'none') {
    copy = button(doc, 'copy', 'Copy terminal text', 'copy', true);
    // Always in the DOM (empty) so assistive technology registers the live
    // region before its text changes.
    copyStatus = doc.createElement('span');
    copyStatus.className = 'castwright-copy-status';
    copyStatus.setAttribute('role', 'status');
    copyStatus.setAttribute('aria-live', 'polite');
    transport.append(copy, copyStatus);
  }

  let fullscreen: HTMLButtonElement | undefined;
  if (options.fullscreen && options.controls !== 'none') {
    fullscreen = button(doc, 'fullscreen', 'Enter fullscreen', 'fullscreen-enter', true);
    transport.append(fullscreen);
  }

  if (options.chrome === 'window') host.append(bar);
  host.append(screen);
  if (options.controls !== 'none') host.append(transport);
  host.append(fallback);

  return {
    root: host,
    screen,
    scaler,
    playPause,
    restart,
    progress,
    progressBar,
    time,
    speed,
    copy,
    copyStatus,
    fullscreen,
    fallback,
  };
}

export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
