import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CliUsageError } from '../errors.js';
import { parseValidateArgs, runValidate } from '../validate.js';

describe('parseValidateArgs', () => {
  it('accepts one or more file paths', () => {
    expect(parseValidateArgs(['a.terminal.yaml']).files).toEqual(['a.terminal.yaml']);
    expect(parseValidateArgs(['a.terminal.yaml', 'b.terminal.yaml']).files).toEqual([
      'a.terminal.yaml',
      'b.terminal.yaml',
    ]);
  });

  it('rejects zero files', () => {
    expect(() => parseValidateArgs([])).toThrow(CliUsageError);
  });

  it('rejects an option-looking argument', () => {
    expect(() => parseValidateArgs(['--bogus'])).toThrow(/unknown option/);
  });
});

// A named helper, rather than `ReturnType<typeof vi.spyOn<...>>`, so TS resolves
// the actual method-spy overload instead of ambiguously picking the getter one.
function spyOnStderrWrite() {
  return vi.spyOn(process.stderr, 'write');
}
type WriteSpy = ReturnType<typeof spyOnStderrWrite>;

describe('runValidate', () => {
  let dir: string;
  let stderr: string[];
  let stderrSpy: WriteSpy;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'castwright-validate-'));
    stderr = [];
    stderrSpy = spyOnStderrWrite().mockImplementation((chunk) => {
      stderr.push(String(chunk));
      return true;
    });
  });

  afterEach(() => {
    stderrSpy.mockRestore();
    rmSync(dir, { recursive: true, force: true });
  });

  it('returns true and prints nothing for a valid file', async () => {
    const file = join(dir, 'good.terminal.yaml');
    writeFileSync(
      file,
      'version: 1\nterminal: { cols: 80, rows: 24 }\nsteps:\n  - wait: 1\n',
      'utf8',
    );

    const ok = await runValidate([file]);

    expect(ok).toBe(true);
    expect(stderr).toEqual([]);
  });

  it('returns false and reports a positioned error for an invalid file, without stopping at the first failure', async () => {
    const bad = join(dir, 'bad.terminal.yaml');
    const good = join(dir, 'good.terminal.yaml');
    writeFileSync(
      bad,
      'version: 1\nterminal: { cols: 80, rows: 24 }\nsteps:\n  - clear: false\n',
      'utf8',
    );
    writeFileSync(
      good,
      'version: 1\nterminal: { cols: 80, rows: 24 }\nsteps:\n  - wait: 1\n',
      'utf8',
    );

    const ok = await runValidate([bad, good]);

    expect(ok).toBe(false);
    expect(stderr.join('')).toContain('bad.terminal.yaml');
    expect(stderr.join('')).toContain('must be `true`');
  });

  it('checks every file even after an earlier one fails', async () => {
    const bad = join(dir, 'bad.terminal.yaml');
    const alsoBad = join(dir, 'also-bad.terminal.yaml');
    writeFileSync(
      bad,
      'version: 1\nterminal: { cols: 80, rows: 24 }\nsteps:\n  - clear: false\n',
      'utf8',
    );
    writeFileSync(alsoBad, 'version: 2\nterminal: { cols: 80, rows: 24 }\nsteps: []\n', 'utf8');

    const ok = await runValidate([bad, alsoBad]);

    expect(ok).toBe(false);
    const joined = stderr.join('');
    expect(joined).toContain('bad.terminal.yaml');
    expect(joined).toContain('also-bad.terminal.yaml');
  });

  it('prints a warning but still returns true', async () => {
    const file = join(dir, 'warn.terminal.yaml');
    writeFileSync(
      file,
      'version: 1\nterminal: { cols: 5, rows: 24 }\nsteps:\n  - output: "this is way too wide"\n',
      'utf8',
    );

    const ok = await runValidate([file]);

    expect(ok).toBe(true);
    expect(stderr.join('')).toContain('warning');
  });

  it('shows the offending source line under a caret, without colour in a pipe', async () => {
    const file = join(dir, 'bad.terminal.yaml');
    writeFileSync(
      file,
      'version: 1\nterminal: { cols: 80, rows: 24 }\nsteps:\n  - clear: false\n',
      'utf8',
    );

    await runValidate([file]);

    const out = stderr.join('');
    expect(out).toContain(`${file}:4:`);
    expect(out).toContain('- clear: false');
    expect(out).toMatch(/\^/);
    // biome-ignore lint/suspicious/noControlCharactersInRegex: asserting that no ANSI escape is written
    expect(out).not.toMatch(/\u001b/);
  });

  describe('in GitHub Actions', () => {
    let stdout: string[];
    let stdoutSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      vi.stubEnv('GITHUB_ACTIONS', 'true');
      stdout = [];
      stdoutSpy = vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
        stdout.push(String(chunk));
        return true;
      });
    });

    afterEach(() => {
      stdoutSpy.mockRestore();
      vi.unstubAllEnvs();
    });

    it('writes one annotation per error and warning on stdout', async () => {
      const bad = join(dir, 'bad.terminal.yaml');
      const warn = join(dir, 'warn.terminal.yaml');
      writeFileSync(
        bad,
        'version: 1\nterminal: { cols: 80, rows: 24 }\nsteps:\n  - clear: false\n',
        'utf8',
      );
      writeFileSync(
        warn,
        'version: 1\nterminal: { cols: 5, rows: 24 }\nsteps:\n  - output: "this is way too wide"\n',
        'utf8',
      );

      await runValidate([bad, warn]);

      const out = stdout.join('');
      expect(out).toContain(`::error file=${bad},line=4,col=`);
      expect(out).toContain(`::warning file=${warn},line=4,col=`);
    });

    it('writes nothing to stdout when every file is clean', async () => {
      const good = join(dir, 'good.terminal.yaml');
      writeFileSync(
        good,
        'version: 1\nterminal: { cols: 80, rows: 24 }\nsteps:\n  - wait: 1\n',
        'utf8',
      );

      await runValidate([good]);

      expect(stdout).toEqual([]);
    });
  });
});
