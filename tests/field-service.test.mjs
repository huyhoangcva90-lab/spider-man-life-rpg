import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fieldAppUrl } from '../js/ui/FieldApps.js';

const vercel = JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));

test('Spider Field links serve local migrated Gambit apps without external redirects', () => {
  assert.equal(fieldAppUrl('launcher'), './field/index.html');
  for (const app of ['routine', 'dopamine', 'finance', 'journal', 'gym', 'english', 'oracle', 'style30', 'someday']) {
    assert.equal(fieldAppUrl(app), `./field/apps/${app}/index.html`);
  }
  assert.equal(vercel.redirects.length, 0);
});

test('Spider keeps a local export path for data saved before the domain move', () => {
  const page = fs.readFileSync(new URL('../field-transfer.html', import.meta.url), 'utf8');
  assert.match(page, /Tải dữ liệu Field/);
  assert.match(page, /gambit-d9b\.pages\.dev\/field\//);
});
