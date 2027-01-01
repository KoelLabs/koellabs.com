import { loadSpeech } from './voice.js';
let loading,
  active = 0;
self.onmessage = async ({ data }) => {
  const { id, action, request } = data;
  if (action === 'stop') {
    active = 0;
    return;
  }
  active = id;
  const send = (reply, transfer = []) => {
    if (active === id) postMessage({ id, ...reply }, transfer);
  };
  try {
    if (!loading)
      loading = loadSpeech({ compressed: !!data.compressed }).catch(e => {
        loading = null;
        throw e;
      });
    const s = await loading;
    if (active !== id) return;
    if (action === 'inspect') {
      send({ plan: s.describe(request) });
      return;
    }
    const start = performance.now();
    let first = 0,
      samples = 0;
    const emit = async pcm => {
      if (!pcm.length) return;
      if (!first) first = performance.now() - start;
      samples += pcm.length;
      send({ pcm }, [pcm.buffer]);
      await new Promise(resolve => setTimeout(resolve, 0));
    };
    // Plan a complete passage when it fits. Count the model's pronunciation
    // symbols, since letters and sounds have different lengths across languages.
    const longText =
      action === 'text' &&
      (request.text.length > 4096 ||
        Array.from(s.phones(request.text, request.voice)).length > 510);
    if (longText) {
      const stream = s.stream(request);
      stream.push(request.text);
      stream.finish();
      while (active === id) {
        const pcm = stream.next(Math.max(0, samples / 24 - (performance.now() - start)));
        if (!pcm) break;
        await emit(pcm);
      }
    } else {
      for (const pcm of s.chunks(request)) {
        await emit(pcm);
        if (active !== id) return;
      }
    }
    if (!samples) throw Error('Enter a line of speech.');
    send({
      done: true,
      samples,
      first: longText ? first : null,
      elapsed: performance.now() - start,
    });
  } catch (e) {
    send({ error: e.message ?? String(e) });
  }
};
