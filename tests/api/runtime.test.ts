import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

test('server-side admin management loads as emitted ESM without a TypeScript resolver', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'genbi-api-runtime-'));
  try {
    await build({
      entryPoints: ['src/utils/adminManagement.ts', 'src/utils/cmsLogic.ts'],
      bundle: false,
      platform: 'node',
      format: 'esm',
      outdir: directory,
    });
    writeFileSync(join(directory, 'package.json'), '{"type":"module"}');
    const output = execFileSync(process.execPath, [
      '--input-type=module', '--eval',
      'const module = await import(process.argv[1]); console.log(typeof module.normalizeCmsDocument);',
      pathToFileURL(join(directory, 'adminManagement.js')).href,
    ], { encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: '' } });
    assert.equal(output.trim(), 'function');
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
