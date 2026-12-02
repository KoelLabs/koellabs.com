// Adapted from the Koel Labs author’s portfolio spectrogram tutorial.
import palette from './palette.json';

const spectrogramColors = Array.from({ length: 256 }, (_, index) => {
  const position = (index / 255) * (palette.length - 1);
  const lower = Math.floor(position);
  const fraction = position - lower;
  const channels = palette[lower].map((value, channel) =>
    Math.round(value + (palette[Math.ceil(position)][channel] - value) * fraction),
  );
  return 'rgb(' + channels.join(', ') + ')';
});

export function mountSpectrogramLesson(root, lesson, exercises) {
  const stage = root.querySelector('[data-spectrogram-stage]');
  const audio = root.querySelector('[data-spectrogram-audio]');
  const style = getComputedStyle(root);
  const color = name => style.getPropertyValue('--lab-' + name).trim();
  const plotBackground = color('plot');
  const plotText = color('muted');
  const plotAxis = color('axis');
  const plotBlue = color('blue');
  const plotNavy = color('navy');
  const plotFont = style.fontFamily;

  const phonemeBase = '/blog/spectrograms/phonemes/';
  const soundImageBase = '/blog/spectrograms/sound-spectrograms/';
  const phonemeAudio = {
    p: 'p.m4a',
    b: 'b.m4a',
    t: 't.m4a',
    d: 'd.m4a',
    k: 'k.m4a',
    ɡ: 'g.m4a',
    m: 'm.m4a',
    n: 'n.m4a',
    ŋ: 'ng.m4a',
    f: 'f.m4a',
    v: 'v.m4a',
    θ: 'th-voiceless.m4a',
    ð: 'th-buzzed.m4a',
    s: 's.m4a',
    z: 'z.m4a',
    ʃ: 'sh.m4a',
    ʒ: 'zsh.m4a',
    h: 'h.m4a',
    tʃ: 'ch.m4a',
    dʒ: 'j.m4a',
    ɹ: 'r.m4a',
    j: 'y.m4a',
    w: 'w.m4a',
    l: 'l.m4a',
    ɾ: 'tap.m4a',
    i: 'ee.m4a',
    ɪ: 'ih.m4a',
    eɪ: 'ei.m4a',
    ɛ: 'eh.m4a',
    æ: 'ah.m4a',
    ɑ: 'aa.m4a',
    ɔ: 'aw.m4a',
    ʌ: 'uh.m4a',
    u: 'oo.m4a',
    ʊ: 'foot.mp3',
    ə: 'about.mp3',
    oʊ: 'oh.m4a',
    aɪ: 'ay.m4a',
    aʊ: 'ow.m4a',
    ɔɪ: 'oy.m4a',
    'ə˞': 'ur.m4a',
    'ɜ˞': 'er.m4a',
  };

  const consonantRows = [
    {
      label: 'Plosive',
      note: 'Stop the air, then release it.',
      cells: [['p', 'b'], [], [], ['t', 'd'], [], [], ['k', 'ɡ'], []],
    },
    {
      label: 'Nasal',
      note: 'Send the air through the nose.',
      cells: [['m'], [], [], ['n'], [], [], ['ŋ'], []],
    },
    {
      label: 'Fricative',
      note: 'Squeeze air through a narrow gap.',
      cells: [[], ['f', 'v'], ['θ', 'ð'], ['s', 'z'], ['ʃ', 'ʒ'], [], [], ['h']],
    },
    {
      label: 'Affricate',
      note: 'A stop released into friction.',
      cells: [[], [], [], [], ['tʃ', 'dʒ'], [], [], []],
    },
    {
      label: 'Approximant',
      note: 'Bring articulators close, without friction.',
      cells: [['w'], [], [], ['ɹ'], [], ['j'], [], []],
    },
    {
      label: 'Lateral',
      note: 'Let air pass around the tongue.',
      cells: [[], [], [], ['l'], [], [], [], []],
    },
    {
      label: 'Tap / flap',
      note: 'A very quick tongue touch, as in US water.',
      cells: [[], [], [], ['ɾ'], [], [], [], []],
    },
  ];
  const consonantPlaces = [
    'Bilabial',
    'Labiodental',
    'Dental',
    'Alveolar',
    'Postalveolar',
    'Palatal',
    'Velar',
    'Glottal',
  ];

  const vowels = [
    { symbol: 'i', example: 'fleece', left: 9, top: 12, f1: 280, f2: 2230 },
    { symbol: 'ɪ', example: 'kit', left: 28, top: 26, f1: 370, f2: 2090 },
    { symbol: 'eɪ', example: 'face', left: 20, top: 42, f1: 405, f2: 2080 },
    { symbol: 'ɛ', example: 'dress', left: 31, top: 56, f1: 600, f2: 1930 },
    { symbol: 'æ', example: 'trap', left: 39, top: 80, f1: 860, f2: 1550 },
    { symbol: 'ʌ', example: 'strut', left: 56, top: 62, f1: 680, f2: 1310 },
    { symbol: 'ɑ', example: 'palm', left: 82, top: 80, f1: 830, f2: 1170 },
    { symbol: 'ɔ', example: 'thought', left: 84, top: 57, f1: 560, f2: 820 },
    { symbol: 'oʊ', example: 'goat', left: 79, top: 40, f1: 430, f2: 980 },
    { symbol: 'ʊ', example: 'foot', left: 69, top: 29, f1: 400, f2: 1100 },
    { symbol: 'ə', example: 'about', left: 55, top: 47, f1: 500, f2: 1500 },
    { symbol: 'u', example: 'goose', left: 77, top: 12, f1: 330, f2: 1260 },
  ];

  let cleanup = [];
  let endlessIndex = 0;
  let endlessCorrect = 0;
  let endlessAttempts = 0;

  const status = root.querySelector('[data-lesson-status]');
  function setStatus(message) {
    status.textContent = message;
  }

  function soundImage(symbol) {
    const filename = phonemeAudio[symbol];
    if (!filename) return '';
    return soundImageBase + filename.replace(/\.(m4a|mp3)$/i, '.webp');
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }

  function listen(target, type, handler, options) {
    target.addEventListener(type, handler, options);
    cleanup.push(function () {
      target.removeEventListener(type, handler, options);
    });
  }

  function stopLesson() {
    cleanup.forEach(function (dispose) {
      try {
        dispose();
      } catch (error) {
        console.warn(error);
      }
    });
    cleanup = [];
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    status.textContent = '';
  }

  function playPhoneme(symbol, button) {
    const filename = phonemeAudio[symbol];
    if (!filename) {
      setStatus('/' + symbol + '/ is demonstrated by its word example.');
      return;
    }
    root.querySelectorAll('.is-sounding').forEach(function (item) {
      item.classList.remove('is-sounding');
    });
    if (button) button.classList.add('is-sounding');
    audio.src = phonemeBase + filename;
    audio
      .play()
      .then(function () {
        setStatus('Playing /' + symbol + '/.');
      })
      .catch(function () {
        if (button) button.classList.remove('is-sounding');
        setStatus('Select the symbol again to play /' + symbol + '/.');
      });
    audio.onended = function () {
      if (button) button.classList.remove('is-sounding');
    };
  }

  function bindPhonemeButtons(container) {
    container.querySelectorAll('[data-ipa]').forEach(function (button) {
      listen(button, 'click', function () {
        playPhoneme(button.dataset.ipa, button);
      });
    });
  }

  function canvasRenderer(canvas, draw) {
    function render() {
      const bounds = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(bounds.width * ratio));
      canvas.height = Math.max(1, Math.round(bounds.height * ratio));
      const context = canvas.getContext('2d');
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(context, bounds.width, bounds.height);
    }
    render();
    const observer = new ResizeObserver(render);
    observer.observe(canvas);
    cleanup.push(() => observer.disconnect());
    return render;
  }

  function roundedRect(context, x, y, width, height, radius) {
    context.beginPath();
    if (context.roundRect) {
      context.roundRect(x, y, width, height, radius);
      return;
    }
    const corner = Math.min(radius, width / 2, height / 2);
    context.moveTo(x + corner, y);
    context.lineTo(x + width - corner, y);
    context.quadraticCurveTo(x + width, y, x + width, y + corner);
    context.lineTo(x + width, y + height - corner);
    context.quadraticCurveTo(x + width, y + height, x + width - corner, y + height);
    context.lineTo(x + corner, y + height);
    context.quadraticCurveTo(x, y + height, x, y + height - corner);
    context.lineTo(x, y + corner);
    context.quadraticCurveTo(x, y, x + corner, y);
    context.closePath();
  }

  function axisLabel(context, text, x, y, align) {
    context.save();
    context.fillStyle = plotText;
    context.font = '500 11px ' + plotFont;
    context.textAlign = align || 'center';
    context.fillText(text, x, y);
    context.restore();
  }

  function renderIpaLesson() {
    const headers = consonantPlaces
      .map(function (place) {
        return '<span class="ipa-place">' + place + '</span>';
      })
      .join('');
    const rows = consonantRows
      .map(function (row) {
        const cells = row.cells
          .map(function (symbols) {
            return (
              '<span class="ipa-cell">' +
              symbols
                .map(function (symbol) {
                  const playable = Boolean(phonemeAudio[symbol]);
                  return (
                    '<button type="button" class="ipa-symbol" data-ipa="' +
                    symbol +
                    '" aria-label="Play /' +
                    symbol +
                    '/ sound"' +
                    (playable ? '' : ' disabled') +
                    '>' +
                    symbol +
                    '</button>'
                  );
                })
                .join('') +
              '</span>'
            );
          })
          .join('');
        return (
          '<span class="ipa-manner" title="' +
          escapeHtml(row.note) +
          '">' +
          row.label +
          '</span>' +
          cells
        );
      })
      .join('');
    const vowelButtons = vowels
      .map(function (vowel) {
        return (
          '<button type="button" class="ipa-vowel" data-ipa="' +
          vowel.symbol +
          '" style="--left:' +
          vowel.left +
          '%;--top:' +
          vowel.top +
          '%" aria-label="Play /' +
          vowel.symbol +
          '/ as in ' +
          vowel.example +
          '"><b>' +
          vowel.symbol +
          '</b><small>' +
          vowel.example +
          '</small></button>'
        );
      })
      .join('');

    stage.innerHTML =
      '<div class="ipa-chart-block">' +
      '<div class="ipa-chart-intro"><h4>Consonants</h4><p>In each pair, the left sound is voiceless and the right sound is voiced. Select a symbol to hear it.</p></div>' +
      '<div class="ipa-table-scroll" role="region" aria-label="English consonant chart" tabindex="0"><div class="ipa-consonant-grid">' +
      '<span class="ipa-corner">How / where</span>' +
      headers +
      rows +
      '</div></div>' +
      '<div class="ipa-consonant-glossary">' +
      '<div><b>How air moves</b><div><span><strong style="font-weight:700">Plosive</strong> Air stops, then releases.</span><span><strong style=\"font-weight:700\">Fricative</strong> Air hisses through a gap.</span><span><strong style=\"font-weight:700\">Nasal</strong> Air through the nose.</span><span><strong style="font-weight:700">Affricate</strong> A stop releases into a hiss.</span><span><strong style="font-weight:700">Approximant</strong> Air flows smoothly through a narrow gap.</span><span><strong style="font-weight:700">Lateral</strong> Air flows around the sides of the tongue.</span><span><strong style=\"font-weight:700\">Tap</strong> Quick tongue touch.</span>' +
      '<span><strong>Voicing</strong> Voiced /b/ has vocal-fold vibration. Voiceless /p/ has none.</span></div></div>' +
      '<div><b>Where it happens</b><div><span><strong style="font-weight:700">Bilabial</strong> Both lips.</span><span><strong style="font-weight:700">Labiodental</strong> Bottom lip to top teeth.</span><span><strong style=\"font-weight:700\">Dental</strong> Tongue at teeth.</span><span><strong style=\"font-weight:700\">Alveolar</strong> Tongue at the ridge behind the upper teeth.</span><span><strong style="font-weight:700">Postalveolar</strong> Tongue just behind that ridge.</span><span><strong style="font-weight:700">Palatal</strong> Middle of the tongue at the hard roof of the mouth.</span><span><strong style=\"font-weight:700\">Velar</strong> Back of the tongue at the soft roof of the mouth.</span><span><strong style=\"font-weight:700\">Glottal</strong> At the opening between the vocal folds.</span></div></div>' +
      '</div>' +
      '</div>' +
      '<div class="ipa-vowel-layout">' +
      '<div><h4>Vowels</h4><p>Choose a vowel to hear how tongue position and jaw opening change its sound.</p>' +
      '<div class="ipa-plain-definitions">' +
      '<span><b style="font-weight:700">Close</b> Tongue near the roof, as in <i>see</i>.</span>' +
      '<span><b style="font-weight:700">Open</b> Jaw and tongue lower, as in <i>father</i>.</span>' +
      '<span><b style="font-weight:700">Front</b> Tongue forward, as in <i>bed</i>.</span>' +
      '<span><b style="font-weight:700">Back</b> Tongue farther back, as in <i>thought</i> in many accents.</span>' +
      '</div></div>' +
      '<div class="ipa-vowel-chart" role="group" aria-label="English vowel chart">' +
      '<span class="ipa-axis ipa-axis-front">Front</span><span class="ipa-axis ipa-axis-back">Back</span>' +
      '<span class="ipa-axis ipa-axis-close">Close</span><span class="ipa-axis ipa-axis-open">Open</span>' +
      vowelButtons +
      '</div>' +
      '</div>';
    bindPhonemeButtons(stage);
  }

  function renderDialectLesson() {
    stage.innerHTML =
      '<div class="ipa-word-examples">' +
      '<article><span>rough</span><strong>/ɹʌf/</strong><p>Five letters, three sounds.</p></article>' +
      '<article><span>through</span><strong>/θɹu/</strong><p>Same <i>ough</i>, different sound.</p></article>' +
      '<article><span>colonel</span><strong>/ˈkɜ˞nəl/</strong><p>IPA shows the sounds of “kernel.”</p></article>' +
      "<article><span>photo</span><strong>/ˈfoʊ̯.toʊ̯/</strong><p>'Ph' is just an /f/.</p></article>" +
      '</div>' +
      '<div class="dialect-table" role="table" aria-label="Pronunciation differences across English dialects" tabindex="0">' +
      '<div class="dialect-row dialect-head" role="row"><span role="columnheader">Word</span><span role="columnheader">General American</span><span role="columnheader">Southern British</span><span role="columnheader">What moved?</span></div>' +
      '<div class="dialect-row" role="row"><b role="rowheader">tomato</b><span role="cell">/təˈmeɪtoʊ/</span><span role="cell">/təˈmɑːtəʊ/</span><small role="cell">The stressed vowel.</small></div>' +
      '<div class="dialect-row" role="row"><b role="rowheader">schedule</b><span role="cell">/ˈskedʒuːl/</span><span role="cell">/ˈʃedjuːl/</span><small role="cell">The opening consonants.</small></div>' +
      '<div class="dialect-row" role="row"><b role="rowheader">water</b><span role="cell">[ˈwɔɾɚ]</span><span role="cell">/ˈwɔːtə/</span><small role="cell">A tap and an R-colored ending.</small></div>' +
      '<div class="dialect-row" role="row"><b role="rowheader">cot / caught</b><span role="cell">Often both /kɑt/</span><span role="cell">/kɒt/ vs. /kɔːt/</span><small role="cell">Some dialects merge the vowels.</small></div>' +
      '</div>' +
      '<div class="spectrogram-callout">Slashes show sound categories such as /t/. Brackets show a specific pronunciation such as the tap [ɾ].</div>';
  }

  function renderPressureLesson() {
    stage.innerHTML =
      '<div class="pressure-lab">' +
      '<canvas data-pressure-canvas aria-label="Animated air-pressure wave traveling from a speaker to a microphone"></canvas>' +
      '<div class="pressure-controls">' +
      '<button type="button" data-pressure-toggle>Start animation</button>' +
      '<span><i class="pressure-key is-compression"></i> Compression: higher pressure</span>' +
      '<span><i class="pressure-key is-rarefaction"></i> Rarefaction: lower pressure</span>' +
      '<span><i class="pressure-key is-baseline"></i> Near-average pressure</span>' +
      '</div>' +
      '</div>' +
      '<div class="pressure-takeaway-grid">' +
      '<article><b>Air</b><p>Each dot moves a short distance. The stripe moves across the whole diagram.</p></article>' +
      '<article><b>Microphone</b><p>The pressure changes at the microphone become the recorded signal.</p></article>' +
      '<article><b>Ear</b><p>Pressure changes make your eardrum vibrate.</p></article>' +
      '</div>';

    const canvas = stage.querySelector('[data-pressure-canvas]');
    const toggle = stage.querySelector('[data-pressure-toggle]');
    const palette = getComputedStyle(canvas);
    const compressionColor = palette.getPropertyValue('--pressure-compression').trim();
    const rarefactionColor = palette.getPropertyValue('--pressure-rarefaction').trim();
    const baselineColor = palette.getPropertyValue('--pressure-baseline').trim();
    let running = false;
    let startTime = performance.now();
    let frame = 0;
    let width = 0;
    let height = 0;
    let context = null;

    function resize() {
      cancelAnimationFrame(frame);
      const bounds = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(bounds.width * ratio);
      canvas.height = Math.round(bounds.height * ratio);
      canvas.getContext('2d').setTransform(ratio, 0, 0, ratio, 0, 0);
      width = bounds.width;
      height = bounds.height;
      context = canvas.getContext('2d');
      draw(performance.now());
    }

    function draw(now) {
      if (!context) return;
      const time = running ? (now - startTime) / 1000 : 0;
      context.clearRect(0, 0, width, height);
      context.fillStyle = plotBackground;
      context.fillRect(0, 0, width, height);

      const iconScale = Math.min(1, width / 510);
      context.save();
      context.translate(0, height / 2);
      context.scale(iconScale, iconScale);
      context.fillStyle = plotNavy;
      roundedRect(context, 20, -38, 34, 76, 6);
      context.fill();
      context.beginPath();
      context.moveTo(54, -27);
      context.lineTo(87, -53);
      context.lineTo(87, 53);
      context.lineTo(54, 27);
      context.closePath();
      context.fill();
      context.restore();

      const columns = Math.max(10, Math.floor((width - 155) / 23));
      const edge = 110 * iconScale;
      const spacing = (width - 2 * edge) / (columns - 1);
      const amplitude = Math.min(7, spacing / 2);
      const rows = 6;
      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const baseX = edge + column * spacing;
          const phase = column * 0.72 - time * 5.2;
          const displacement = Math.sin(phase) * amplitude;
          // Pressure rises where the displacement gradient shrinks the gaps between parcels.
          const compression = -Math.cos(phase);
          context.beginPath();
          context.arc(
            baseX + displacement,
            38 + row * ((height - 76) / (rows - 1)),
            3.4,
            0,
            Math.PI * 2,
          );
          context.fillStyle =
            compression > 0.35
              ? compressionColor
              : compression < -0.35
                ? rarefactionColor
                : baselineColor;
          context.fill();
        }
      }

      context.save();
      context.translate(width, height / 2);
      context.scale(iconScale, iconScale);
      context.strokeStyle = plotNavy;
      context.lineWidth = 5;
      roundedRect(context, -87, -52, 48, 104, 22);
      context.stroke();
      context.beginPath();
      context.moveTo(-63, 52);
      context.lineTo(-63, 72);
      context.moveTo(-80, 72);
      context.lineTo(-46, 72);
      context.stroke();
      context.restore();
      axisLabel(context, 'source', Math.max(25, 53 * iconScale), height - 10);
      axisLabel(context, 'microphone', width - Math.max(34, 63 * iconScale), height - 10);

      if (running) frame = requestAnimationFrame(draw);
    }

    listen(toggle, 'click', function () {
      running = !running;
      toggle.textContent = running ? 'Pause animation' : 'Resume animation';
      if (running) {
        startTime = performance.now();
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(draw);
      } else {
        cancelAnimationFrame(frame);
      }
    });
    resize();
    listen(window, 'resize', resize);
    const visibility = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && running) toggle.click();
    });
    visibility.observe(canvas);
    cleanup.push(() => visibility.disconnect());
    cleanup.push(function () {
      cancelAnimationFrame(frame);
    });
  }

  function renderWaveLesson() {
    stage.innerHTML =
      '<div class="wave-lab">' +
      '<div class="wave-controls">' +
      '<label>Amplitude <input type="range" min="0.15" max="1" step="0.05" value="0.65" data-wave-amplitude><output data-wave-amplitude-output>65%</output></label>' +
      '<label>Frequency <input type="range" min="1" max="8" step="0.25" value="3" data-wave-frequency><output data-wave-frequency-output>300 Hz</output></label>' +
      '<button type="button" data-wave-play>Hear it</button>' +
      '</div>' +
      '<div class="wave-canvas-wrap"><span class="wave-y-label">pressure / amplitude</span><canvas data-wave-canvas aria-label="Sine-wave pressure over a ten-millisecond interval"></canvas><span class="wave-x-label">time</span></div>' +
      '</div>' +
      '<div class="spectrogram-equation"><p><b>Slow repetition</b> → lower frequency → lower pitch</p><p><b>Fast repetition</b> → higher frequency → higher pitch</p></div>';

    const canvas = stage.querySelector('[data-wave-canvas]');
    const amplitude = stage.querySelector('[data-wave-amplitude]');
    const frequency = stage.querySelector('[data-wave-frequency]');
    const amplitudeOutput = stage.querySelector('[data-wave-amplitude-output]');
    const frequencyOutput = stage.querySelector('[data-wave-frequency-output]');
    const play = stage.querySelector('[data-wave-play]');

    const redraw = canvasRenderer(canvas, function (context, width, height) {
      const center = height / 2;
      const amp = Number(amplitude.value) * (height * 0.38);
      const cycles = Number(frequency.value);
      context.clearRect(0, 0, width, height);
      context.fillStyle = plotBackground;
      context.fillRect(0, 0, width, height);
      context.strokeStyle = plotAxis;
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(0, center);
      context.lineTo(width, center);
      context.stroke();
      context.strokeStyle = plotNavy;
      context.lineWidth = 3;
      context.beginPath();
      for (let x = 0; x <= width; x += 2) {
        const y = center - Math.sin((x / width) * Math.PI * 2 * cycles) * amp;
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
      context.fillStyle = plotBlue;
      context.fillRect(0, center - amp, 4, amp * 2);
    });

    function update() {
      amplitudeOutput.textContent = Math.round(Number(amplitude.value) * 100) + '%';
      frequencyOutput.textContent = Math.round(Number(frequency.value) * 100) + ' Hz';
      redraw();
    }
    listen(amplitude, 'input', update);
    listen(frequency, 'input', update);
    listen(play, 'click', function () {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const context = new AudioContextClass();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = Number(frequency.value) * 100;
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        Number(amplitude.value) * 0.12,
        context.currentTime + 0.03,
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.75);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.78);
      play.disabled = true;
      setStatus('Playing a ' + frequencyOutput.textContent + ' tone.');
      function closeTone() {
        play.disabled = false;
        if (context.state !== 'closed') void context.close();
      }
      oscillator.onended = closeTone;
      cleanup.push(closeTone);
    });
  }

  function renderSpectrumLesson() {
    stage.innerHTML =
      '<div class="spectrum-lab">' +
      '<div class="spectrum-picker" role="group" aria-label="Choose component frequencies">' +
      '<label><input type="checkbox" value="2" data-component checked><span>200 Hz</span></label>' +
      '<label><input type="checkbox" value="4" data-component checked><span>400 Hz</span></label>' +
      '<label><input type="checkbox" value="7" data-component checked><span>700 Hz</span></label>' +
      '</div>' +
      '<div class="spectrum-grid">' +
      '<figure><figcaption>Waveform</figcaption><canvas data-combined-wave aria-label="Waveform formed by the selected tones"></canvas><span class="wave-x-label">time</span></figure>' +
      '<figure><figcaption>Spectrum</figcaption><canvas data-spectrum-bars aria-label="Magnitude peaks for the selected tones"></canvas><span class="wave-x-label">frequency</span></figure>' +
      '</div>' +
      '</div>';

    const inputs = Array.from(stage.querySelectorAll('[data-component]'));
    const waveCanvas = stage.querySelector('[data-combined-wave]');
    const spectrumCanvas = stage.querySelector('[data-spectrum-bars]');
    const colors = inputs.map(input => getComputedStyle(input).getPropertyValue('--tone').trim());
    const amplitudes = [1, 0.82, 0.64];
    let drawWave;
    let drawSpectrum;

    drawWave = canvasRenderer(waveCanvas, function (context, width, height) {
      const active = inputs
        .map(function (input, index) {
          return input.checked
            ? { frequency: Number(input.value), amplitude: amplitudes[index] }
            : null;
        })
        .filter(Boolean);
      context.clearRect(0, 0, width, height);
      context.fillStyle = plotBackground;
      context.fillRect(0, 0, width, height);
      context.strokeStyle = plotAxis;
      context.beginPath();
      context.moveTo(0, height / 2);
      context.lineTo(width, height / 2);
      context.stroke();
      context.strokeStyle = plotNavy;
      context.lineWidth = 2.5;
      context.beginPath();
      for (let x = 0; x <= width; x += 2) {
        const sum = active.reduce(function (value, tone) {
          return value + Math.sin((x / width) * Math.PI * 2 * tone.frequency) * tone.amplitude;
        }, 0);
        const divisor = 2.46;
        const y = height / 2 - (sum / divisor) * height * 0.35;
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
    });
    drawSpectrum = canvasRenderer(spectrumCanvas, function (context, width, height) {
      context.clearRect(0, 0, width, height);
      context.fillStyle = plotBackground;
      context.fillRect(0, 0, width, height);
      context.strokeStyle = plotAxis;
      context.beginPath();
      context.moveTo(28, height - 24);
      context.lineTo(width - 12, height - 24);
      context.stroke();
      inputs.forEach(function (input, index) {
        if (!input.checked) return;
        const x = 45 + (Number(input.value) / 8) * (width - 80);
        const barHeight = (height - 58) * amplitudes[index];
        context.fillStyle = colors[index];
        roundedRect(context, x - 8, height - 24 - barHeight, 16, barHeight, 5);
        context.fill();
        axisLabel(context, input.parentElement.textContent.trim(), x, height - 7);
      });
    });
    inputs.forEach(function (input) {
      listen(input, 'change', function () {
        drawWave();
        drawSpectrum();
      });
    });
  }

  function renderStackLesson() {
    stage.innerHTML =
      '<div class="stack-lab">' +
      '<canvas data-stack-canvas aria-label="Three-dimensional spectra rotated into a spectrogram"></canvas>' +
      '<label class="stack-rotation-control"><span>Side view</span><input type="range" min="0" max="1" step="0.01" value="0" data-stack-rotation aria-label="Rotate the stack of spectra"><span>Spectrogram</span></label>' +
      '</div>';

    const canvas = stage.querySelector('[data-stack-canvas]');
    const rotation = stage.querySelector('[data-stack-rotation]');

    function energyAt(time, frequency) {
      const formantOne = Math.exp(-Math.pow((frequency - (0.2 + time * 0.05)) / 0.055, 2));
      const formantTwo = Math.exp(-Math.pow((frequency - (0.62 - time * 0.12)) / 0.07, 2));
      const harmonic = 0.2 * (Math.sin(frequency * 118 + time * 8) + 1);
      return Math.min(1, 0.08 + formantOne * 0.72 + formantTwo * 0.62 + harmonic);
    }

    const redraw = canvasRenderer(canvas, function (context, width, height) {
      const progress = Number(rotation.value);
      context.clearRect(0, 0, width, height);
      context.fillStyle = plotBackground;
      context.fillRect(0, 0, width, height);
      const slices = 18;
      const bins = 38;
      const centerX = width * 0.5;
      const bottom = height - 42;
      const scaleX = Math.min(width * 0.34, 310);
      const scaleY = height * 0.72;
      const amplitudeScale = Math.min(width * 0.17, 120);
      const angle = ((1 - progress) * Math.PI) / 2;
      const meshOpacity = 1 - Math.max(0, (progress - 0.72) / 0.28);
      const imageOpacity = Math.max(0, (progress - 0.66) / 0.34);

      function project(time, frequency, amplitude) {
        const worldX = (time - 0.5) * 2;
        const worldZ = amplitude;
        const screenPlane =
          worldX * Math.cos(angle) - worldZ * Math.sin(angle) * (amplitudeScale / scaleX);
        const depth = worldX * Math.sin(angle) + worldZ * Math.cos(angle);
        return {
          x: centerX + screenPlane * scaleX,
          y: bottom - frequency * scaleY - depth * 20,
        };
      }

      function drawForeshortenedAxisLabel(text, x, y, projection) {
        context.save();
        context.translate(x, y);
        context.scale(Math.max(0.001, projection), 1);
        axisLabel(context, text, 0, 0);
        context.restore();
      }

      if (imageOpacity > 0) {
        context.save();
        context.globalAlpha = imageOpacity;
        const imageLeft = centerX - scaleX;
        const imageTop = bottom - scaleY;
        const cellWidth = (scaleX * 2) / slices;
        const cellHeight = scaleY / bins;
        for (let slice = 0; slice < slices; slice += 1) {
          for (let bin = 0; bin < bins; bin += 1) {
            const energy = energyAt(slice / (slices - 1), bin / (bins - 1));
            context.fillStyle = spectrogramColors[Math.round(energy * 255)];
            context.fillRect(
              imageLeft + slice * cellWidth,
              imageTop + (bins - 1 - bin) * cellHeight,
              cellWidth + 1,
              cellHeight + 1,
            );
          }
        }
        context.restore();
      }

      if (meshOpacity > 0) {
        context.save();
        context.strokeStyle = plotBlue;
        context.globalAlpha = 0.76 * meshOpacity;
        context.lineWidth = 1.7;
        for (let slice = 0; slice < slices; slice += 1) {
          const time = slice / (slices - 1);
          context.beginPath();
          for (let bin = 0; bin < bins; bin += 1) {
            const frequency = bin / (bins - 1);
            const point = project(time, frequency, energyAt(time, frequency));
            if (bin === 0) context.moveTo(point.x, point.y);
            else context.lineTo(point.x, point.y);
          }
          context.stroke();
        }
        context.strokeStyle = plotNavy;
        context.globalAlpha = 0.22 * meshOpacity;
        for (let bin = 0; bin < bins; bin += 5) {
          const frequency = bin / (bins - 1);
          context.beginPath();
          for (let slice = 0; slice < slices; slice += 1) {
            const time = slice / (slices - 1);
            const point = project(time, frequency, energyAt(time, frequency));
            if (slice === 0) context.moveTo(point.x, point.y);
            else context.lineTo(point.x, point.y);
          }
          context.stroke();
        }
        context.restore();
      }

      const timeProjection = Math.cos(angle);
      const amplitudeProjection = Math.sin(angle);
      const axisY = bottom + 29;
      drawForeshortenedAxisLabel('time →', centerX, axisY, timeProjection);
      drawForeshortenedAxisLabel(
        'amplitude →',
        centerX + scaleX * timeProjection,
        axisY,
        amplitudeProjection,
      );
      context.save();
      context.translate(18, height / 2);
      context.rotate(-Math.PI / 2);
      axisLabel(context, 'frequency →', 0, 0);
      context.restore();
      axisLabel(
        context,
        progress < 0.98 ? '' : 'Amplitude becomes darkness',
        width - 12,
        18,
        'right',
      );
    });

    listen(rotation, 'input', redraw);
  }

  function renderMelLesson() {
    stage.innerHTML =
      '<div class="mel-comparison">' +
      '<figure><figcaption><b>Narrowband</b><span>The same recording, analyzed with a long window</span></figcaption>' +
      '<div class="real-spectrogram-shell"><span class="real-spectrogram-y"><i>8 kHz</i><b>frequency</b><i>0 Hz</i></span><img loading="lazy" src="/blog/spectrograms/comparison/pronunciation-narrowband.webp" alt="Narrowband spectrogram of the phrase Can we check the pronunciation"><span class="real-spectrogram-x">time →</span></div>' +
      '</figure>' +
      '<figure><figcaption><b>Wideband</b><span>The same recording, analyzed with a short window</span></figcaption>' +
      '<div class="real-spectrogram-shell"><span class="real-spectrogram-y"><i>8 kHz</i><b>frequency</b><i>0 Hz</i></span><img loading="lazy" src="/blog/spectrograms/comparison/pronunciation-wideband.webp" alt="Wideband spectrogram of the phrase Can we check the pronunciation"><span class="real-spectrogram-x">time →</span></div>' +
      '</figure>' +
      '<figure class="log-mel-example"><figcaption><b>Log-mel</b><span>The same recording, with mel bands and a decibel scale</span></figcaption><div class="real-spectrogram-shell"><span class="real-spectrogram-y"><i>High</i><b>frequency</b><i>Low</i></span><img loading="lazy" src="/blog/spectrograms/spectrograms/pronunciation-04.webp" alt="Log-mel spectrogram of Can we check the pronunciation"><span class="real-spectrogram-x">time →</span></div><audio controls preload="none" src="/blog/spectrograms/spectrograms/pronunciation-04.mp3" aria-label="Listen to the phrase used in all three plots"></audio></figure>' +
      '</div>';
  }

  function renderFormantLesson() {
    // Offset closely spaced vowels so their buttons remain readable.
    const labelOffsets = { ɪ: -15, eɪ: 18, ʊ: -12, oʊ: 15 };
    const pointButtons = vowels
      .map(function (vowel) {
        const plotX = 100 - (((vowel.f2 - 700) / 1700) * 86 + 7);
        const plotY = ((vowel.f1 - 250) / 650) * 82 + 8;
        const offset = labelOffsets[vowel.symbol] ?? 0;
        return (
          '<button type="button" data-formant-vowel="' +
          vowel.symbol +
          '" style="--x:' +
          Math.max(5, Math.min(95, plotX)) +
          '%;--y:' +
          Math.max(5, Math.min(95, plotY)) +
          '%;--label-offset:' +
          offset +
          'px" aria-pressed="false" aria-label="Show formants for /' +
          vowel.symbol +
          '/ as in ' +
          vowel.example +
          '">' +
          vowel.symbol +
          '</button>'
        );
      })
      .join('');
    stage.innerHTML =
      '<div class="formant-lab">' +
      '<figure class="formant-observation"><figcaption class="formant-view-bar"><div role="group" aria-label="Formant view"><button type="button" data-formant-view="spectrum" aria-pressed="true">Spectrum</button><button type="button" data-formant-view="spectrogram" aria-pressed="false">Spectrogram</button></div><span data-formant-view-caption>Illustrative peaks</span></figcaption>' +
      '<canvas data-formant-spectrum aria-label="Illustrative vowel spectrum with labeled F1 and F2 peaks"></canvas>' +
      '<div class="formant-spectrogram" data-formant-spectrogram hidden><span class="real-spectrogram-y"><i>8 kHz</i><b>frequency</b><i>0 Hz</i></span><div class="formant-image-wrap"><img loading="lazy" data-formant-spectrogram-image src="' +
      soundImage(vowels[0].symbol) +
      '" alt="Spectrogram of /i/ as in fleece"><span class="formant-band is-f1" data-formant-band="f1"><b>F1</b></span><span class="formant-band is-f2" data-formant-band="f2"><b>F2</b></span></div><span class="real-spectrogram-x">time →</span></div>' +
      '</figure>' +
      '<div class="formant-vowel-plot">' +
      '<span class="formant-axis is-front">front / high F2</span><span class="formant-axis is-back">back / low F2</span>' +
      '<span class="formant-axis is-close">close<br>low F1</span><span class="formant-axis is-open">open<br>high F1</span>' +
      pointButtons +
      '</div>' +
      '</div>' +
      '<div class="formant-reading">' +
      '<div><span>Selected vowel</span><strong data-formant-symbol>/i/</strong><small data-formant-example>as in fleece</small></div>' +
      '<div><span>F1</span><strong data-formant-f1>280 Hz</strong><small>Higher F1 usually means a more open vowel.</small></div>' +
      '<div><span>F2</span><strong data-formant-f2>2230 Hz</strong><small>Higher F2 usually means a more front vowel.</small></div>' +
      '</div>';

    const canvas = stage.querySelector('[data-formant-spectrum]');
    const symbolOutput = stage.querySelector('[data-formant-symbol]');
    const exampleOutput = stage.querySelector('[data-formant-example]');
    const f1Output = stage.querySelector('[data-formant-f1]');
    const f2Output = stage.querySelector('[data-formant-f2]');
    const spectrogram = stage.querySelector('[data-formant-spectrogram]');
    const spectrogramImage = stage.querySelector('[data-formant-spectrogram-image]');
    const spectrumCaption = stage.querySelector('[data-formant-view-caption]');
    const f1Band = stage.querySelector('[data-formant-band="f1"]');
    const f2Band = stage.querySelector('[data-formant-band="f2"]');
    const f1Color = color('f1');
    const f2Color = color('f2');
    let selected = vowels[0];
    const redraw = canvasRenderer(canvas, function (context, width, height) {
      context.fillStyle = plotBackground;
      context.fillRect(0, 0, width, height);
      context.strokeStyle = plotAxis;
      context.beginPath();
      context.moveTo(30, 12);
      context.lineTo(30, height - 28);
      context.lineTo(width - 12, height - 28);
      context.stroke();
      context.strokeStyle = plotNavy;
      context.lineWidth = 4;
      context.beginPath();
      for (let x = 30; x < width - 10; x += 2) {
        const hz = ((x - 30) / (width - 42)) * 3000;
        const first = Math.exp(-Math.pow((hz - selected.f1) / 170, 2)) * 0.82;
        const second = Math.exp(-Math.pow((hz - selected.f2) / 250, 2)) * 0.72;
        const base = 0.08 + Math.sin(hz * 0.045) * 0.025;
        const y = height - 28 - (base + first + second) * (height - 50);
        if (x === 30) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
      [
        [selected.f1, 'F1', f1Color],
        [selected.f2, 'F2', f2Color],
      ].forEach(function (item) {
        const x = 30 + (item[0] / 3000) * (width - 42);
        context.strokeStyle = item[2];
        context.setLineDash([5, 5]);
        context.beginPath();
        context.moveTo(x, 18);
        context.lineTo(x, height - 28);
        context.stroke();
        context.setLineDash([]);
        context.fillStyle = item[2];
        context.font = '600 12px ' + plotFont;
        context.fillText(item[1], x + 5, 22);
      });
      axisLabel(context, 'frequency →', width / 2, height - 7);
    });

    function updateSelectedVowel(button) {
      symbolOutput.textContent = '/' + selected.symbol + '/';
      exampleOutput.textContent = 'as in ' + selected.example;
      f1Output.textContent = selected.f1 + ' Hz';
      f2Output.textContent = selected.f2 + ' Hz';
      spectrogramImage.src = soundImage(selected.symbol);
      spectrogramImage.alt = 'Spectrogram of /' + selected.symbol + '/ as in ' + selected.example;
      f1Band.style.setProperty('--y', 100 - (selected.f1 / 8000) * 100 + '%');
      f2Band.style.setProperty('--y', 100 - (selected.f2 / 8000) * 100 + '%');
      redraw();
      if (button) playPhoneme(selected.symbol, button);
    }

    stage.querySelectorAll('[data-formant-view]').forEach(function (button) {
      listen(button, 'click', function () {
        const showSpectrum = button.dataset.formantView === 'spectrum';
        canvas.hidden = !showSpectrum;
        spectrogram.hidden = showSpectrum;
        spectrumCaption.textContent = showSpectrum ? 'Illustrative peaks' : 'Bands across time';
        stage.querySelectorAll('[data-formant-view]').forEach(function (item) {
          item.setAttribute(
            'aria-pressed',
            String(item.dataset.formantView === button.dataset.formantView),
          );
        });
      });
    });

    stage.querySelectorAll('[data-formant-vowel]').forEach(function (button) {
      listen(button, 'click', function () {
        selected =
          vowels.find(function (vowel) {
            return vowel.symbol === button.dataset.formantVowel;
          }) || vowels[0];
        stage.querySelectorAll('[data-formant-vowel]').forEach(function (item) {
          item.classList.toggle('is-active', item === button);
          item.setAttribute('aria-pressed', String(item === button));
        });
        updateSelectedVowel(button);
      });
    });
    const firstVowel = stage.querySelector('[data-formant-vowel]');
    firstVowel.classList.add('is-active');
    firstVowel.setAttribute('aria-pressed', 'true');
    updateSelectedVowel();
  }

  const formantQuestions = [
    {
      symbol: 'i',
      vowel: '/i/ as in fleece',
      f1: 300,
      f2: 2250,
      choices: ['F1 ≈ 300, F2 ≈ 2250', 'F1 ≈ 750, F2 ≈ 1100', 'F1 ≈ 550, F2 ≈ 900'],
    },
    {
      symbol: 'æ',
      vowel: '/æ/ as in trap',
      f1: 820,
      f2: 1650,
      choices: ['F1 ≈ 350, F2 ≈ 900', 'F1 ≈ 820, F2 ≈ 1650', 'F1 ≈ 450, F2 ≈ 2200'],
    },
    {
      symbol: 'u',
      vowel: '/u/ as in goose',
      f1: 330,
      f2: 950,
      choices: ['F1 ≈ 700, F2 ≈ 1900', 'F1 ≈ 330, F2 ≈ 950', 'F1 ≈ 850, F2 ≈ 1400'],
    },
  ];

  function renderFormantQuiz() {
    stage.innerHTML =
      '<div class="formant-quiz">' +
      '<div class="formant-quiz-visual"><span class="real-spectrogram-y"><i>8 kHz</i><b>frequency</b><i>0 Hz</i></span><img loading="lazy" data-formant-quiz-image alt=""><span class="real-spectrogram-x">time →</span></div>' +
      '<div class="formant-quiz-copy"><span data-formant-question-number>Vowel 1 of 3</span><h4 data-formant-question-vowel></h4><p>Which pair best matches the centers of F1 and F2?</p><div data-formant-options></div><p data-formant-feedback aria-live="polite"></p></div>' +
      '</div>';
    let questionIndex = 0;
    const image = stage.querySelector('[data-formant-quiz-image]');
    const number = stage.querySelector('[data-formant-question-number]');
    const vowel = stage.querySelector('[data-formant-question-vowel]');
    const options = stage.querySelector('[data-formant-options]');
    const feedback = stage.querySelector('[data-formant-feedback]');

    function showQuestion() {
      const question = formantQuestions[questionIndex];
      number.textContent = 'Vowel ' + (questionIndex + 1) + ' of ' + formantQuestions.length;
      vowel.textContent = question.vowel;
      image.src = soundImage(question.symbol);
      image.alt = 'Real wideband spectrogram of ' + question.vowel;
      feedback.textContent = '';
      options.innerHTML = question.choices
        .map(function (choice, index) {
          return (
            '<button type="button" data-formant-choice="' + index + '">' + choice + '</button>'
          );
        })
        .join('');
      options.querySelectorAll('button').forEach(function (button) {
        listen(button, 'click', function () {
          const correct =
            button.textContent.includes('F1 ≈ ' + question.f1) &&
            button.textContent.includes('F2 ≈ ' + question.f2);
          options.querySelectorAll('button').forEach(function (item) {
            item.disabled = true;
            item.classList.toggle(
              'is-correct',
              item.textContent.includes('F1 ≈ ' + question.f1) &&
                item.textContent.includes('F2 ≈ ' + question.f2),
            );
          });
          button.classList.toggle('is-wrong', !correct);
          feedback.textContent = correct
            ? 'Correct. F1 is the lower of the two bands.'
            : 'Check the centers of the two lowest broad bands.';
          if (questionIndex < formantQuestions.length - 1) {
            const advance = document.createElement('button');
            advance.type = 'button';
            advance.className = 'formant-next-question';
            advance.textContent = 'Next vowel';
            feedback.append(' ', advance);
            advance.addEventListener(
              'click',
              function () {
                questionIndex += 1;
                showQuestion();
              },
              { once: true },
            );
          }
        });
      });
    }
    showQuestion();
  }

  const soundPatterns = {
    plosive: {
      title: 'Plosives',
      text: 'A stop blocks the air, leaving a quiet gap. When the air is released, it can make a brief burst.',
      details: [
        'At the start of a stressed syllable, /p/, /t/, and /k/ often release a puff of air called aspiration. The puff is usually smaller after /s/, as in spin.',
        'The vocal folds can keep vibrating during part of a /b/, /d/, or /ɡ/ closure. Look for a thin band at the bottom.',
        'Check the height of the burst and how the vowel bands move after it. Together those cues can tell you where the air was blocked.',
      ],
      examples: [
        ['p', '/p/ voiceless'],
        ['b', '/b/ voiced'],
        ['t', '/t/ voiceless'],
        ['d', '/d/ voiced'],
        ['k', '/k/ voiceless'],
        ['ɡ', '/ɡ/ voiced'],
      ],
    },
    fricative: {
      title: 'Fricatives',
      text: 'Air rushing through a narrow gap makes a hiss. Check where the darkest part of that noise sits on the frequency axis.',
      details: [
        'For voiced /v/, /ð/, /z/, and /ʒ/, you may see a thin low band or regular pulses alongside the noise.',
        'Compare the low band for a voiced sound with the same region for voiceless /f/, /θ/, /s/, or /ʃ/.',
        'The noise for /s/ often sits higher than for /ʃ/. The noise for /f/ and /θ/ usually looks fainter and more spread out.',
        'The noise for /h/ comes from air passing through the vocal folds. Its shape often follows the bands of the next vowel.',
      ],
      examples: [
        ['f', '/f/'],
        ['v', '/v/'],
        ['θ', '/θ/'],
        ['ð', '/ð/'],
        ['s', '/s/'],
        ['z', '/z/'],
        ['ʃ', '/ʃ/'],
        ['ʒ', '/ʒ/'],
        ['h', '/h/'],
      ],
    },
    nasal: {
      title: 'Nasals',
      text: 'Air flows through the nose in /m/, /n/, and /ŋ/. These sounds often leave a strong low band and weaker energy higher up.',
      details: [
        'Follow the low band from the vowel into the nasal. The higher vowel bands often become fainter at the boundary.',
        'Check how the neighboring vowel bands move. They can help distinguish /m/ at the lips, /n/ at the tongue tip, and /ŋ/ at the back of the tongue.',
      ],
      examples: [
        ['m', '/m/ bilabial'],
        ['n', '/n/ alveolar'],
        ['ŋ', '/ŋ/ velar'],
      ],
    },
    tap: {
      title: 'Tap / flap',
      text: 'In many North American pronunciations of water, the tongue briefly touches the ridge behind the upper teeth. This sound is a tap.',
      details: [
        'Look for a short gap or a drop in energy between the vowels.',
        'Because the contact is so brief, also check how the vowel bands move on either side.',
      ],
      examples: [['ɾ', '/ɾ/ in water']],
    },
    vowel: {
      title: 'Vowels',
      text: 'Find the broad bands where the vowel is strongest. Their heights help distinguish one vowel from another.',
      details: [
        'F1 is usually lower when the tongue is high.',
        'F2 is usually higher when the tongue is forward. When a vowel sounds like it includes an /ɹ/, its third formant, F3, is often lower.',
        'The bands are roughly level during a steady vowel. They may bend as the mouth starts to form a neighboring consonant.',
      ],
      examples: [
        ['i', '/i/ fleece'],
        ['ɪ', '/ɪ/ kit'],
        ['ɛ', '/ɛ/ dress'],
        ['æ', '/æ/ trap'],
        ['ɑ', '/ɑ/ palm'],
        ['ɔ', '/ɔ/ thought'],
        ['ʊ', '/ʊ/ foot'],
        ['u', '/u/ goose'],
        ['ə', '/ə/ about'],
        ['ʌ', '/ʌ/ strut'],
        ['ɜ˞', '/ɜ˞/ nurse'],
        ['ə˞', '/ə˞/ letter'],
      ],
    },
    diphthong: {
      title: 'Diphthongs',
      text: 'During a diphthong, the mouth moves between two vowel positions in one syllable. Its bands change height during that movement.',
      details: [
        'Find each band at the start of the vowel and follow it to the end.',
        'Compare which way F1 and F2 move. That can help distinguish vowels that start with bands at similar heights.',
      ],
      examples: [
        ['eɪ', '/eɪ/ face'],
        ['aɪ', '/aɪ/ price'],
        ['aʊ', '/aʊ/ mouth'],
        ['oʊ', '/oʊ/ goat'],
        ['ɔɪ', '/ɔɪ/ choice'],
      ],
    },
    approximant: {
      title: 'Approximants',
      text: 'For an approximant, the mouth narrows while air flows smoothly. The bands can look like a quieter part of the neighboring vowel.',
      details: [
        'For /w/ and /j/, follow the bands from the consonant into the vowel.',
        'For /ɹ/, the third band often drops toward the second. For /l/, look for a strong low band and weaker bands above it.',
      ],
      examples: [
        ['w', '/w/'],
        ['j', '/j/'],
        ['ɹ', '/ɹ/'],
        ['l', '/l/'],
      ],
    },
    affricate: {
      title: 'Affricates',
      text: 'An affricate starts with blocked airflow and releases into a hiss. Look for a gap, a burst, and then a stretch of noise.',
      details: [
        'The hiss after /tʃ/ can resemble /ʃ/. Check for the burst that comes first.',
        'For /dʒ/, check for a low band or regular pulses from voicing. The hiss is often shorter.',
      ],
      examples: [
        ['tʃ', '/tʃ/ voiceless'],
        ['dʒ', '/dʒ/ voiced'],
      ],
    },
  };
  const patternOrder = [
    'vowel',
    'diphthong',
    'plosive',
    'fricative',
    'affricate',
    'nasal',
    'approximant',
    'tap',
  ];

  function renderPatternLesson() {
    stage.innerHTML =
      '<div class="pattern-tabs" role="group" aria-label="Speech sound categories">' +
      patternOrder
        .map(function (key, index) {
          return (
            '<button type="button" data-pattern="' +
            key +
            '"' +
            (index === 0 ? ' aria-pressed="true"' : ' aria-pressed="false"') +
            '>' +
            soundPatterns[key].title +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      '<div class="pattern-unit">' +
      '<div class="real-spectrogram-shell pattern-spectrogram">' +
      '<div class="real-spectrogram-y"><span>high</span><b>frequency</b><span>low</span></div>' +
      '<img loading="lazy" data-pattern-image alt="">' +
      '<span class="real-spectrogram-x">time &#8594;</span>' +
      '</div>' +
      '<div class="pattern-copy"><span data-pattern-kicker>Real audio example</span><h4 data-pattern-title></h4>' +
      '<p data-pattern-text></p><ul data-pattern-details></ul>' +
      '<div class="pattern-example-buttons" data-pattern-examples aria-label="Choose and play a sound example"></div></div>' +
      '</div>' +
      '<div class="pattern-check">' +
      '<div class="pattern-check-heading"><span>Quick check</span><h4>Which fricative is shown?</h4></div>' +
      '<div class="pattern-check-body"><div class="real-spectrogram-shell pattern-quiz-spectrogram">' +
      '<div class="real-spectrogram-y"><span>high</span><b>frequency</b><span>low</span></div><img loading="lazy" src="' +
      soundImage('ʃ') +
      '" alt="Real wideband spectrogram of an unidentified fricative">' +
      '<span class="real-spectrogram-x">time &#8594;</span>' +
      '</div><div class="pattern-check-answers"><div data-pattern-quiz-options></div><p data-pattern-quiz-feedback aria-live="polite"></p></div></div>' +
      '</div>';
    const image = stage.querySelector('[data-pattern-image]');
    const title = stage.querySelector('[data-pattern-title]');
    const text = stage.querySelector('[data-pattern-text]');
    const details = stage.querySelector('[data-pattern-details]');
    const examples = stage.querySelector('[data-pattern-examples]');
    let active = patternOrder[0];

    function showPattern(key) {
      active = key;
      const pattern = soundPatterns[key];
      title.textContent = pattern.title;
      text.textContent = pattern.text;
      details.innerHTML = pattern.details
        .map(function (detail) {
          return '<li>' + detail + '</li>';
        })
        .join('');
      examples.innerHTML = pattern.examples
        .map(function (example, index) {
          return (
            '<button type="button" data-pattern-symbol="' +
            example[0] +
            '"' +
            (index === 0 ? ' aria-pressed="true"' : ' aria-pressed="false"') +
            '>' +
            example[1] +
            '</button>'
          );
        })
        .join('');
      image.src = soundImage(pattern.examples[0][0]);
      image.alt = 'Real wideband spectrogram of ' + pattern.examples[0][1];
      examples.querySelectorAll('button').forEach(function (button) {
        listen(button, 'click', function () {
          const symbol = button.dataset.patternSymbol;
          image.src = soundImage(symbol);
          image.alt = 'Real wideband spectrogram of ' + button.textContent;
          examples.querySelectorAll('button').forEach(function (item) {
            item.setAttribute('aria-pressed', String(item === button));
          });
          playPhoneme(symbol, button);
        });
      });
      stage.querySelectorAll('[data-pattern]').forEach(function (button) {
        const selected = button.dataset.pattern === key;
        button.setAttribute('aria-pressed', String(selected));
      });
    }
    stage.querySelectorAll('[data-pattern]').forEach(function (button) {
      listen(button, 'click', function () {
        showPattern(button.dataset.pattern);
      });
    });
    const quizOptions = stage.querySelector('[data-pattern-quiz-options]');
    const quizFeedback = stage.querySelector('[data-pattern-quiz-feedback]');
    quizOptions.innerHTML = [
      ['s', '/s/'],
      ['ʃ', '/ʃ/'],
      ['f', '/f/ or /θ/'],
      ['h', '/h/'],
    ]
      .map(function (option) {
        return (
          '<button type="button" data-pattern-answer="' + option[0] + '">' + option[1] + '</button>'
        );
      })
      .join('');
    quizOptions.querySelectorAll('button').forEach(function (button) {
      listen(button, 'click', function () {
        const correct = button.dataset.patternAnswer === 'ʃ';
        quizOptions.querySelectorAll('button').forEach(function (item) {
          item.disabled = true;
          item.classList.toggle('is-correct', item.dataset.patternAnswer === 'ʃ');
        });
        button.classList.toggle('is-correct', correct);
        button.classList.toggle('is-wrong', !correct);
        quizFeedback.textContent = correct
          ? 'Yes. Its concentrated noise is lower than /s/, but stronger than diffuse /f/ or /θ/.'
          : 'Compare the center of the noise: lower than /s/, but more concentrated than /f/, /θ/, or /h/.';
      });
    });
    showPattern(active);
  }

  function renderEndlessLesson() {
    if (!exercises.length) {
      stage.innerHTML = '<p class="spectrogram-empty">Practice assets are unavailable.</p>';
      return;
    }
    const exercise = exercises[endlessIndex % exercises.length];
    const candidates = exercise.candidates || [];
    stage.innerHTML =
      '<div class="spectrogram-lesson-heading">' +
      '<div><h3>Find “' +
      escapeHtml(exercise.answer) +
      '” in the spectrogram</h3>' +
      '<p>Choose the marked region where you think the word was said.</p></div>' +
      '</div>' +
      '<div class="endless-score"><span><b data-endless-correct>' +
      endlessCorrect +
      '</b> correct</span><span><b data-endless-attempts>' +
      endlessAttempts +
      '</b> attempts</span><span>Example ' +
      ((endlessIndex % exercises.length) + 1) +
      ' of ' +
      exercises.length +
      '</span></div>' +
      '<div class="endless-spectrogram">' +
      '<div class="spectrogram-frequency-axis"><span>high</span><span>frequency</span><span>low</span></div>' +
      '<div class="endless-image-wrap"><img loading="lazy" src="' +
      exercise.image +
      '" alt="Log-mel spectrogram with several selectable word regions">' +
      candidates
        .map(function (candidate, index) {
          return (
            '<button type="button" class="practice-region" data-practice-region="' +
            index +
            '" style="--start:' +
            candidate.start * 100 +
            '%;--width:' +
            (candidate.end - candidate.start) * 100 +
            '%" aria-label="Choose region ' +
            String.fromCharCode(65 + index) +
            '"><span>' +
            String.fromCharCode(65 + index) +
            '</span></button>'
          );
        })
        .join('') +
      '</div>' +
      '<span class="spectrogram-time-axis">time →</span>' +
      '</div>' +
      '<div class="endless-actions">' +
      '<button type="button" data-endless-hint>Reveal sentence</button>' +
      '<button type="button" data-endless-next>Another example</button>' +
      '<button type="button" data-endless-play hidden>Play sentence</button>' +
      '</div>' +
      '<p class="endless-hint" data-endless-hint-copy hidden><b>Sentence:</b> ' +
      escapeHtml(exercise.sentence) +
      '</p><p class="endless-feedback" data-endless-feedback aria-live="polite"></p>';

    const feedback = stage.querySelector('[data-endless-feedback]');
    const hintButton = stage.querySelector('[data-endless-hint]');
    const hint = stage.querySelector('[data-endless-hint-copy]');
    const another = stage.querySelector('[data-endless-next]');
    const play = stage.querySelector('[data-endless-play]');
    listen(play, 'click', function () {
      audio.src = exercise.audio;
      void audio.play().catch(() => setStatus('The sentence could not play. Try again.'));
    });

    listen(hintButton, 'click', function () {
      hint.hidden = false;
      hintButton.disabled = true;
      play.hidden = false;
    });
    stage.querySelectorAll('[data-practice-region]').forEach(function (button) {
      listen(button, 'click', function () {
        const candidate = candidates[Number(button.dataset.practiceRegion)];
        const correct = Boolean(candidate && candidate.correct);
        endlessAttempts += 1;
        if (correct) endlessCorrect += 1;
        stage.querySelector('[data-endless-correct]').textContent = endlessCorrect;
        stage.querySelector('[data-endless-attempts]').textContent = endlessAttempts;
        button.classList.add(correct ? 'is-correct' : 'is-wrong');
        feedback.className = 'endless-feedback ' + (correct ? 'is-correct' : 'is-wrong');
        feedback.innerHTML = correct
          ? '<b>Exactly.</b> That region contains “' + escapeHtml(exercise.answer) + '.”'
          : '<b>Not that region.</b> Compare its boundaries and internal cues with the target word.';
        if (correct) {
          stage.querySelectorAll('[data-practice-region]').forEach(function (item, index) {
            item.disabled = true;
            item.classList.toggle('is-correct', Boolean(candidates[index].correct));
          });
          play.hidden = false;
          play.focus({ preventScroll: true });
        }
      });
    });
    listen(another, 'click', function () {
      stopLesson();
      endlessIndex = (endlessIndex + 1) % exercises.length;
      renderEndlessLesson();
      const firstRegion = stage.querySelector('[data-practice-region]');
      if (firstRegion) firstRegion.focus({ preventScroll: true });
    });
  }

  const renderers = {
    ipa: renderIpaLesson,
    dialect: renderDialectLesson,
    pressure: renderPressureLesson,
    waveform: renderWaveLesson,
    spectrum: renderSpectrumLesson,
    spectrogram: renderStackLesson,
    'log-mel': renderMelLesson,
    formants: renderFormantLesson,
    'formant-practice': renderFormantQuiz,
    signatures: renderPatternLesson,
    'find-the-word': renderEndlessLesson,
  };

  renderers[lesson]();
  return function dispose() {
    stopLesson();
    audio.onended = null;
    stage.replaceChildren();
  };
}
