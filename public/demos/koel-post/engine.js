// The four upstream modules in vendor/ are unchanged. See licenses.txt for the revision.
import Voice from './vendor/chibi-tts-looped-cnn.js';
import English from './vendor/english.js';
import Yomi from './vendor/mame-yomi.js';

const stampHash = '09803d8d85a84ce4153b8c4b9838abf1c823c6c3b2cb7c5fa2e9a598712fda0c';

export async function readStamp(bytes) {
  // Check the entire payload, including its manifest, before loading any model data.
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const hash = Array.from(digest, v => v.toString(16).padStart(2, '0')).join('');
  if (hash !== stampHash) throw new Error('The stamp pixels have changed.');

  let offset = 544;
  const manifest = JSON.parse(new TextDecoder().decode(bytes.subarray(0, offset)));
  const [acoustic, english, japanese] = manifest.files.map(([, size]) => {
    const file = bytes.subarray(offset, offset + size);
    offset += size;
    return file;
  });
  const model = Voice.load(acoustic);
  const reader = English.load(english);
  const yomi = Yomi.load(japanese);

  return function speak({ text, voice, target, phones }) {
    const en = Object.create(reader);
    if (target) {
      en.symbols = sentence =>
        reader.symbols(sentence, word =>
          word.toLowerCase() === target ? phones.split(' ') : reader.phones(word),
        );
    }
    const parts = Voice.plan(yomi, text, en).map(sentence =>
      model.synth(Voice.encode(sentence), { voice }),
    );
    const audio = new Float32Array(parts.reduce((n, part) => n + part.length, 0));
    let position = 0;
    for (const part of parts) {
      audio.set(part, position);
      position += part.length;
    }
    let peak = 0;
    for (const sample of audio) peak = Math.max(peak, Math.abs(sample));
    if (!peak || !Number.isFinite(peak)) throw new Error('No speech produced.');
    if (peak > 0.99) for (let i = 0; i < audio.length; i++) audio[i] *= 0.99 / peak;
    return audio;
  };
}
