import { readStamp } from './engine.js';

let speak;
self.onmessage = async ({ data }) => {
  try {
    if (data.bytes) {
      speak = await readStamp(data.bytes);
      self.postMessage({ ready: true });
    } else {
      const audio = speak(data);
      self.postMessage({ id: data.id, audio }, [audio.buffer]);
    }
  } catch {
    self.postMessage({ id: data.id, error: true });
  }
};
