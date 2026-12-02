type Reading = readonly [ipa: string, example: string];
type Pattern = readonly [spelling: string, ...readings: Reading[]];

// Original examples in broad North American IPA. The UFLI scope and sequence
// is a coverage checklist; each edge is shared by both views of the explorer.
const patterns: Pattern[] = [
  ['a', ['æ', 'cat'], ['eɪ', 'acorn'], ['ɑ', 'father'], ['ə', 'about']],
  ['b', ['b', 'bat']],
  ['c', ['k', 'cat'], ['s', 'city']],
  ['d', ['d', 'dog'], ['ɾ', 'rider']],
  ['e', ['ɛ', 'bed'], ['i', 'he'], ['ə', 'problem'], ['∅', 'give']],
  ['f', ['f', 'fan'], ['v', 'of']],
  ['g', ['ɡ', 'go'], ['dʒ', 'gem'], ['ʒ', 'genre']],
  ['h', ['h', 'hat'], ['∅', 'hour']],
  ['i', ['ɪ', 'sit'], ['aɪ', 'find'], ['i', 'machine'], ['ə', 'pencil']],
  ['j', ['dʒ', 'jam']],
  ['k', ['k', 'kit']],
  ['l', ['l', 'lip'], ['∅', 'walk']],
  ['m', ['m', 'map']],
  ['n', ['n', 'net'], ['ŋ', 'bank']],
  [
    'o',
    ['ɑ', 'hot'],
    ['oʊ', 'go'],
    ['ʌ', 'son'],
    ['u', 'do'],
    ['ʊ', 'woman'],
    ['ə', 'lemon'],
    ['ɔ', 'dog'],
  ],
  ['p', ['p', 'pen']],
  ['q', ['k', 'Iraq']],
  ['r', ['ɹ', 'red']],
  ['s', ['s', 'sun'], ['z', 'dogs'], ['ʃ', 'sugar'], ['ʒ', 'usual']],
  ['t', ['t', 'top'], ['ɾ', 'water'], ['∅', 'listen']],
  [
    'u',
    ['ʌ', 'cup'],
    ['ʊ', 'put'],
    ['u', 'truth'],
    ['ju', 'music'],
    ['ə', 'support'],
    ['ɪ', 'busy'],
  ],
  ['v', ['v', 'van']],
  ['w', ['w', 'wet']],
  ['x', ['ks', 'box'], ['ɡz', 'exam'], ['z', 'xylophone']],
  ['y', ['j', 'yes'], ['i', 'happy'], ['aɪ', 'my'], ['ɪ', 'gym']],
  ['z', ['z', 'zip'], ['ʒ', 'azure']],

  ['bb', ['b', 'rabbit']],
  ['cc', ['k', 'account'], ['ks', 'accent']],
  ['dd', ['d', 'add'], ['ɾ', 'ladder']],
  ['ff', ['f', 'off']],
  ['gg', ['ɡ', 'egg'], ['dʒ', 'exaggerate']],
  ['ll', ['l', 'bell']],
  ['mm', ['m', 'summer']],
  ['nn', ['n', 'dinner']],
  ['pp', ['p', 'apple']],
  ['rr', ['ɹ', 'carry']],
  ['ss', ['s', 'miss']],
  ['tt', ['t', 'attic'], ['ɾ', 'butter']],
  ['zz', ['z', 'buzz']],

  ['ce', ['s', 'face']],
  ['ch', ['tʃ', 'chair'], ['ʃ', 'chef'], ['k', 'school']],
  ['ck', ['k', 'back']],
  ['dg', ['dʒ', 'budget']],
  ['dge', ['dʒ', 'bridge']],
  ['ge', ['dʒ', 'cage'], ['ʒ', 'beige']],
  ['gh', ['ɡ', 'ghost'], ['f', 'laugh'], ['∅', 'high']],
  ['gn', ['n', 'gnome']],
  ['kn', ['n', 'knee']],
  ['mb', ['m', 'thumb']],
  ['ng', ['ŋ', 'ring'], ['ŋɡ', 'finger']],
  ['nk', ['ŋk', 'pink']],
  ['ph', ['f', 'phone']],
  ['ps', ['s', 'psychology']],
  ['qu', ['kw', 'queen'], ['k', 'antique']],
  ['rh', ['ɹ', 'rhyme']],
  ['sc', ['s', 'science'], ['sk', 'scale']],
  ['sh', ['ʃ', 'ship']],
  ['tch', ['tʃ', 'match']],
  ['th', ['θ', 'thin'], ['ð', 'this'], ['t', 'thyme']],
  ['wh', ['w', 'when'], ['h', 'who'], ['ʍ', 'which']],
  ['wr', ['ɹ', 'wrap']],

  ['ai', ['eɪ', 'rain'], ['ɛ', 'said']],
  ['ay', ['eɪ', 'day']],
  ['aigh', ['eɪ', 'straight']],
  ['au', ['ɔ', 'haul']],
  ['aw', ['ɔ', 'saw']],
  ['augh', ['ɔ', 'caught'], ['æf', 'laugh']],
  ['ea', ['i', 'leaf'], ['ɛ', 'head'], ['eɪ', 'break']],
  ['ee', ['i', 'feet']],
  ['ei', ['eɪ', 'vein'], ['i', 'ceiling']],
  ['eigh', ['eɪ', 'eight'], ['aɪ', 'height']],
  ['ey', ['i', 'key'], ['eɪ', 'hey']],
  ['eu', ['ju', 'feud'], ['u', 'neutron']],
  ['ew', ['u', 'chew'], ['ju', 'few']],
  ['ie', ['aɪ', 'pie'], ['i', 'field'], ['ɛ', 'friend']],
  ['igh', ['aɪ', 'night']],
  ['oa', ['oʊ', 'boat'], ['ɔ', 'broad']],
  ['oe', ['oʊ', 'toe'], ['u', 'shoe']],
  ['oi', ['ɔɪ', 'coin']],
  ['oy', ['ɔɪ', 'boy']],
  ['oo', ['u', 'moon'], ['ʊ', 'book'], ['ʌ', 'blood']],
  ['ou', ['aʊ', 'out'], ['u', 'soup'], ['ʌ', 'young'], ['ʊ', 'could'], ['oʊ', 'soul']],
  ['ow', ['aʊ', 'cow'], ['oʊ', 'snow']],
  [
    'ough',
    ['oʊ', 'though'],
    ['u', 'through'],
    ['ʌf', 'rough'],
    ['ɔf', 'cough'],
    ['aʊ', 'bough'],
    ['ɔ', 'thought'],
  ],
  ['ue', ['u', 'blue'], ['ju', 'cue']],
  ['ui', ['u', 'fruit'], ['ɪ', 'build']],
  ['a…e', ['eɪ', 'cape'], ['æ', 'have']],
  ['e…e', ['i', 'these']],
  ['i…e', ['aɪ', 'time'], ['ɪ', 'live']],
  ['o…e', ['oʊ', 'home'], ['ʌ', 'come'], ['u', 'move']],
  ['u…e', ['ju', 'cute'], ['u', 'flute']],

  ['ar', ['ɑɹ', 'car'], ['ɔɹ', 'war'], ['ɚ', 'dollar']],
  ['are', ['ɛɹ', 'care']],
  ['air', ['ɛɹ', 'fair']],
  ['ear', ['ɪɹ', 'hear'], ['ɛɹ', 'bear'], ['ɝ', 'learn']],
  ['eer', ['ɪɹ', 'deer']],
  ['ere', ['ɪɹ', 'here'], ['ɛɹ', 'there']],
  ['er', ['ɝ', 'her'], ['ɚ', 'teacher']],
  ['ir', ['ɝ', 'bird']],
  ['or', ['ɔɹ', 'fork'], ['ɝ', 'word'], ['ɚ', 'sailor']],
  ['ore', ['ɔɹ', 'store']],
  ['our', ['ɔɹ', 'four'], ['aʊɹ', 'sour'], ['ɝ', 'journey']],
  ['ur', ['ɝ', 'turn']],
  ['ure', ['ʊɹ', 'lure'], ['ɚ', 'picture']],

  ['-all', ['ɔl', 'ball']],
  ['-oll', ['oʊl', 'roll']],
  ['-ull', ['ʊl', 'bull']],
  ['-le', ['əl', 'table']],
  ['-s', ['s', 'cats'], ['z', 'dogs']],
  ['-es', ['ɪz', 'buses'], ['z', 'goes']],
  ['-ed', ['t', 'jumped'], ['d', 'called'], ['ɪd', 'waited']],
  ['-ing', ['ɪŋ', 'singing']],
  ['-est', ['əst', 'fastest']],
  ['-ly', ['li', 'slowly']],
  ['-tion', ['ʃən', 'nation'], ['tʃən', 'question']],
  ['-sion', ['ʒən', 'vision'], ['ʃən', 'mansion']],
  ['-cian', ['ʃən', 'musician']],
  ['-ture', ['tʃɚ', 'picture']],
  ['-sure', ['ʒɚ', 'measure'], ['ʃɚ', 'pressure']],

  ['ci', ['ʃ', 'special']],
  ['si', ['ʒ', 'vision']],
  ['ti', ['ʃ', 'partial']],
];

export type Direction = 'sound' | 'spelling';

export type Correspondence = {
  sound: string;
  spelling: string;
  example: string;
};

const correspondences: Correspondence[] = patterns.flatMap(([spelling, ...readings]) =>
  readings.map(([sound, example]) => ({ sound, spelling, example })),
);

export const soundGroups = [
  {
    label: 'Consonants',
    keys: [
      'p',
      'b',
      't',
      'd',
      'k',
      'ɡ',
      'm',
      'n',
      'ŋ',
      'f',
      'v',
      'θ',
      'ð',
      's',
      'z',
      'ʃ',
      'ʒ',
      'h',
      'tʃ',
      'dʒ',
      'l',
      'ɹ',
      'j',
      'w',
      'ʍ',
      'ɾ',
    ],
  },
  {
    label: 'Vowels',
    keys: [
      'i',
      'ɪ',
      'ɛ',
      'æ',
      'ɑ',
      'ɔ',
      'ʊ',
      'u',
      'ʌ',
      'ə',
      'ɝ',
      'ɚ',
      'eɪ',
      'aɪ',
      'ɔɪ',
      'oʊ',
      'aʊ',
    ],
  },
] as const;

export const soundExamples: Record<string, string> = {
  p: 'pen',
  b: 'bat',
  t: 'top',
  d: 'dog',
  k: 'kit',
  ɡ: 'go',
  m: 'map',
  n: 'net',
  ŋ: 'ring',
  f: 'fan',
  v: 'van',
  θ: 'thin',
  ð: 'this',
  s: 'sun',
  z: 'zip',
  ʃ: 'ship',
  ʒ: 'usual',
  h: 'hat',
  tʃ: 'chair',
  dʒ: 'jam',
  l: 'lip',
  ɹ: 'red',
  j: 'yes',
  w: 'wet',
  ʍ: 'which (some speakers)',
  ɾ: 'water (some speakers)',
  i: 'feet',
  ɪ: 'sit',
  ɛ: 'bed',
  æ: 'cat',
  ɑ: 'father',
  ɔ: 'saw (some speakers)',
  ʊ: 'book',
  u: 'moon',
  ʌ: 'cup',
  ə: 'about',
  ɝ: 'bird',
  ɚ: 'teacher',
  eɪ: 'day',
  aɪ: 'my',
  ɔɪ: 'boy',
  oʊ: 'go',
  aʊ: 'cow',
};

const soundOrder: string[] = soundGroups.flatMap(group => [...group.keys]);

function normalizeSound(value: string) {
  return value
    .replaceAll('g', 'ɡ')
    .replaceAll('ɜ˞', 'ɝ')
    .replaceAll('ə˞', 'ɚ')
    .replaceAll('ː', '')
    .replaceAll(' ', '');
}

function normalizeSpelling(value: string) {
  return value.replace(/^[-–]/, '').replace(/\.{2,3}|_|–|-/g, '…');
}

export function searchPatterns(direction: Direction, input: string) {
  const query = input.trim().toLowerCase();
  const markedIpa =
    (query.startsWith('/') && query.endsWith('/')) ||
    (query.startsWith('[') && query.endsWith(']'));
  const rawSound = markedIpa ? query.slice(1, -1) : query;
  const ipa = normalizeSound(rawSound);
  const spelling = normalizeSpelling(query);
  const exactSound = (entry: Correspondence) =>
    entry.sound === ipa || (entry.sound === '∅' && query === 'silent');
  const exactSpelling = (entry: Correspondence) =>
    normalizeSpelling(entry.spelling) === spelling &&
    (!query.startsWith('-') || entry.spelling.startsWith('-'));
  const exactExample = (entry: Correspondence) => entry.example.toLowerCase() === query;

  let results = correspondences;
  if (query) {
    const exactPrimary = correspondences.filter(direction === 'sound' ? exactSound : exactSpelling);
    const exact = exactPrimary.length
      ? exactPrimary
      : correspondences.filter(
          entry => exactSound(entry) || exactSpelling(entry) || exactExample(entry),
        );
    results =
      exact.length || markedIpa
        ? exact
        : correspondences.filter(
            entry =>
              entry.example.toLowerCase().includes(query) ||
              normalizeSpelling(entry.spelling).includes(spelling),
          );
  }

  const rows = new Map<string, Correspondence[]>();
  for (const entry of results) {
    const key = entry[direction];
    const row = rows.get(key);
    if (row) row.push(entry);
    else rows.set(key, [entry]);
  }

  function soundRank(key: string) {
    const index = soundOrder.indexOf(key);
    return index < 0 ? soundOrder.length : index;
  }

  return [...rows].sort(([a], [b]) =>
    direction === 'sound'
      ? soundRank(a) - soundRank(b) || a.localeCompare(b, 'en')
      : normalizeSpelling(a).localeCompare(normalizeSpelling(b), 'en'),
  );
}
