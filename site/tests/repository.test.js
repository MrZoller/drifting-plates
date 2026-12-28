// What the repository itself holds. Nothing in the site's own tests looks at that, so one stray entry
// can ride in with an unrelated change: pull request 41 carried a link, site/node_modules, that
// pointed at a folder on the machine it was written on. It broke nothing, because installing the
// packages replaces it, and it had no business being there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('the repository holds plain files only: no links, and no other repository inside it', (t) => {
  // a copy with no history, such as a downloaded archive, has nothing to ask
  if (!fs.existsSync(path.join(root, '.git'))) return t.skip('not a git checkout');
  const listed = execFileSync('git', ['ls-files', '-s', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const entries = listed.split('\0').filter(Boolean);
  assert.ok(entries.length > 100, 'the list is the whole repository');
  // 100644 is a file and 100755 one that can be run; 120000 is a link and 160000 another repository
  const odd = entries.filter((entry) => !/^100(644|755) /.test(entry)).map((entry) => entry.split('\t')[1]);
  assert.deepEqual(odd, []);
  return undefined;
});

test('installed packages are ignored as a folder and as a link to one', () => {
  const lines = fs.readFileSync(path.join(root, '.gitignore'), 'utf8').split('\n');
  // "node_modules/" matches a folder only, and a link to a folder is not one
  assert.deepEqual(lines.filter((line) => /node_modules/.test(line) && !line.startsWith('#')), ['node_modules', 'site/node_modules']);
});
