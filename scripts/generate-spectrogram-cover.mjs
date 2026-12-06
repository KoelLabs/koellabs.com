// Blog cover and social card for the spectrogram tutorial, drawn in the style of the application
// cards on the home page (public/images/card-*.svg): white nested frames cropped by the edges,
// gray pills with a #D0D0D0 outline, and outlined letter tiles. The pills sit in columns like the
// time slices of a spectrogram, with the formant bands of a vowel, a stop gap and its burst.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { chromium } from 'playwright';

const root = path.resolve(import.meta.dirname, '..');
const output = path.join(root, 'public/blog/spectrograms');
const fontData = (await readFile(path.join(root, 'app/fonts/Inter-latin.woff2'))).toString('base64');

// Each stretch of time slices lists its formant bands as [centre at the start, centre at the end,
// thickness], in shares of the plot height from the bottom. Roughly "water": a glide into an open
// vowel, the stop gap and burst of the t, then an r-colored vowel whose third band drops.
const stretches = [
  { columns: 4, bands: [[0.15, 0.2, 0.18], [0.36, 0.46, 0.14], [0.74, 0.76, 0.12]] },
  { columns: 6, bands: [[0.22, 0.22, 0.26], [0.52, 0.52, 0.16], [0.78, 0.78, 0.14]] },
  { columns: 2, bands: [] },
  { columns: 1, bands: [[0.5, 0.5, 0.88]] },
  { columns: 1, bands: [[0.7, 0.7, 0.4]] },
  { columns: 6, bands: [[0.2, 0.16, 0.22], [0.5, 0.42, 0.16], [0.8, 0.62, 0.14]] },
  { columns: 2, bands: [[0.12, 0.1, 0.14]] },
];
const slices = stretches.flatMap(({ columns, bands }) =>
  Array.from({ length: columns }, (_, i) => {
    const t = columns === 1 ? 0 : i / (columns - 1);
    return bands.map(([from, to, thick]) => {
      const centre = from + (to - from) * t;
      return [centre - thick / 2, centre + thick / 2];
    });
  }),
);

const letters = ['w', 'a', 't', 'e', 'r'];

function page({ width, height }) {
  // Layout units match the 1600×900 cover; the social card scales the whole drawing down.
  const s = width / 1600;
  const plotH = 380;
  const column = 34;
  const gap = 20;
  const plotW = slices.length * column + (slices.length - 1) * gap;

  const pills = slices
    .flatMap((bands, i) =>
      bands.map(
        ([from, to]) =>
          `<i style="left:${i * (column + gap)}px;bottom:${from * plotH}px;height:${(to - from) * plotH}px"></i>`,
      ),
    )
    .join('');

  const tiles = letters
    .map((letter, i) => `<b class="${i < 3 ? '' : 'open'}">${letter}</b>`)
    .join('');

  return `<!doctype html><html><head><style>
  @font-face { font-family: Inter; src: url(data:font/woff2;base64,${fontData}) format('woff2'); font-weight: 100 900; }
  * { box-sizing: border-box; margin: 0; }
  html, body { width: ${width}px; height: ${height}px; overflow: hidden; background: white; }
  .stage { position: absolute; left: 0; top: ${(height - 900 * s) / 2}px; width: 1600px; height: 900px;
    transform: scale(${s}); transform-origin: 0 0; font-family: Inter, sans-serif; }
  .outer { position: absolute; background: #fefefe; border: 2.6px solid #d0d0d0; border-radius: 94px;
    box-shadow: 0 12px 40px rgba(0,0,0,.1); }
  .inner { position: absolute; inset: 36px; background: white; border: 2.6px solid #d0d0d0;
    border-radius: 60px; box-shadow: 0 12px 40px rgba(0,0,0,.1); }
  .plot { position: absolute; left: 50%; bottom: 54px; width: ${plotW}px; height: ${plotH}px;
    transform: translateX(-50%); }
  .plot i { position: absolute; width: ${column}px; background: #f0f0f0; border: 2.6px solid #d0d0d0;
    border-radius: 17px; }
  .tiles { position: absolute; left: 50%; top: 50%; display: flex; gap: 22px;
    transform: translate(-50%, -50%); }
  .tiles b { display: grid; place-items: center; width: 128px; height: 128px; border: 3.4px solid #d0d0d0;
    border-radius: 26px; color: #c0c0c0; font-size: 92px; font-weight: 500; letter-spacing: -0.03em;
    line-height: 1; padding-bottom: 12px; }
  .tiles b.open { border-style: dashed; }
</style></head><body><div class="stage">
  <div class="outer" style="left:-120px;right:-120px;top:40px;height:540px">
    <div class="inner"><div class="plot">${pills}</div></div>
  </div>
  <div class="outer" style="left:200px;right:200px;top:626px;height:340px">
    <div class="inner"><div class="tiles" style="top:${(900 - 626 - 36) / 2 - 8}px">${tiles}</div></div>
  </div>
</div></body></html>`;
}

const browser = await chromium.launch({ channel: 'chrome' });
for (const { file, width, height, type } of [
  { file: 'cover.webp', width: 1600, height: 900, type: 'png' },
  { file: 'og.jpg', width: 1200, height: 630, type: 'jpeg' },
]) {
  const tab = await browser.newPage({ viewport: { width, height } });
  await tab.setContent(page({ width, height }));
  await tab.evaluate(() => document.fonts.ready);
  const shot = await tab.screenshot({ type, quality: type === 'jpeg' ? 90 : undefined });
  const target = path.join(output, file);
  if (file.endsWith('.webp')) {
    await sharp(shot).webp({ quality: 90 }).toFile(target);
  } else {
    await writeFile(target, shot);
  }
  await tab.close();
}
await browser.close();
