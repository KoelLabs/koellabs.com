import type { Metadata } from 'next';
import { ChevronDown, Download } from 'lucide-react';
import { Button } from '@/components/ui/base/button';
import TalkingStamp from './talking-stamp';

const title = 'This stamp can talk';
const description =
  'We hid a Japanese and English speech model in a postage stamp. Hear it read the same word two ways or type a sentence of your own.';
const url = '/demo/koel-post';
const image = '/demos/koel-post/og.jpg';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: {
    title,
    description,
    url,
    siteName: 'Koel Labs',
    type: 'website',
    images: [
      { url: image, width: 1200, height: 630, alt: 'A Koel Post stamp containing mame-tts' },
    ],
  },
  twitter: { card: 'summary_large_image', title, description, images: [image] },
};

export default function KoelPost() {
  return (
    <>
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-[30px] min-[360px]:text-4xl font-semibold tracking-tighter text-balance sm:text-6xl">
          {title}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-base/6 text-balance text-neutral-600 sm:text-lg/7">
          We hid the model files for{' '}
          <a
            href="https://github.com/shunmoridev/mame-tts"
            className="whitespace-nowrap text-sky-600 hover:underline"
          >
            mame-tts
          </a>{' '}
          in this stamp, one byte per pixel. Your browser turns those pixels into speech.
        </p>
      </div>
      <TalkingStamp />
      <div className="flex flex-wrap items-start justify-between gap-4 px-1">
        <details className="group min-w-0 flex-1 basis-60 text-sm/6">
          <summary className="flex w-fit cursor-pointer list-none items-center gap-2 py-1.5 font-medium [&::-webkit-details-marker]:hidden">
            How the stamp works
            <ChevronDown aria-hidden className="size-4 group-open:rotate-180" />
          </summary>
          <div className="mt-2 max-w-xl space-y-3 text-neutral-600">
            <p>
              The original PNG has 750 × 750 pixels. Each pixel stores three bits in red, three in
              green and two in blue. That gives us 562,500 bytes. The first 544 describe the files.
              The remaining 561,956 hold the speech model and its English and Japanese text readers.
            </p>
            <p>
              Your browser checks the bytes and runs the model with JavaScript. Your text stays on
              your device. The pronunciation buttons supply different sounds or stress patterns for
              the same spelling. Try Berlin to move the stress without changing the sounds.
            </p>
            <p>
              <a
                className="text-sky-600 hover:underline"
                href="https://github.com/shunmoridev/mame-tts/tree/f44c29d238e4d8ee122990a276c34e3d9fbbbfb8"
              >
                mame-tts by @shunmoridev
              </a>
              {' · '}
              <a className="text-sky-600 hover:underline" href="/demos/koel-post/licenses.txt">
                Licenses and credits
              </a>
            </p>
          </div>
        </details>
        <Button asChild variant="outline" className="transition-transform active:scale-[97%]">
          <a href="/demos/koel-post/stamp.png" download="Koel-Post.png">
            <Download className="mr-2 size-4" aria-hidden /> Save original PNG
          </a>
        </Button>
      </div>
      <p className="mt-8 text-center text-sm/6 text-neutral-600">
        Compare word stress across models on our{' '}
        <a
          className="text-sky-600 hover:underline"
          href="https://huggingface.co/spaces/KoelLabs/TTS-pronunciation-control-EN"
        >
          English TTS pronunciation leaderboard
        </a>
        .
      </p>
    </>
  );
}
