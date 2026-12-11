import { Fragment, useEffect, useRef, useState } from 'react';

export type PhonemeRegion = {
  ipa: string;
  letters: readonly number[];
  start: number;
  end: number;
};

export function confirmedPhonemes(
  regions: readonly PhonemeRegion[],
  word: string,
  guesses: readonly string[],
) {
  return regions.filter(region =>
    region.letters.every(index => guesses.some(guess => guess[index] === word[index])),
  );
}

function phonemeSpelling(word: string, positions: readonly number[], separator: string) {
  return positions
    .map(
      (index, i) =>
        (i > 0 && index > positions[i - 1] + 1 ? separator : '') + word[index].toUpperCase(),
    )
    .join('');
}

export function describePhoneme(region: PhonemeRegion, word: string) {
  return `/${region.ipa}/ spelled ${phonemeSpelling(word, region.letters, ' and ')}`;
}

const badgeWidth = 68;
const badgeHeight = 20;
const badgeGap = 4;

export default function PhonemeRegions({
  regions,
  word,
  duration,
}: {
  regions: readonly PhonemeRegion[];
  word: string;
  duration: number;
}) {
  const overlay = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = overlay.current;
    if (!element) return;
    const measure = () => setWidth(element.clientWidth);
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);

  const laneEnds: number[] = [];
  return (
    <>
      <div ref={overlay} aria-hidden="true" className="pointer-events-none absolute inset-0">
        {regions.map(region => {
          const start = region.start / duration;
          const end = region.end / duration;
          const center = ((start + end) / 2) * width;
          const badgeLeft = Math.max(0, Math.min(center - badgeWidth / 2, width - badgeWidth));
          // Adjacent sounds can be shorter than their labels, especially on phones.
          const availableLane = laneEnds.findIndex(right => right + badgeGap <= badgeLeft);
          const lane = availableLane === -1 ? laneEnds.length : availableLane;
          laneEnds[lane] = badgeLeft + badgeWidth;

          return (
            <Fragment key={region.start}>
              <span
                className="absolute inset-y-0 border-x border-dashed border-[#154063]/50 bg-white/20"
                style={{ left: `${start * 100}%`, width: `${(end - start) * 100}%` }}
                data-phoneme-region={region.ipa}
              />
              {width > 0 && (
                <span
                  className="absolute z-10 grid place-items-center whitespace-nowrap rounded-lg border border-neutral-200 bg-white text-[11px] font-medium leading-none text-black shadow-xs"
                  style={{
                    left: badgeLeft,
                    top: badgeGap + lane * (badgeHeight + badgeGap),
                    width: badgeWidth,
                    height: badgeHeight,
                  }}
                  data-phoneme-label={region.ipa}
                >
                  <span>
                    /{region.ipa}/{' '}
                    <span className="text-neutral-500">
                      {phonemeSpelling(word, region.letters, '…').toLowerCase()}
                    </span>
                  </span>
                </span>
              )}
            </Fragment>
          );
        })}
      </div>
      <ul aria-label="Labeled sounds on the spectrogram" className="sr-only">
        {regions.map(region => (
          <li key={region.start}>
            {describePhoneme(region, word)}, {region.start.toFixed(2)} to {region.end.toFixed(2)}{' '}
            seconds.
          </li>
        ))}
      </ul>
    </>
  );
}
