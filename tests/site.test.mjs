import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const css = readFileSync(join(root, 'style.css'), 'utf8');
const js = readFileSync(join(root, 'script.js'), 'utf8');

const attr = (tag, name) => (tag.match(new RegExp(`\\s${name}="([^"]*)"`)) || [])[1];

test('one h1', () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
});

test('title and description lengths', () => {
  const title = html.match(/<title>([^<]+)<\/title>/)[1];
  const desc = attr(html.match(/<meta name="description"[^>]*>/)[0], 'content');
  assert.ok(title.length >= 30 && title.length <= 60, `title is ${title.length}`);
  assert.ok(desc.length >= 120 && desc.length <= 160, `description is ${desc.length}`);
});

test('canonical matches og:url', () => {
  const canonical = attr(html.match(/<link rel="canonical"[^>]*>/)[0], 'href');
  const ogUrl = attr(html.match(/<meta property="og:url"[^>]*>/)[0], 'content');
  assert.equal(canonical, ogUrl);
});

test('every image has alt, width and height', () => {
  for (const tag of html.match(/<img\b[^>]*>/g)) {
    assert.ok(attr(tag, 'alt'), `alt missing: ${tag}`);
    assert.ok(attr(tag, 'width') && attr(tag, 'height'), `size missing: ${tag}`);
  }
});

test('local asset paths exist', () => {
  const refs = [
    ...[...html.matchAll(/(?:src|href)="([^"#:]+?)(?:\?[^"]*)?"/g)].map((m) => m[1]),
    ...[...css.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]),
    ...[...js.matchAll(/import\('\.\/([^']+)'\)/g)].map((m) => m[1]),
  ].filter((p) => p && !p.startsWith('mailto') && !p.startsWith('tel'));
  for (const ref of refs) assert.ok(existsSync(join(root, ref)), `missing ${ref}`);
  assert.ok(existsSync(join(root, 'assets/og.jpg')));
});

test('no placeholders or invented contacts', () => {
  const all = html + js;
  assert.doesNotMatch(all, /TODO|lorem|ipsum|\[X\]/i);
  const phones = [...all.matchAll(/\+?94[\s\d]{9,12}/g)].map((m) => m[0].replace(/\D/g, ''));
  for (const p of phones) assert.equal(p, '94763651998');
  const mails = [...all.matchAll(/[\w.-]+@[\w-]+\.[\w.]+/g)].map((m) => m[0]);
  for (const m of mails) assert.equal(m, 'info@compassdigital.space');
});

test('JSON-LD parses and says it is a concept', () => {
  const block = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  const data = JSON.parse(block);
  assert.match(JSON.stringify(data), /fictional/i);
});

test('3D starts only after every constant it uses is declared', () => {
  const call = js.lastIndexOf('\nbootScene();');
  assert.ok(call > 0, 'bootScene() call not found');
  for (const m of js.matchAll(/^(?:const|let) /gm)) assert.ok(m.index < call, `top-level declaration after start at ${m.index}`);
  assert.equal(js.slice(call).trim(), 'bootScene();');
});

test('no social links', () => {
  assert.doesNotMatch(html, /facebook\.com|instagram\.com|tiktok\.com|linkedin\.com|twitter\.com|x\.com\//);
});
