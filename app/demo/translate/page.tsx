import type { Metadata } from 'next';
import { ChevronDown, ArrowUpRight } from 'lucide-react';
import Translator from './translator';

const title = 'Koel On-Device Translate 01';
const description =
  'Translate a sentence as you type. The model runs in your browser and your text stays on your device.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/demo/translate' },
};

export default function TranslatePage() {
  return (
    <>
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-[30px] font-semibold tracking-tighter text-balance min-[360px]:text-4xl sm:text-[52px] sm:leading-tight">
          {title}
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-base/6 text-balance text-neutral-600">
          {description}
        </p>
      </div>
      <Translator />
      <div className="flex flex-wrap items-start justify-between gap-4 px-1 text-sm/6">
        <details className="group min-w-0 flex-1 basis-60">
          <summary className="flex w-fit cursor-pointer list-none items-center gap-2 py-1.5 font-medium [&::-webkit-details-marker]:hidden">
            How it works
            <ChevronDown aria-hidden className="size-4 group-open:rotate-180" />
          </summary>
          <div className="mt-2 max-w-xl space-y-3 text-neutral-600">
            <p>
              The demo downloads only the selected language pair. The size shown includes the model
              and its translation engine. English to French takes 18.7 MB.
            </p>
            <p>
              As you type, the model translates the words so far. When you pause, it reads the whole
              sentence again. Translations between two languages other than English pass through
              English.
            </p>
            <p>
              Check names, numbers and units against the original before acting on a translation.
            </p>
          </div>
        </details>
        <a
          href="https://huggingface.co/KoelLabs/on-device-translate"
          className="inline-flex items-center gap-1 py-1.5 text-sky-600 hover:underline"
        >
          Model and source <ArrowUpRight aria-hidden className="size-4" />
        </a>
      </div>
    </>
  );
}
