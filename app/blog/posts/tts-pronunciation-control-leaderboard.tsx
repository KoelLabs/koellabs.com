import type { Metadata } from '../posts';
import Link from 'next/link';
import { sourceSerif } from '@/app/fonts';
import { Button } from '@/components/ui/base/button';
import BlogBody from '../blog-components/body';
import BlogDecorations from '../blog-components/decorations';
import BlogHeading from '../blog-components/heading';
import BlogHeroImage from '../blog-components/hero-image';
import BlogSubheading from '../blog-components/subheading';

const leaderboard = 'https://huggingface.co/spaces/KoelLabs/TTS-pronunciation-control-EN';
const source = `${leaderboard}/tree/main/benchmark`;
const methods = `${leaderboard}/blob/main/README.md#how-we-test-pronunciation-control`;
const phonbench = 'https://huggingface.co/datasets/rimelabs/PhonBench';
const linkClass =
  'text-sky-700 underline decoration-sky-600/30 underline-offset-2 hover:decoration-sky-700';

export const metadata: Metadata = {
  title: 'Can an AI Voice Say It the Way You Ask?',
  slug: 'tts-pronunciation-control-leaderboard',
  date: '2026-12-13T12:00:00+01:00',
  published: true,
  image: '/blog/tts-pronunciation-control/cover.webp',
  imagePosition: 'center',
  socialImage: '/blog/tts-pronunciation-control/og.jpg',
  summary:
    'Our open-source leaderboard tests how well 12 English TTS systems follow explicit instructions for speech sounds and word stress. Listen to examples and see where compact models lead.',
  category: 'Technical Report',
  tags: [
    { text: 'Pronunciation control', url: leaderboard },
    { text: 'Evaluation code', url: source },
  ],
};

const tracks = [
  [
    'Learner phrases',
    '348',
    'Match a learner’s pronunciation in part or all of an everyday phrase.',
  ],
  ['Brand and product names', '182', 'Match a human reading of a name in a sentence.'],
  ['Word stress', '49', 'Produce both stress patterns for the same word in the same sentence.'],
  ['Same-text overrides', '507', 'Produce two requested sound sequences for the same spelling.'],
  [
    'PhonBench isolated words',
    '247',
    'Match a human recording of an English word or name in isolation.',
  ],
];

const selectedResults = [
  ['Kokoro 82M v1.0', '88.6%', '5.7%', '8.4%', '3.9%', '65.0%', '87.0%'],
  ['Paradee 8M v1.3', '84.1%', '4.7%', '4.2%', '4.0%', '63.2%', '86.6%'],
  ['Fish Audio S3 Pro', '68.2%', '5.9%', '4.2%', '4.6%', '58.1%', '89.2%'],
  ['Inworld TTS-2 Flash', '65.9%', '5.2%', '6.2%', '4.5%', '54.0%', '86.9%'],
  ['Piper', '61.4%', '6.4%', '12.5%', '6.5%', '65.4%', '85.2%'],
  ['Cartesia Sonic 3.6', '43.2%', '5.3%', '5.9%', '5.0%', '53.3%', '84.0%'],
  ['Qwen-Audio-3.1-TTS-Plus', '36.4%', '8.9%', '10.9%', '7.9%', '63.4%', '82.4%'],
  ['Gemini 3.8 Flash TTS', '18.2%', '11.1%', '8.1%', '9.9%', '55.1%', '84.9%'],
];

const stressOutcomes = [
  { system: 'Cartesia Sonic 3.6', switched: 18, retained: 59, tied: 8 },
  { system: 'Kokoro 82M v1.0', switched: 39, retained: 41, tied: 12 },
  { system: 'Paradee 8M v1.3', switched: 34, retained: 40, tied: 18 },
  { system: 'Piper', switched: 39, retained: 37, tied: 12 },
];

function ListeningExample({
  title,
  prompt,
  description,
  rows,
}: {
  title: string;
  prompt: string;
  description: string;
  rows: { system: string; clips: { request: string; file: string }[] }[];
}) {
  return (
    <figure className="my-6 rounded-2xl border border-sky-200 bg-sky-50/60 p-4 font-sans sm:p-6">
      <figcaption className="mb-4">
        <h3 className="text-base font-semibold text-neutral-950 sm:text-lg">{title}</h3>
        <p className="mt-1 text-sm font-medium text-neutral-900">&ldquo;{prompt}&rdquo;</p>
        <p className="mt-1 text-sm/6 text-neutral-600">{description}</p>
      </figcaption>
      <div className="space-y-4">
        {rows.map(({ system, clips }) => (
          <div key={system}>
            <h4 className="mb-2 text-sm font-semibold text-neutral-950">{system}</h4>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {clips.map(({ request, file }) => (
                <div key={file} className="min-w-0 rounded-xl border border-sky-100 bg-white p-2.5">
                  <p className="mb-1.5 text-sm text-neutral-700">{request}</p>
                  <audio
                    aria-label={`${system}, ${request}`}
                    className="block h-10 w-full"
                    controls
                    preload="none"
                    src={`/blog/tts-pronunciation-control/audio/${file}.mp3`}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </figure>
  );
}

function StressFigure() {
  return (
    <figure className="my-6 rounded-2xl border border-sky-200 bg-sky-50/60 p-4 font-sans sm:p-6">
      <figcaption className="mb-4">
        <h3 className="text-base font-semibold text-neutral-950 sm:text-lg">
          What happened when we asked for the opposite stress?
        </h3>
        <p className="mt-1 text-sm/6 text-neutral-600">
          Each bar represents the cases where the model&apos;s plain-text reading favored one stress
          pattern. We then scored its response to the opposite instruction.
        </p>
      </figcaption>
      <ul className="space-y-5">
        {stressOutcomes.map(({ system, switched, retained, tied }) => {
          const trials = switched + retained + tied;
          return (
            <li key={system}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                <span className="font-medium text-neutral-950">{system}</span>
                <span className="text-neutral-600 tabular-nums">{trials} trials</span>
              </div>
              <div aria-hidden="true" className="mb-1.5 mt-2 flex h-3 overflow-hidden rounded-full">
                <span className="bg-sky-700" style={{ width: `${(switched / trials) * 100}%` }} />
                <span className="bg-slate-400" style={{ width: `${(retained / trials) * 100}%` }} />
                <span className="bg-amber-300" style={{ width: `${(tied / trials) * 100}%` }} />
              </div>
              <div className="flex flex-wrap gap-x-4 text-sm/6 text-neutral-700 tabular-nums">
                <span>
                  <span
                    aria-hidden="true"
                    className="mr-1.5 inline-block size-2 rounded-full bg-sky-700"
                  />
                  <strong>{switched}</strong> switched
                </span>
                <span>
                  <span
                    aria-hidden="true"
                    className="mr-1.5 inline-block size-2 rounded-full bg-slate-400"
                  />
                  <strong>{retained}</strong> kept default
                </span>
                <span>
                  <span
                    aria-hidden="true"
                    className="mr-1.5 inline-block size-2 rounded-full bg-amber-300"
                  />
                  <strong>{tied}</strong> tied
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}

export default function PostBody() {
  return (
    <BlogBody>
      <BlogHeading
        category={metadata.category}
        title={metadata.title}
        dateISO={metadata.date}
        maxWidth="4xl"
      />
      <BlogHeroImage
        src={metadata.image}
        width={1600}
        height={900}
        alt="Two readings of record with different syllables highlighted. The noun stresses RE, and the verb stresses CORD."
      />
      <div className="relative mx-auto mt-12 max-w-3xl">
        <BlogDecorations />
        <div
          className={`relative flex flex-col text-lg tracking-[-0.010em] ${sourceSerif.className}`}
        >
          <p className="mb-4">
            When we build an English lesson, we want learners to hear exactly the sound they&apos;re
            practicing. Suppose a learner is working on the difference between <em>she</em> and{' '}
            <em>see</em>. We want a voice that can demonstrate both sounds in the same sentence,
            changing just the part the learner needs to hear. The same kind of control would let us
            demonstrate how different speakers say an everyday phrase.{' '}
            <a className={linkClass} href="https://slayspeech.com/">
              Explore Slay Speech
            </a>
            .
          </p>
          <p className="mb-4">
            The problem shows up anywhere a company puts a voice in front of customers. A phone
            agent has to say a caller&apos;s name. A navigation voice has to get a street name
            right. A narrator may need to stress the right syllable in a product name that&apos;s
            never appeared in a dictionary. In each case, the people building the product may
            already know how the word should sound. They need a way to tell the voice and check that
            it listened.
          </p>
          <p className="mb-4">
            We built the English TTS Pronunciation Control Leaderboard around that question. It
            compares 12 text-to-speech systems on 1,333 cases, using two voices per system. We ask
            each voice to follow explicit instructions about speech sounds or word stress and score
            what it actually says.
          </p>
          <div className="mb-4 mt-2 flex w-full flex-col gap-2 font-sans sm:flex-row sm:gap-4">
            <Button asChild className="w-full sm:w-auto">
              <a href={leaderboard}>Explore the leaderboard</a>
            </Button>
            <Button asChild variant="outline" className="w-full sm:w-auto">
              <a href={source}>Read the evaluation code</a>
            </Button>
          </div>

          <BlogSubheading>What do we mean by the right pronunciation?</BlogSubheading>
          <p className="mb-4">
            Rime Labs&apos; PhonBench gave the field a shared test for isolated words and names. Its
            published comparison supplies dictionary IPA from Wiktionary and uses ZIPA to transcribe
            the audio the systems generate. The score asks how closely the output matches that
            dictionary target. Several systems had lower error than the human recordings under that
            metric. Regional pronunciations and differences in transcription conventions can both
            contribute to the measured error.{' '}
            <a className={linkClass} href={`${phonbench}#how-we-measured-it`}>
              PhonBench methods
            </a>
            {' · '}
            <a
              className={linkClass}
              href="https://www.rime.ai/resources/coda-v2-behind-pronunciation-control"
            >
              Rime&apos;s Coda V2 writeup
            </a>
            .
          </p>
          <p className="mb-4">
            In our PhonBench replication, changing how we set the reference changed the rankings. We
            also found it hard to match the published ZIPA results with our local setup. The exact
            judge checkpoint, audio preprocessing, voices, and synthesis settings all belong in a
            reproducible report.{' '}
            <a className={linkClass} href={`${phonbench}/discussions/2`}>
              Our PhonBench discussion
            </a>
            .
          </p>
          <p className="mb-4">
            Our human-reference tracks use the pronunciation a speaker actually produced. We
            transcribe the human recording into IPA, give that sequence to the TTS system as its
            instruction, then transcribe the generated audio with the same model. Both sides go
            through the same transcription conventions. We use Koel Labs XLSR English 01, the
            leading model on our English speech-to-IPA leaderboard. Sharing the recognizer reduces a
            source of mismatch, and its ability to hear a distinction still sets the limits of our
            score.{' '}
            <a className={linkClass} href="https://huggingface.co/KoelLabs/xlsr-english-01">
              Model card
            </a>
            {' · '}
            <Link className={linkClass} href="/blog/building-open-source-leaderboards">
              How we evaluate IPA transcription
            </Link>
            .
          </p>
          <p className="mb-4">
            We compare the sequences using phone feature error rate, or PFER. A missing or extra
            sound costs one edit. For a substitution, PanPhon measures how many speech features
            change. Trading <em>b</em> for <em>p</em> costs less than replacing it with a much less
            similar sound. For controls within a sentence, we also report how the instruction
            affects the surrounding words.{' '}
            <Link className={linkClass} href="/blog/phonemic-transcription-metrics">
              More on feature error rates
            </Link>
            .
          </p>

          <BlogSubheading>Test the ways people actually use a voice</BlogSubheading>
          <div className="my-4 overflow-x-auto rounded-2xl border border-neutral-200 bg-white font-sans text-sm/6">
            <table className="w-full text-left">
              <caption className="sr-only">
                The five pronunciation controls and their case counts
              </caption>
              <thead className="border-b bg-neutral-50">
                <tr>
                  <th scope="col" className="px-3 py-2 sm:px-4">
                    Test
                  </th>
                  <th scope="col" className="px-3 py-2 text-right sm:px-4">
                    Cases
                  </th>
                  <th scope="col" className="px-3 py-2 sm:px-4">
                    What the voice has to do
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {tracks.map(([track, count, instruction]) => (
                  <tr key={track}>
                    <th scope="row" className="px-3 py-2 font-medium sm:px-4">
                      {track}
                    </th>
                    <td className="px-3 py-2 text-right tabular-nums sm:px-4">{count}</td>
                    <td className="px-3 py-2 sm:px-4">{instruction}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mb-4">
            A single word gives us a clean test. A sentence lets us ask whether a voice can honor an
            instruction in the middle of otherwise ordinary speech. The learner recordings cover
            controls as short as one word, as long as a whole phrase, and as specific as two
            separated groups of words. The brand track holds out product and brand names from the
            source dataset&apos;s training split. The same-text track changes the requested sounds
            while keeping spelling, sentence, and voice fixed. A rendition earns full credit if its
            own target is closer than the other target and half credit for a tie.{' '}
            <a className={linkClass} href={`${leaderboard}/blob/main/ATTRIBUTION.md`}>
              Datasets and attribution
            </a>
            .
          </p>
          <ListeningExample
            title="Hear one sound change while the spelling stays the same"
            prompt="Please say Bakruk again."
            description="Listen to the start of the invented word. Both clips are Fish Audio outputs from the scored run, using the same voice."
            rows={[
              {
                system: 'Fish Audio S3 Pro',
                clips: [
                  { request: 'Start with /b/', file: 'fish-bakruk-a' },
                  { request: 'Start with /p/', file: 'fish-bakruk-b' },
                ],
              },
            ]}
          />
          <p className="mb-4">
            Whose pronunciation gets represented matters to us. In our IEEE Spoken Language
            Technology Workshop study, newer speech recognizers did not reliably close the gap
            between mainstream and underrepresented English accents. The learner track here uses 348
            recordings from 335 speakers across 37 self-reported first languages. We weight the six
            types of control equally, weight first-language groups equally within each type, and
            average related prompts within each group. The leaderboard lets you filter by first
            language where enough speakers are represented. It&apos;s a way to inspect
            accent-related patterns, with speakers&apos; backgrounds and accents remaining more
            varied than any one group label.{' '}
            <Link className={linkClass} href="/blog/connecting-the-dots-asr-gaps">
              Our SLT study on accent gaps
            </Link>
            .
          </p>
          <p className="mb-4">
            Each system uses two voices, and we show how many cases yielded usable results for both.
            Failed requests count against the score. That matters when a model supports a control in
            principle and its API still rejects some of the pronunciations it&apos;s given. The
            overall score averages the share of peers beaten on four tracks, with half credit for
            ties. PhonBench has its own column and rank. We resample related prompt groups together
            across systems to estimate confidence intervals, and adjust our paired comparisons for
            the number of systems tested.{' '}
            <a className={linkClass} href={methods}>
              Scoring and statistical methods
            </a>
            .
          </p>

          <BlogSubheading>How do you measure which syllable got the stress?</BlogSubheading>
          <p className="mb-4">
            A transcript can get the sounds of <em>record</em> right and leave the stress
            unresolved. To test that distinction, we use pairs of human recordings in which the same
            speaker produced both readings. We crop the target word and extract a sequence of
            acoustic representations from layer 15 of Chinese HuBERT-large. We use cosine dynamic
            time warping to compare sequences at different speaking rates. In the Prosodic ABX test,
            A and B are the two human readings and X is the synthesized word. X earns credit when it
            is closer to the requested reading and half credit when the comparison ties.{' '}
            <a className={linkClass} href="https://arxiv.org/abs/2604.02102">
              Prosodic ABX
            </a>
            {' · '}
            <a
              className={linkClass}
              href="https://huggingface.co/TencentGameMate/chinese-hubert-large"
            >
              Chinese HuBERT-large
            </a>
            .
          </p>
          <p className="mb-4">
            We calibrate the judge on human recordings from speakers held apart from the references.
            On that check it identifies the intended stress pattern 91.4% of the time on average,
            with half credit for ties. The test brings together 15 contrasts from Prosodic ABX, 33
            from the English Prosody Dataset, and the noun and adverb readings of
            <em> inside</em> from Koel Labs research speech.{' '}
            <a className={linkClass} href="https://huggingface.co/datasets/HaitongSUN/prosodic-abx">
              Prosodic ABX dataset
            </a>
            {' · '}
            <a className={linkClass} href="https://osf.io/pkrh8/">
              English Prosody Dataset
            </a>
            .
          </p>
          <p className="mb-4">
            We also generate each stress sentence as plain text. When the judge favors one stress
            pattern for that reading, we can ask a sharper question. Will the voice switch if we
            explicitly request the other pattern? The number of eligible word–voice trials varies
            across systems because their plain-text readings differ.
          </p>
          <StressFigure />
          <p className="mb-4">
            Both Cartesia voices favored first-syllable stress on <em>abstract</em> even when we
            asked for second-syllable stress. Both Kokoro voices switched on <em>abstract</em>, and
            both Cartesia voices switched on <em>desert</em>. The carrier sentence was always
            &ldquo;Please say [word] again.&rdquo;
          </p>
          <ListeningExample
            title="Hear the two stress requests for abstract"
            prompt="Please say abstract again."
            description="Each pair uses one voice from the scored run. Listen for whether the first or second syllable gets the emphasis."
            rows={[
              {
                system: 'Cartesia Sonic 3.6',
                clips: [
                  { request: 'Request first-syllable stress', file: 'cartesia-abstract-a' },
                  { request: 'Request second-syllable stress', file: 'cartesia-abstract-b' },
                ],
              },
              {
                system: 'Kokoro 82M v1.0',
                clips: [
                  { request: 'Request first-syllable stress', file: 'kokoro-abstract-a' },
                  { request: 'Request second-syllable stress', file: 'kokoro-abstract-b' },
                ],
              },
            ]}
          />

          <BlogSubheading>Small models can be remarkably steerable</BlogSubheading>
          <p className="mb-4">
            Kokoro 82M and Paradee 8M placed first and second overall, at 88.6% and 84.1%. The
            adjusted paired confidence interval for the gap includes zero. Kokoro had the lowest
            error on brand names, and Paradee had the lowest error on learner phrases. Kokoro ranked
            eighth on isolated words, where Fish Audio and Paradee both had 4.2% error to one
            decimal place.
          </p>
          <p className="mb-4">
            Fish Audio S3 Pro placed third overall and had the highest same-text accuracy at 89.2%.
            Piper, another local system, had the highest word-stress score at 65.4%, with Kokoro at
            65.0%. Both differences with Kokoro fell within the uncertainty of the adjusted pairwise
            tests.
          </p>
          <p className="mb-4">
            We ran both models locally with the same two voices and the same Misaki phoneme inputs.
            Kokoro was trained on phoneme labels and can take those sequences directly. Paradee
            distills the 82-million-parameter Kokoro into a model with about eight million
            parameters, and we tested its 8-bit build. Their close word-stress and same-text scores
            are evidence that substantial pronunciation control survives that compression.{' '}
            <a className={linkClass} href="https://huggingface.co/hexgrad/Kokoro-82M">
              Kokoro model card
            </a>
            {' · '}
            <a className={linkClass} href="https://huggingface.co/sahilmahendrakar/Paradee-8M-v1.3">
              Paradee model card
            </a>
            .
          </p>
          <div
            className="my-4 overflow-x-auto rounded-2xl border border-neutral-200 bg-white font-sans text-sm/6"
            tabIndex={0}
            role="region"
            aria-label="Selected pronunciation-control results"
          >
            <table className="w-full min-w-[690px] text-left">
              <caption className="sr-only">Selected results from the 12-system leaderboard</caption>
              <thead className="border-b bg-neutral-50">
                <tr>
                  {[
                    'System',
                    'Overall ↑',
                    'Learner PFER ↓',
                    'PhonBench PFER ↓',
                    'Brand PFER ↓',
                    'Stress ABX ↑',
                    'Same-text ↑',
                  ].map(heading => (
                    <th key={heading} scope="col" className="px-3 py-2 font-semibold">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 tabular-nums">
                {selectedResults.map(([system, ...scores]) => (
                  <tr key={system}>
                    <th scope="row" className="whitespace-nowrap px-3 py-2 font-medium">
                      {system}
                    </th>
                    {scores.map((score, index) => (
                      <td key={index} className="px-3 py-2">
                        {score}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mb-4">
            A direct phoneme input gives a model a way to carry an explicit instruction through to
            the audio. Systems that learn strong associations between spelling, context, and sound
            may fall back on a familiar reading when those cues conflict with the phoneme control.
            That&apos;s one explanation for the default-stress behavior we observed. Our results
            measure each system together with its supported control format, so training, model
            design, and the way an API accepts an instruction can all contribute.
          </p>

          <BlogSubheading>Reproduce the scores and try another voice</BlogSubheading>
          <p className="mb-4">
            As with our IPA leaderboard, we want the benchmark to be something other people can run
            and inspect. The AGPL-licensed Python code covers case materialization,
            provider-specific controls, local synthesis, scoring, and significance tests. The
            website renders a static export of the aggregate results. The standalone PhonBench slice
            can be reconstructed from its pinned public metadata. The other tracks use fixed case
            manifests and the reference sources listed in the methods.{' '}
            <a className={linkClass} href={`${leaderboard}/blob/main/README.md#evaluate-a-system`}>
              Reproduction instructions
            </a>
            .
          </p>
          <p className="mb-4">
            The Slay Speech research recordings were shared by consenting learners. The corpus is
            private and will be made available for research use. If you are developing
            text-to-speech models and want to improve the pronunciation control, we also have a
            large commercial dataset specifically tuned for this with hundreds of language
            backgrounds and thousands of speakers. Don't hesitate to reach out to{' '}
            <a className={linkClass} href="mailto:info@koellabs.com">
              info@koellabs.com
            </a>
            .
          </p>
        </div>
      </div>
    </BlogBody>
  );
}
