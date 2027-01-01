'use client';
import { useState } from 'react';
import AudioPlayer from '@/app/blog/blog-components/audio-player';
import { Button } from '@/components/ui/base/button';
import { ArrowRight, ChevronDown, RotateCcw } from 'lucide-react';
import listening from './listening.json';
const { items } = listening;

const names = [
  'Koel On-Device Speak 01',
  'Cartesia Sonic 3.6',
  'Fish Audio S3 Pro',
  'Paradee 8M v1.3',
];
function shuffled() {
  return items.map(() => {
    const a = [0, 1, 2, 3];
    for (let i = 3; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  });
}
const empty = () => items.map(() => [0, 0, 0, 0]);
export default function Blind() {
  const [order, setOrder] = useState(shuffled);
  const [ranks, setRanks] = useState(empty);
  const [i, step] = useState(0);
  if (i === items.length) {
    const rows = names
      .map((name, m) => {
        let total = 0,
          wins = 0;
        ranks.forEach((r, q) => {
          const grade = r[order[q].indexOf(m)];
          const better = r.filter(x => x < grade).length,
            tied = r.filter(x => x === grade).length;
          total += 1 + better + (tied - 1) / 2;
          if (!better) wins++;
        });
        return { name, wins, avg: total / items.length };
      })
      .sort((a, b) => a.avg - b.avg);
    return (
      <div className="p-5 sm:p-8">
        <h2 className="text-2xl font-semibold tracking-tight">Your listening results</h2>
        <p className="mt-2 text-sm text-neutral-600">
          Lower average rank is better. Tied clips share the positions they occupy. First-place
          counts include ties.
        </p>
        <div className="my-6 space-y-5">
          {rows.map((r, j) => (
            <div key={r.name}>
              <div className="flex flex-wrap items-baseline justify-between gap-1 text-sm">
                <b className="font-semibold">{r.name}</b>
                <span className="tabular-nums">
                  {r.avg.toFixed(2)} average · {r.wins} first
                </span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-neutral-100">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: (5 - r.avg) * 25 + '%',
                    background: r.avg === rows[0].avg ? '#3779B5' : '#154063',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
        <details className="mb-5 text-sm">
          <summary className="cursor-pointer font-medium">Review your choices</summary>
          {items.map((x, k) => (
            <div key={k} className="mt-4 space-y-2 border-t pt-4">
              <p>{x.text}</p>
              {order[k].map((m, j) => (
                <div key={m} className="grid items-center gap-1 sm:grid-cols-2">
                  <span>
                    {ranks[k][j]} · {names[m]}
                  </span>
                  <AudioPlayer label={names[m]} src={'/speak/listen/' + x.clips[m] + '.mp3'} />
                </div>
              ))}
            </div>
          ))}
        </details>
        <Button
          variant="outline"
          onClick={() => {
            setOrder(shuffled());
            setRanks(empty());
            step(0);
          }}
        >
          <RotateCcw className="size-4" />
          Try again
        </Button>
      </div>
    );
  }
  return (
    <div className="p-4 sm:p-7">
      <div className="flex items-center gap-4">
        <span className="shrink-0 text-sm font-medium tabular-nums">
          {i + 1} of {items.length}
        </span>
        <div className="flex flex-1 gap-1">
          {items.map((_, j) => (
            <span
              key={j}
              className={'h-1 flex-1 rounded-full ' + (j <= i ? 'bg-[#3779B5]' : 'bg-neutral-200')}
            />
          ))}
        </div>
      </div>
      <h2 className="my-5 text-xl font-medium tracking-[-0.02em]">“{items[i].text}”</h2>
      <p className="mb-4 text-sm text-neutral-600">
        Rank the four voices by naturalness. Choose 1 for the best. Give clips the same rank to tie.
        Names appear after all ten rounds.
      </p>
      <div className="space-y-2">
        {order[i].map((m, j) => {
          const letter = 'ABCD'[j];
          return (
            <div
              key={i + '-' + m}
              className="flex items-center gap-2 rounded-2xl border border-neutral-200 p-2 sm:gap-4 sm:px-4"
            >
              <span className="text-sm font-medium">{letter}</span>
              <div className="min-w-0 flex-1">
                <AudioPlayer
                  src={'/speak/listen/' + items[i].clips[m] + '.mp3'}
                  label={'clip ' + letter}
                />
              </div>
              <span className="relative inline-flex max-w-full items-center">
                <select
                  className="h-10 cursor-pointer appearance-none rounded-xl border border-neutral-200 bg-white pr-8 pl-2.5 text-base outline-offset-2 sm:pr-9 sm:pl-3 sm:text-sm"
                  aria-label={'Rank ' + letter}
                  value={ranks[i][j]}
                  onChange={e =>
                    setRanks(
                      ranks.map((a, k) =>
                        i !== k ? a : a.map((v, l) => (j === l ? +e.target.value : v)),
                      ),
                    )
                  }
                >
                  <option value={0}>Rank</option>
                  {[1, 2, 3, 4].map(n => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
                <ChevronDown aria-hidden className="pointer-events-none absolute right-3 size-4" />
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-6 flex justify-between">
        <Button variant="outline" disabled={!i} onClick={() => step(i - 1)}>
          Back
        </Button>
        <Button disabled={ranks[i].includes(0)} onClick={() => step(i + 1)}>
          {i === 9 ? 'Reveal results' : 'Next'}
          <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
