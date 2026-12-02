import type { ReactNode } from 'react';

type Lesson = {
  id: string;
  title: string;
  body: ReactNode;
  tryIt: string;
  detail: ReactNode;
};

export const lessons: Lesson[] = [
  {
    id: 'ipa',
    title: 'The IPA map',
    body: (
      <>
        <p>
          Say <em>pat</em> and <em>bat</em>. Both words start with your lips closing and then
          opening. In <em>pat</em>, you usually hear a puff of air before the vowel. In <em>bat</em>
          , the vocal folds in your throat start vibrating sooner. This vibration is called{' '}
          <em>voicing</em>. The International Phonetic Alphabet (IPA) gives the two starting sounds
          separate symbols, /p/ and /b/, so you can write down the difference you hear.
        </p>
        <p>
          The consonant chart groups sounds by where and how they restrict airflow. A column shows
          the location, such as the lips for /p/ and /b/. A row shows what happens there. A{' '}
          <em>stop</em>, also called a plosive, briefly blocks the air. A <em>fricative</em> such as
          /s/ squeezes air through a narrow gap and makes a hiss. The vowel chart shows tongue
          height and how far forward or back the tongue sits. Vowels also change with lip rounding.
        </p>
      </>
    ),
    tryIt:
      'Play /p/ and /b/ and listen to the releases. Then say /i/ as in fleece and /æ/ as in trap. Feel how much farther your jaw opens for /æ/.',
    detail: (
      <p>
        A <em>phoneme</em> is a sound category that can distinguish words, as /p/ and /b/ do in{' '}
        <em>pat</em> and <em>bat</em>. A <em>phone</em> is a sound someone actually produces. People
        can produce different phones that listeners recognize as the same phoneme. The spectrogram
        shows the sound the speaker produced.
      </p>
    ),
  },
  {
    id: 'dialect',
    title: 'Spelling and dialect',
    body: (
      <>
        <p>
          The letters <em>ough</em> spell /ʌf/ in <em>rough</em> and /u/ in <em>through</em>. The
          same pronunciation can also have several spellings. <em>See</em> and <em>sea</em> both
          sound like /si/. Words that sound the same are <em>homophones</em>. Because they can
          produce the same pattern in a spectrogram, use a meaning clue or the surrounding words to
          choose the spelling.
        </p>
        <p>
          A word can also sound different across accents. In many North American pronunciations of{' '}
          <em>water</em>, the tongue makes a quick tap [ɾ] where the word is spelled with a{' '}
          <em>t</em>. On a spectrogram, that tap can appear as a short break between vowels. Expect
          different patterns when speakers pronounce the consonant differently.
        </p>
      </>
    ),
    tryIt:
      'Compare the two pronunciations of water and tomato. In water, focus on the middle consonant. In tomato, find the vowel in the second syllable.',
    detail: (
      <p>
        Slashes mark a phoneme, as in /t/. Square brackets can show a specific pronunciation, as in
        [ɾ]. Use /t/ when you need the sound category in <em>water</em>. Use [ɾ] when you need to
        record that the speaker made a tap.
      </p>
    ),
  },
  {
    id: 'pressure',
    title: 'Sound is pressure',
    body: (
      <>
        <p>
          When your vocal folds vibrate or you release a puff of air, you change the pressure of the
          air near your mouth. Those pressure changes travel outward as a sound wave. A microphone
          measures the changes that reach it and turns them into an electrical signal.
        </p>
        <p>
          In the animation, each dot represents a small amount of air. Where the dots crowd
          together, pressure rises. This is <em>compression</em>. Where the dots spread apart,
          pressure falls. This is <em>rarefaction</em>. The pattern travels toward the microphone
          because each group pushes on the next. Each dot only moves back and forth near its
          starting point.
        </p>
      </>
    ),
    tryIt:
      'Start the animation. Follow one dot, then follow a stripe of crowded dots. Pause to compare the spacing in the higher- and lower-pressure regions.',
    detail: (
      <p>
        The drawing exaggerates how far the dots move and slows the wave so you can see both
        motions. In air, the movement of each parcel is parallel to the direction the wave travels.
        This is called a <em>longitudinal wave</em>.
      </p>
    ),
  },
  {
    id: 'waveform',
    title: 'From air to waveform',
    body: (
      <>
        <p>
          Plot the microphone’s signal from left to right in time and you get a <em>waveform</em>.
          The middle line represents no change from the usual pressure. Peaks above it show higher
          pressure, and dips below it show lower pressure. The size of the swing away from the
          middle is its <em>amplitude</em>.
        </p>
        <p>
          A steady tone repeats. Its <em>frequency</em> is the number of repeats per second,
          measured in hertz (Hz). Increasing the frequency packs more repeats into the same time and
          raises the pitch. Increasing the amplitude makes the peaks taller.
        </p>
        <p>
          In speech, a voiced vowel often has regular pulses because the vocal folds are vibrating.
          A hiss usually has an irregular waveform. Use the waveform to check when a sound starts
          and how long it lasts. To identify a vowel, check which frequencies are strong in it.
        </p>
      </>
    ),
    tryIt:
      'Raise the frequency and listen for a higher pitch. Then change only the amplitude and compare the height of the peaks and the loudness.',
    detail: (
      <>
        <p>
          A digital recorder measures the signal at regular intervals. Each measurement is a{' '}
          <em>sample</em>, and the <em>sample rate</em> is the number of samples taken each second.
          The{' '}
          <a
            className="underline underline-offset-2"
            href="https://en.wikipedia.org/wiki/Nyquist%E2%80%93Shannon_sampling_theorem"
          >
            Nyquist–Shannon sampling theorem
          </a>{' '}
          describes how much information those samples preserve about the original signal. In
          theory, you can reconstruct the waveform exactly if all its frequencies are below half the
          sample rate. That halfway point is called the <em>Nyquist frequency</em>.
        </p>
        <p className="mt-2">
          At 16,000 samples per second, the Nyquist frequency is 8,000 Hz. A 10,000 Hz tone can
          produce the same samples as a 6,000 Hz tone, so the recording can show a 6,000 Hz tone
          that was never in the original signal. This is called <em>aliasing</em>. To prevent it,
          recorders use a filter before sampling to suppress frequencies at or above the Nyquist
          frequency.
        </p>
        <p className="mt-2">
          Microphone distance and recording level also affect waveform height, so compare loudness
          only when you know how the recordings were made.
        </p>
      </>
    ),
  },
  {
    id: 'spectrum',
    title: 'Inside a complex sound',
    body: (
      <>
        <p>
          Several tones can be present at once. The waveform shows their combined change in
          pressure, so it can be hard to tell which tones are present. A <em>spectrum</em> shows the
          strength of each frequency in a short stretch of the recording. In the diagram, the three
          tones make a single waveform on the left and three separate peaks on the right.
        </p>
        <p>
          When the vocal folds vibrate regularly, the base frequency is their rate of vibration. Its
          whole-number multiples are called <em>harmonics</em>. At a rate of 120 Hz, the harmonics
          are at 120, 240, 360 Hz, and so on. Air rushing through a narrow gap, as in /s/, produces
          noise across a wider range of frequencies.
        </p>
      </>
    ),
    tryIt:
      'Turn off 400 Hz. Check which peak disappears from the spectrum, then look at how the combined waveform changes.',
    detail: (
      <p>
        A <em>Fourier transform</em> takes a set of samples and estimates which frequencies are
        present. A magnitude or power spectrum shows their strength. The transform also gives their{' '}
        <em>phase</em>, which tells you how the waves are lined up when they combine.
      </p>
    ),
  },
  {
    id: 'spectrogram',
    title: 'Stacking time',
    body: (
      <>
        <p>
          A spectrum describes the stretch of sound you measured. To see how it changes across a
          word, measure it repeatedly. Start with a short stretch called a <em>window</em>.
          Calculate its spectrum, move the window forward a little, and repeat. Draw each spectrum
          as a vertical strip with low frequencies at the bottom and darker colors for stronger
          frequencies. Put those strips in time order to make a <em>spectrogram</em>.
        </p>
        <p>
          In the diagram, a peak that lasts across several windows forms a ridge. Rotate the stack
          to see that ridge become a dark band across time. A brief sound that contains many
          frequencies, such as a stop release, can appear as a thin vertical mark.
        </p>
      </>
    ),
    tryIt:
      'Move the slider from the side view to the spectrogram. Follow one ridge as it turns into a dark band.',
    detail: (
      <p>
        The distance from the start of one window to the next is the <em>hop</em>. Windows overlap
        when the hop is shorter than the window. A smaller hop gives you more columns. Each column
        still summarizes a full window. You can also add zeros before computing the spectrum to get
        more points along the frequency axis. How well you can separate two nearby frequencies still
        depends on the length of the recorded window.
      </p>
    ),
  },
  {
    id: 'log-mel',
    title: 'Wideband and log-mel',
    body: (
      <>
        <p>
          Each column summarizes one window. A longer window gives you more time to measure how fast
          a tone repeats, so you can separate frequencies that are close together. A spectrogram
          made this way is called <em>narrowband</em> because it can separate narrow ranges of
          frequency. Individual harmonics often appear as thin horizontal lines.
        </p>
        <p>
          A shorter window covers less time, so a sudden event such as a /t/ release gets spread
          over less time in the plot. It also makes nearby frequencies harder to separate. This view
          is called <em>wideband</em> because the analysis blends energy over wider frequency
          ranges. Use it to find the moment a consonant releases or a vowel begins.
        </p>
        <p>
          The game uses a <em>log-mel spectrogram</em>. The <em>mel</em> step groups nearby
          frequencies into bands. Lower bands cover smaller ranges in hertz, so the plot shows more
          detail where hearing is better at separating close frequencies. The <em>log</em>
          step measures strength in decibels. On this scale, doubling the energy always adds the
          same number of decibels, so weak and strong sounds can show up in the same plot. The
          strongest point in each clip gets the darkest blue. Compare shades within the clip.
        </p>
      </>
    ),
    tryIt:
      'In the narrowband plot, find the thin lines in a vowel. Then use the wideband plot to find where a burst begins. All three plots use the same recording.',
    detail: (
      <p>
        The game measures 20 milliseconds at a time and moves forward 5 milliseconds between
        measurements. It groups the spectrum into 96 mel bands between 0 and 8,000 Hz and displays
        energy down to 65 decibels below the strongest point. To estimate the frequency of a vowel
        band in hertz, use a wideband plot with a linear axis, where equal distances represent equal
        changes in hertz.
      </p>
    ),
  },
  {
    id: 'formants',
    title: 'The formant trick',
    body: (
      <>
        <p>
          Hold a steady note and change from “ee” to “ah.” You can change the vowel while keeping
          the same pitch by keeping your vocal folds vibrating at about the same rate. Changing the
          shape of your mouth and throat changes which frequencies get stronger. The frequencies
          where they resonate are called <em>formants</em>. F1 is the lowest, F2 is the next, and
          both can appear as broad dark bands in a wideband spectrogram.
        </p>
        <p>
          Start with F1 and F2. F1 usually rises as the jaw opens and the tongue lowers. F2 often
          rises when the tongue moves forward. Rounding the lips can lower F2. Because /i/ uses a
          high, forward tongue position, it often has a low F1 and a high F2. The mouth opens more
          for /æ/, so its F1 is usually higher.
        </p>
      </>
    ),
    tryIt:
      'Compare /i/ and /æ/ to see how F1 changes. Select /u/ to see another F2 position. Switch to the spectrogram and find the same frequency regions as bands across time.',
    detail: (
      <p>
        The marked frequencies are examples. The length of a speaker’s mouth and throat, their
        accent, and the surrounding sounds can all shift the bands. If the vowel stays steady,
        measure near the middle. If the tongue moves during the vowel, follow how the bands change
        from start to finish.
      </p>
    ),
  },
  {
    id: 'formant-practice',
    title: 'Find the formants',
    body: (
      <>
        <p>
          Start near the middle of the vowel, where the shape of the mouth often changes more
          slowly. Scan upward for the centers of the two lowest broad bands. A thin line can be an
          individual harmonic, and a stripe at the bottom can show the vibration of the vocal folds.
          Follow the broad bands across a few columns to check that you have found F1 and F2.
        </p>
        <p>
          Estimate the band heights before choosing numbers. In these examples, /æ/ has a higher F1
          than /i/ or /u/ because the mouth opens more. The gap between F1 and F2 is larger for /i/
          than for /u/. Use those differences to choose the closest pair.
        </p>
      </>
    ),
    tryIt:
      'Pick the closest F1 and F2 pair for each vowel. Use the frequency scale to check the heights of the bands.',
    detail: (
      <p>
        The <em>fundamental frequency</em> is the rate at which the vocal folds vibrate. When it
        rises, the harmonics are farther apart. Fewer harmonics fall within each region of
        resonance, so the center of a formant can be harder to estimate. If an automatic tracker
        misses or swaps bands, check its output against the spectrum and mark uncertain estimates.
      </p>
    ),
  },
  {
    id: 'signatures',
    title: 'Sound signatures',
    body: (
      <>
        <p>
          To identify a consonant, look for what happened to the airflow. A stop such as /p/, /t/,
          or /k/ can leave a quiet gap while the air is blocked and a brief burst when it is
          released. A fricative such as /s/ or /ʃ/ leaves a longer stretch of noise because air
          keeps moving through a narrow gap. The noise for /s/ is often higher in the plot than the
          noise for /ʃ/. A sound with a stop closure followed by friction, such as /tʃ/ in{' '}
          <em>chip</em>, is called an <em>affricate</em>.
        </p>
        <p>
          In a nasal such as /m/ or /n/, air flows through the nose. Look for a strong low band and
          weaker bands higher up. Other sounds are easier to spot by their effect on a neighboring
          vowel. For /w/, the lips round and the band positions change as the mouth moves into the
          vowel. The bands can also move during a single vowel. A <em>diphthong</em> such as /aɪ/ in{' '}
          <em>my</em> has that kind of change within one syllable.
        </p>
      </>
    ),
    tryIt:
      'Compare the height of the noise for /s/ and /ʃ/. Then compare the brief release of /t/ with the longer noise after the release of /tʃ/.',
    detail: (
      <p>
        A low band during a stop closure can show that the vocal folds are still vibrating. When
        there is a release, you can also measure the interval between the burst and the start of
        voicing. That interval is called <em>voice onset time</em>. It can help distinguish stops
        such as /p/ and /b/. If a final stop has no visible burst, listen and look for where the
        preceding vowel cuts off.
      </p>
    ),
  },
  {
    id: 'sound-to-spelling',
    title: 'From sounds to spelling',
    body: (
      <>
        <p>
          Suppose you read /ʃ/, /i/, and /t/ in the plot. Try <em>sh</em> for /ʃ/, <em>ee</em> for
          /i/, and <em>t</em> for /t/. Together they spell <em>sheet</em>. A letter or group of
          letters that spells a sound is called a <em>grapheme</em>. The same /i/ has another
          spelling in <em>seat</em>, where it is written <em>ea</em>. A grapheme can also spell
          several sounds. In <em>leaf</em>, <em>head</em>, and <em>break</em>, <em>ea</em> spells
          /i/, /ɛ/, and /eɪ/.
        </p>
        <ol className="list-decimal space-y-3 pl-6">
          <li>
            <strong>Start with the consonants you can identify.</strong> Try <em>sh</em> for /ʃ/ and{' '}
            <em>ng</em> for /ŋ/. For /k/ at the end of a one-syllable word, check the sound before
            it. After a short vowel such as /æ/ in <em>back</em>, try <em>ck</em>. After another
            consonant, as in <em>milk</em>, try <em>k</em>.
          </li>
          <li>
            <strong>Read the vowel with what follows it.</strong> For /eɪ/, try <em>ai</em> before a
            consonant, as in <em>train</em>, or <em>ay</em> at the end of a syllable, as in{' '}
            <em>tray</em>. Two letters can also work together across a consonant. In <em>trade</em>,{' '}
            <em>a</em> and the silent final <em>e</em> jointly spell /eɪ/. Several letters can spell
            the unstressed “uh” /ə/, including <em>a</em> in <em>about</em> and <em>o</em> in{' '}
            <em>lemon</em>, so keep more than one spelling in mind for that sound.
          </li>
          <li>
            <strong>Check the whole word.</strong> Say each candidate and compare it with the sounds
            you found. In the game, use the five-letter limit and the meaning clue. In a sentence,
            use the words around it. <em>Mail</em> and <em>male</em> can both sound like /meɪl/. “I
            dropped the /meɪl/ in the mailbox” tells you which spelling fits.
          </li>
        </ol>
      </>
    ),
    tryIt:
      'Choose /eɪ/ in the sound picker and compare rain, day, and cape. Then switch to spellings and search for ch to see the different sounds those letters spell in chair, chef, and school.',
    detail: (
      <>
        <p>
          In one-syllable English words, knowing which consonants follow a vowel often helps predict
          the vowel’s spelling. That is why it helps to check the vowel and the ending together. A
          word ending can also keep its spelling across several pronunciations. The <em>-ed</em>{' '}
          ending is /t/ in <em>jumped</em>, /d/ in <em>called</em>, and /ɪd/ in <em>waited</em>.
        </p>
        <p className="mt-2">
          In many North American accents, the middle consonant in both <em>writer</em> and{' '}
          <em>rider</em> can be the quick tap [ɾ]. Use the rest of the word and the sentence to
          decide between <em>t</em> and <em>d</em>.
        </p>
        <p className="mt-2">
          <a
            className="underline underline-offset-2"
            href="https://profiles.wustl.edu/en/publications/relationships-between-sounds-and-letters-in-english-monosyllables/"
          >
            Kessler and Treiman’s study of English sound–spelling patterns
          </a>
          {' · '}
          <a
            className="underline underline-offset-2"
            href="https://ufli.education.ufl.edu/wp-content/uploads/2022/01/UFLI-Scope-and-Sequence-5-21-2.pdf"
          >
            University of Florida Literacy Institute’s grapheme sequence
          </a>
        </p>
      </>
    ),
  },
  {
    id: 'find-the-word',
    title: 'Find the word',
    body: (
      <>
        <p>
          The exercise gives you a written word to find in a sentence. Say it first so you know what
          sounds to look for. A common pronunciation of <em>bag</em> is /bæɡ/. Start by looking for
          the open vowel /æ/, then check for signs of /b/ before it and /ɡ/ after it. The vowel
          bands can shift as the tongue moves toward the final /ɡ/.
        </p>
        <p>
          In a sentence, a speaker may shorten an unstressed vowel, skip a stop release, or move
          their tongue toward the next sound early. Those changes can make word boundaries hard to
          see. Use the vowel and its neighbors to narrow the search. Then play the recording and
          compare what you hear with the region you picked.
        </p>
      </>
    ),
    tryIt:
      'Choose the region that fits the word. Reveal the sentence to check your choice and listen to the full recording.',
    detail: (
      <p>
        The marked regions are approximate. A <em>forced aligner</em> takes a recording and its
        transcript and estimates when each word or sound occurred. A reviewer can adjust those
        estimates. Agree on how to mark weak sounds and uncertain boundaries before labeling
        recordings, so people can compare the labels across speakers.
      </p>
    ),
  },
];
