'use client';

import { useId, useState } from 'react';
import { inter } from '@/app/fonts';
import { Button } from '@/components/ui/base/button';
import { Card } from '@/components/ui/base/card';
import { searchPatterns, soundExamples, soundGroups, type Direction } from './spelling-patterns';

const previewRows = 8;
const fieldClass =
  'h-10 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm text-neutral-950 focus-visible:outline-2 focus-visible:outline-[#3779b5]';

function showSound(sound: string) {
  if (sound === '∅') return 'Silent';
  return sound === 'ɾ' ? '[ɾ]' : `/${sound}/`;
}

export default function SpellingExplorer() {
  const id = useId();
  const [direction, setDirection] = useState<Direction>('sound');
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);
  const bySound = direction === 'sound';
  const results = searchPatterns(direction, query);
  const rows = expanded ? results : results.slice(0, previewRows);
  const shortened = rows.length < results.length;
  const resultLabel = bySound ? 'sound pattern' : 'spelling';
  const picked = query.slice(1, -1);
  const soundSelectValue =
    Object.hasOwn(soundExamples, picked) && query === showSound(picked) ? picked : '';

  function updateQuery(value: string) {
    setQuery(value);
    setExpanded(false);
  }

  return (
    <Card
      className={`spectrogram-lab rounded-none border-0 bg-transparent p-0 shadow-none max-sm:-mx-2 ${inter.className}`}
    >
      <div className="spectrogram-panel">
        <div data-spectrogram-stage className="spectrogram-stage">
          <div
            className={`grid gap-3 ${bySound ? 'sm:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]' : 'sm:grid-cols-[auto_minmax(0,1fr)]'}`}
          >
            <div>
              <span id={`${id}-mode`} className="mb-1 block text-xs font-medium">
                Look up
              </span>
              <div
                role="group"
                aria-labelledby={`${id}-mode`}
                className="flex h-10 w-fit gap-1 rounded-xl border border-neutral-200 bg-neutral-50 p-1"
              >
                {(
                  [
                    ['sound', 'By sound'],
                    ['spelling', 'By spelling'],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={value === direction}
                    className={`cursor-pointer rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors ${
                      value === direction
                        ? 'bg-black text-white'
                        : 'text-neutral-700 hover:bg-neutral-200/60'
                    }`}
                    onClick={() => {
                      setDirection(value);
                      setExpanded(false);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="min-w-0">
              <label htmlFor={`${id}-search`} className="mb-1 block text-xs font-medium">
                Search
              </label>
              <input
                id={`${id}-search`}
                type="search"
                className={fieldClass}
                placeholder={bySound ? 'Try /ʃ/, sh, or ship' : 'Try ch, /k/, or school'}
                value={query}
                onChange={event => updateQuery(event.target.value)}
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            {bySound && (
              <div className="min-w-0">
                <label htmlFor={`${id}-sound`} className="mb-1 block text-xs font-medium">
                  Choose a sound
                </label>
                <select
                  id={`${id}-sound`}
                  className={fieldClass}
                  value={soundSelectValue}
                  onChange={event =>
                    updateQuery(event.target.value ? showSound(event.target.value) : '')
                  }
                >
                  <option value="">Any sound</option>
                  {soundGroups.map(group => (
                    <optgroup key={group.label} label={group.label}>
                      {group.keys.map(sound => (
                        <option key={sound} value={sound}>
                          {showSound(sound)} as in {soundExamples[sound]}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            )}
          </div>

          <p role="status" className={shortened || !results.length ? 'mt-3 text-xs' : 'sr-only'}>
            {results.length === 0
              ? 'No matches.'
              : shortened
                ? `Showing ${rows.length} of ${results.length} ${resultLabel}s.`
                : `${results.length} ${resultLabel}${results.length === 1 ? '' : 's'}.`}
          </p>

          {rows.length > 0 && (
            <>
              <table
                id={`${id}-table`}
                className="mt-3 w-full table-fixed border-collapse text-left text-sm"
              >
                <caption className="sr-only">
                  {bySound ? 'IPA sounds and their spellings' : 'Spellings and their IPA sounds'}
                </caption>
                <thead className="border-b border-neutral-200 text-xs text-neutral-500">
                  <tr>
                    <th scope="col" className="w-[23%] py-2 pr-2 font-semibold sm:w-24 sm:pr-3">
                      {bySound ? 'IPA' : 'Spelling'}
                    </th>
                    <th scope="col" className="px-2 py-2 font-semibold sm:px-3">
                      {bySound ? 'Spellings and examples' : 'Pronunciations and examples'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([key, entries]) => (
                    <tr key={key} className="border-b border-neutral-200 align-top">
                      <th
                        scope="row"
                        className="break-words py-2.5 pr-2 font-semibold text-black sm:pr-3"
                      >
                        {bySound ? showSound(key) : key}
                      </th>
                      <td className="px-2 py-2.5 sm:px-3">
                        <ul className="flex flex-wrap gap-x-4 gap-y-1">
                          {entries.map(({ sound, spelling, example }) => (
                            <li
                              key={`${sound}-${spelling}-${example}`}
                              className="whitespace-nowrap"
                            >
                              <b className="font-semibold">
                                {bySound ? spelling : showSound(sound)}
                              </b>{' '}
                              <span className="text-neutral-600">({example})</span>
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {results.length > previewRows && (
                <Button
                  type="button"
                  variant="outline"
                  className="mt-3"
                  onClick={() => setExpanded(value => !value)}
                  aria-expanded={expanded}
                  aria-controls={`${id}-table`}
                >
                  {expanded ? 'Show fewer' : `Show all ${results.length}`}
                </Button>
              )}
            </>
          )}

          <p className="lab-note">
            Examples use common North American pronunciations. In <b>a…e</b>, the dots stand for the
            consonant between <b>a</b> and <b>e</b>, as in <em>cape</em>.
          </p>
        </div>
      </div>
    </Card>
  );
}
