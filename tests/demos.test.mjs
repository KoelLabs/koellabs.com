import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import { readStamp } from '../public/demos/koel-post/engine.js';

const root = path.resolve(import.meta.dirname, '..');
const built = path.join(root, '.next/standalone');

test('demo pages are unlisted, have their own share metadata, and have no index page', async () => {
  const app = path.join(root, '.next/server/app');
  const pages = (await readdir(app, { recursive: true })).filter(name => name.endsWith('.html'));
  assert.ok(pages.includes('demo/koel-post.html'));
  assert.ok(!pages.includes('demo.html'));
  for (const page of pages) {
    const html = await readFile(path.join(app, page), 'utf8');
    if (!page.startsWith('demo/')) {
      assert.doesNotMatch(html, /href="(?:https:\/\/koellabs\.com)?\/demo\//, page);
      continue;
    }
    const url = 'https://koellabs.com/' + page.slice(0, -5);
    assert.match(html, /name="robots" content="noindex, nofollow"/, page);
    assert.doesNotMatch(html, /name="googlebot" content="index/);
    assert.ok(html.includes(`rel="canonical" href="${url}"`), page);
    assert.ok(html.includes(`property="og:url" content="${url}"`), page);
    const image = html.match(/property="og:image" content="https:\/\/koellabs\.com(.*?)"/)?.[1];
    assert.ok(
      image && html.includes(`name="twitter:image" content="https://koellabs.com${image}"`),
    );
    const { width, height } = await sharp(path.join(built, 'public', image)).metadata();
    assert.deepEqual([width, height], [1200, 630]);
  }
  for (const file of ['sitemap.xml', 'news-sitemap.xml']) {
    assert.doesNotMatch(
      await readFile(path.join(built, 'public', file), 'utf8'),
      /koellabs\.com\/demo\//,
    );
  }
});

test('the packaged PNG alone supplies all three files for both languages', async () => {
  const pathToStamp = 'demos/koel-post/stamp.png';
  const manifest = JSON.parse(await readFile(path.join(root, 'lib/generated/images.json'), 'utf8'));
  assert.ok(!manifest['/' + pathToStamp], 'The stamp must never be resized or recompressed');
  const { info, data } = await sharp(path.join(built, 'public', pathToStamp))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height, info.channels], [750, 750, 3]);
  const bytes = new Uint8Array(750 * 750);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = ((data[3 * i] & 7) << 5) | ((data[3 * i + 1] & 7) << 2) | (data[3 * i + 2] & 3);
  }
  const speak = await readStamp(bytes);
  for (const voice of [2, 3]) {
    const request = { text: 'One for Berlin.', voice, target: 'berlin' };
    const germany = speak({ ...request, phones: 'B ER0 L IH1 N' });
    const ohio = speak({ ...request, phones: 'B ER1 L IH0 N' });
    // The vocoder uses random noise. Compare the timing change from stress, not the waveform.
    assert.notEqual(germany.length, ohio.length);
    assert.ok(germany.length > 5000 && ohio.length > 5000);
  }
  for (const voice of [0, 1])
    assert.ok(speak({ text: 'この切手は話せます。', voice }).length > 5000);
  bytes[5000] ^= 1;
  await assert.rejects(readStamp(bytes), /pixels/);
});
