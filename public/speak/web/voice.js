// SPDX-License-Identifier: Apache-2.0
import init, { Speak } from './speak.js';

const json = value =>
  JSON.stringify(value, (k, v) => {
    if (typeof v === 'number' && !Number.isFinite(v)) throw Error('Invalid number in ' + k);
    return v;
  });
async function get(url) {
  const response = await fetch(url);
  if (!response.ok) throw Error('Could not load ' + url.pathname + ' (' + response.status + ')');
  return response;
}
export async function loadSpeech({
  model = new URL('../model.bin', import.meta.url),
  compressed = false,
} = {}) {
  const wasm = async () => {
    const file = new URL(compressed ? 'speak.wasm.gz' : 'speak_bg.wasm', import.meta.url);
    const response = await get(file);
    const module_or_path =
      compressed && !response.headers.has('Content-Encoding')
        ? new Response(response.body.pipeThrough(new DecompressionStream('gzip')), {
            headers: { 'Content-Type': 'application/wasm' },
          })
        : response;
    return init({ module_or_path });
  };
  const [bytes] = await Promise.all([get(model).then(r => r.arrayBuffer()), wasm()]);
  let s = new Speak(new Uint8Array(bytes)),
    generation = 0;
  function check() {
    if (!s) throw Error('Closed speaker');
  }
  function* parts(request) {
    check();
    if (!Array.isArray(request?.segments)) {
      yield s.score(json(request));
      return;
    }
    // Validate the full plan before emitting audio. Each completed cue is speakable independently.
    s.describe(json(request));
    const { segments, ...base } = request;
    for (const [i, seg] of segments.entries()) {
      check();
      const air =
        typeof seg === 'object' && ['pause', 'pauseMs', 'inhaleMs', 'breath'].some(k => k in seg);
      yield s.score(
        json({ ...base, ...(air ? { seed: ((base.seed ?? 1) + i) >>> 0 } : {}), segments: [seg] }),
      );
    }
  }
  function stream({ voice = 'af_heart', speed = 1 } = {}) {
    check();
    const id = ++generation;
    let pending = '',
      done = false;
    const current = () => {
      check();
      if (id !== generation) throw Error('Superseded stream');
    };
    s.stream_start();
    return {
      push(text) {
        current();
        if (typeof text !== 'string' || done) throw Error('Expected an open text stream');
        const full = pending + text;
        pending = /[\uD800-\uDBFF]$/.test(full) ? full.slice(-1) : '';
        s.stream_push(full.slice(0, full.length - pending.length));
      },
      finish() {
        current();
        if (!done) {
          if (pending) s.stream_push(pending);
          s.stream_finish();
          done = true;
        }
      },
      next(bufferedMs = 0) {
        current();
        if (!Number.isFinite(bufferedMs) || bufferedMs < 0)
          throw Error('Invalid playback duration');
        return s.stream_next(voice, speed, Math.min(bufferedMs, 4294967295)) ?? null;
      },
      // Flush preceding text before inserting a fully directed cue.
      *cue(request) {
        current();
        if (done || pending) throw Error('Finish the current character first');
        if (request.voice && request.voice !== voice)
          throw Error('Select voice when opening the stream');
        const spec = { voice, speed, ...request };
        s.describe(json(spec));
        s.stream_finish();
        try {
          let a;
          while ((a = this.next()) !== null) yield a;
          yield* parts(spec);
        } finally {
          if (s && id === generation) s.stream_start();
        }
      },
    };
  }
  return {
    sampleRate: 24000,
    phones(text, voice = 'af_heart', ipa = false) {
      check();
      return s.phones(text, voice, ipa);
    },
    describe(request) {
      check();
      return JSON.parse(s.describe(json(request)));
    },
    speak(request) {
      check();
      return s.score(json(request));
    },
    render(request) {
      check();
      const pcm = s.score(json(request));
      return { pcm, segments: JSON.parse(s.timeline()), sampleRate: 24000 };
    },
    chunks: parts,
    stream,
    free() {
      s?.free();
      s = null;
    },
  };
}
