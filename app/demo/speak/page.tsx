import type { Metadata } from 'next';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import Demo from './demo';

const title = 'Koel On-Device Speak 01';
const description =
  'Turn text into speech in four languages. Choose how each word sounds, or let the voice follow the text.';
export const metadata: Metadata = { title, description, alternates: { canonical: '/demo/speak' } };
export default function SpeakPage() {
  return (
    <>
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-[30px] font-semibold tracking-tighter text-balance min-[360px]:text-4xl sm:text-[52px] sm:leading-tight">
          Koel <span className="whitespace-nowrap">On-Device</span>{' '}
          <span className="whitespace-nowrap">Speak 01</span>
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-base/6 text-balance text-neutral-600">
          {description}
        </p>
      </div>
      <Demo />
      <div className="mx-auto flex max-w-3xl flex-wrap items-start justify-between gap-4 px-1 text-sm/6">
        <details className="group min-w-0 flex-1 basis-60 text-neutral-600">
          <summary className="flex w-fit cursor-pointer list-none items-center gap-2 py-1.5 font-medium text-black [&::-webkit-details-marker]:hidden">
            How it works
            <ChevronDown className="size-4 group-open:rotate-180" />
          </summary>
          <div className="mt-2 space-y-3">
            <p>
              Your browser runs the voice engine in a WebAssembly worker. The first playback or
              pronunciation preview downloads 17.06 MB for the model, pronunciation data and
              runtime. Your text stays on this device.
            </p>
            <p>
              Listen plans the whole passage before playback when it fits in one request. For longer
              passages, it streams one phrase at a time. Direct lets you shape a single line or a
              sequence of shorter lines. All eight voices use words and punctuation to plan
              delivery. You can adjust surprise, warmth and effort independently, along with
              pronunciation, timing, pitch and loudness.
            </p>
            <p>
              The listening test uses forty prerecorded clips at matched loudness. The order changes
              independently for each question. Your choices stay in this tab.
            </p>
            <a className="inline-block underline underline-offset-4" href="/speak/notices.txt">
              License and credits
            </a>
          </div>
        </details>
        <a
          href="https://huggingface.co/KoelLabs/on-device-tts"
          className="inline-flex items-center gap-1 py-1.5 text-sky-600 hover:underline"
        >
          Model and source <ArrowUpRight aria-hidden className="size-4" />
        </a>
      </div>
    </>
  );
}
