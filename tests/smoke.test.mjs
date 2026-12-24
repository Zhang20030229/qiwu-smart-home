import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { runInNewContext, Script } from 'node:vm';

const asset = (name) => readFileSync(new URL('../dist/' + name, import.meta.url));
const text = (name) => asset(name).toString();
const seed = text('demo.js');
const { rooms, cabinets, items, lookup } = runInNewContext(
  text('photos.js') +
    '\n' +
    seed +
    '\n' +
    ';({rooms,cabinets,items:expandRecords(items,()=>++serial),lookup:i=>images.get(photoKey(i))})',
);
const raw = gunzipSync(asset('home.gz'));
const readModel = runInNewContext(text('render.js') + '\nreadModel');
const model = readModel(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));

test('All entry point scripts and styles are present and parseable', () => {
  const html = text('index.html');
  const list = [...html.matchAll(/(?:src|href)="([^"]+\.(js|css))"/g)];
  assert.ok(list.length >= 8);
  for (const [, file, ext] of list) {
    const data = text(file);
    assert.ok(data.length);
    if (ext === 'js') new Script(data, { filename: file });
  }
});

test('Every cabinet is represented in the 3D mesh and has valid geometry', () => {
  const meshIds = new Set();
  assert.ok(model.nv > 0 && model.idx.length > 0);
  assert.equal(raw.length, 8 + 10 * model.nv + 4 * model.idx.length);
  for (let j = 6; j < model.v.length; j += 7) meshIds.add(model.v[j]);
  for (const c of cabinets) {
    assert.ok(meshIds.has(c.id), c.name);
    assert.ok(rooms[c.r]);
  }
  for (const point of model.idx) assert.ok(point < model.nv);
});

test('The demo contains 91 cards and 183 items in 10 cabinets', () => {
  assert.equal(cabinets.length, 10);
  assert.equal(items.length, 91);
  assert.equal(
    items.reduce((n, i) => n + i.q, 0),
    183,
  );
  assert.equal(new Set(items.map((i) => i.uid)).size, items.length);
  for (const item of items) {
    const c = cabinets.find((c) => c.id === item.c);
    assert.ok(c?.layers[item.l], item.name);
    assert.ok(lookup(item), item.name);
  }
  for (const key of new Set(items.map((i) => lookup(i).sheet))) {
    assert.equal(asset('img/' + key + '.webp').toString('ascii', 8, 12), 'WEBP');
  }
});

test('All 32 wardrobe cards represent individual items with distinct photos', () => {
  const clothes = items.filter((i) => i.c === 4);
  assert.equal(clothes.length, 32);
  assert.ok(clothes.every((i) => i.q === 1));
  assert.equal(new Set(clothes.map((i) => i.pic)).size, 32);
});
