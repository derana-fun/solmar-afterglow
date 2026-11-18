// Verify clean exports, artifact limits and every output byte without retaining out/.
import assert from 'node:assert/strict';
import { readdir, readFile, lstat, mkdir, rm, access } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const output = resolve(root, 'out');
try {
  await access(output);
  throw new Error('out/ already exists. Inspect its contents before removing it.');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

async function snapshot(directory, prefix = '', files = new Map()) {
  for (const name of (await readdir(directory)).sort()) {
    const path = `${directory}/${name}`, relative = `${prefix}${name}`;
    const stat = await lstat(path);
    assert(!stat.isSymbolicLink(), `No symlink: ${relative}`);
    if (stat.isDirectory()) await snapshot(path, `${relative}/`, files);
    else {
      assert(stat.isFile(), `Regular file: ${relative}`);
      files.set(relative, await readFile(path));
    }
  }
  return files;
}

function jpegSize(bytes) {
  assert.equal(bytes.readUInt16BE(0), 0xffd8, 'JPEG starts with SOI');
  assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9, 'JPEG ends with EOI');
  let offset = 2;
  while (offset < bytes.length) {
    assert.equal(bytes[offset++], 0xff);
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    const length = bytes.readUInt16BE(offset);
    if ([0xc0, 0xc1, 0xc2].includes(marker)) {
      return [bytes.readUInt16BE(offset + 5), bytes.readUInt16BE(offset + 3)];
    }
    offset += length;
  }
  throw new Error('JPEG has no supported frame');
}

function checkLimits(files) {
  const game = [...files].filter(([path]) => path.startsWith('game/'));
  const bytes = game.reduce((sum, [, data]) => sum + data.length, 0);
  assert(game.length < 900);assert(bytes < 40 * 1024 * 1024);
  assert(files.get('game/index.html').length < 1024 * 1024);
  assert(files.get('dossier.json').length <= 1.5 * 1024 * 1024);
  const screenshots = [...files].filter(([path]) => path.startsWith('screenshots/'));
  assert.equal(screenshots.length, 4);
  for (const [path, data] of screenshots) {
    const [width, height] = jpegSize(data);
    assert(data.length <= 256 * 1024, path);
    assert(Math.max(width, height) <= 1280 && Math.min(width, height) >= 480, path);
    console.log(path, `${width}x${height}`, `${data.length} bytes`);
  }
  console.log('GAME', game.length, 'files', bytes, 'bytes',
    'INDEX', files.get('game/index.html').length, 'bytes');
}

try {
  let first;
  for (let run = 0; run < 2; run++) {
    await mkdir(output);
    const result = spawnSync(process.execPath, ['main.ts'], {
      cwd: root, env: { ...process.env, MAKEFUN_OUTPUT_DIR: 'out' }, encoding: 'utf8'
    });
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const files = await snapshot(output);
    if (!first) { first = files;checkLimits(files); }
    else {
      assert.deepEqual([...files.keys()], [...first.keys()], 'Every output path matches');
      for (const [path, data] of files) assert(data.equals(first.get(path)), `Every byte matches: ${path}`);
      console.log('Two clean exports match:', files.size, 'paths, including dossier.json');
      console.log('DOSSIER SHA-256', createHash('sha256').update(files.get('dossier.json')).digest('hex'));
    }
    await rm(output, { recursive: true });
  }
} finally {
  await rm(output, { recursive: true, force: true });
}
