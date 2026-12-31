const PIANO_NOTES = [
  { semi: 0, label: 'C', key: 'z', black: false },
  { semi: 1, label: 'C#', key: 's', black: true },
  { semi: 2, label: 'D', key: 'x', black: false },
  { semi: 3, label: 'D#', key: 'd', black: true },
  { semi: 4, label: 'E', key: 'c', black: false },
  { semi: 5, label: 'F', key: 'v', black: false },
  { semi: 6, label: 'F#', key: 'g', black: true },
  { semi: 7, label: 'G', key: 'b', black: false },
  { semi: 8, label: 'G#', key: 'h', black: true },
  { semi: 9, label: 'A', key: 'n', black: false },
  { semi: 10, label: 'A#', key: 'j', black: true },
  { semi: 11, label: 'B', key: 'm', black: false },
  { semi: 12, label: 'C', key: 'q', black: false },
  { semi: 13, label: 'C#', key: '2', black: true },
  { semi: 14, label: 'D', key: 'w', black: false },
  { semi: 15, label: 'D#', key: '3', black: true },
  { semi: 16, label: 'E', key: 'e', black: false },
  { semi: 17, label: 'F', key: 'r', black: false },
  { semi: 18, label: 'F#', key: '5', black: true },
  { semi: 19, label: 'G', key: 't', black: false },
  { semi: 20, label: 'G#', key: '6', black: true },
  { semi: 21, label: 'A', key: 'y', black: false },
  { semi: 22, label: 'A#', key: '7', black: true },
  { semi: 23, label: 'B', key: 'u', black: false },
  { semi: 24, label: 'C', key: 'i', black: false }
];

const DRUM_PADS = [
  { id: 'kick', name: 'Kick', key: '1' },
  { id: 'snare', name: 'Snare', key: '2' },
  { id: 'hatClosed', name: 'Closed Hat', key: '3' },
  { id: 'hatOpen', name: 'Open Hat', key: '4' },
  { id: 'clap', name: 'Clap', key: '5' },
  { id: 'tomLow', name: 'Low Tom', key: '6' },
  { id: 'perc', name: 'Perc', key: '7' },
  { id: 'crash', name: 'Crash', key: '8' }
];

const BASS_NOTES = [
  { name: 'C2', freq: 65.41, key: 'a' },
  { name: 'D2', freq: 73.42, key: 's' },
  { name: 'E2', freq: 82.41, key: 'd' },
  { name: 'F2', freq: 87.31, key: 'f' },
  { name: 'G2', freq: 98.00, key: 'g' },
  { name: 'A2', freq: 110.00, key: 'h' },
  { name: 'B2', freq: 123.47, key: 'j' },
  { name: 'C3', freq: 130.81, key: 'k' }
];

function buildPiano() {
  const container = document.getElementById('pianoKeyboard');
  container.innerHTML = '';

  const whiteNotes = PIANO_NOTES.filter((n) => !n.black);
  const whiteCount = whiteNotes.length;

  const attachPianoDrag = (el, noteObj) => {
    el.draggable = true;
    el.addEventListener('dragstart', (e) => {
      const baseOctave = parseInt(document.getElementById('octaveSelect').value, 10);
      const preset = document.getElementById('pianoPreset').value;
      const midiNum = (baseOctave + 1) * 12 + noteObj.semi;
      const freq = 440 * Math.pow(2, (midiNum - 69) / 12);
      const octDisplay = baseOctave + Math.floor(noteObj.semi / 12);

      e.dataTransfer.setData('dragType', 'singleHit');
      e.dataTransfer.setData(
        'hitPayload',
        JSON.stringify({
          kind: 'piano',
          label: noteObj.label + octDisplay,
          freq,
          midi: midiNum,
          preset
        })
      );
    });
  };

  whiteNotes.forEach((n) => {
    const keyEl = document.createElement('div');
    keyEl.className = 'white-key';
    keyEl.dataset.key = n.key;
    const lbl = document.createElement('span');
    lbl.textContent = n.label;
    const keyHint = document.createElement('small');
    keyHint.textContent = n.key.toUpperCase();
    keyEl.appendChild(lbl);
    keyEl.appendChild(keyHint);
    keyEl.onmousedown = () => triggerPianoNote(n);
    attachPianoDrag(keyEl, n);
    container.appendChild(keyEl);
  });

  let whiteIdx = 0;
  PIANO_NOTES.forEach((n) => {
    if (!n.black) {
      whiteIdx++;
    } else {
      const blackEl = document.createElement('div');
      blackEl.className = 'black-key';
      blackEl.dataset.key = n.key;
      const leftPct = (whiteIdx / whiteCount) * 100 - 1.7;
      blackEl.style.left = leftPct + '%';
      const keyHint = document.createElement('small');
      keyHint.textContent = n.key.toUpperCase();
      blackEl.appendChild(keyHint);
      blackEl.onmousedown = (e) => {
        e.stopPropagation();
        triggerPianoNote(n);
      };
      attachPianoDrag(blackEl, n);
      container.appendChild(blackEl);
    }
  });
}

function triggerPianoNote(noteObj) {
  const baseOctave = parseInt(document.getElementById('octaveSelect').value, 10);
  const preset = document.getElementById('pianoPreset').value;
  const midiNum = (baseOctave + 1) * 12 + noteObj.semi;
  const freq = 440 * Math.pow(2, (midiNum - 69) / 12);

  engine.playKeyNote(freq, preset);
  flashElement('.piano-container [data-key="' + noteObj.key + '"]');

  if (isRecording && activeRecordClip && activeRecordClip.type === 'midi') {
    activeRecordClip.events.push({
      kind: 'piano',
      freq,
      midi: midiNum,
      preset,
      beatOffset: Math.max(0, currentBeat - activeRecordClip.startBeat)
    });
  }
}

function buildDrumPads() {
  const grid = document.getElementById('drumGrid');
  grid.innerHTML = '';
  DRUM_PADS.forEach((pad) => {
    const el = document.createElement('div');
    el.className = 'drum-pad';
    el.dataset.key = pad.key;
    el.draggable = true;

    const title = document.createElement('strong');
    title.textContent = pad.name;
    const hint = document.createElement('span');
    hint.textContent = 'Key [' + pad.key + '] • Drag';
    el.appendChild(title);
    el.appendChild(hint);

    el.onmousedown = () => triggerDrumPad(pad);
    el.addEventListener('dragstart', (e) => {
      const kit = document.getElementById('drumKitSelect').value;
      e.dataTransfer.setData('dragType', 'singleHit');
      e.dataTransfer.setData(
        'hitPayload',
        JSON.stringify({
          kind: 'drum',
          label: pad.name,
          padId: pad.id,
          kit,
          midi: 48
        })
      );
    });

    grid.appendChild(el);
  });
}

function triggerDrumPad(pad) {
  const kit = document.getElementById('drumKitSelect').value;
  engine.playDrum(pad.id, kit);
  flashElement('.drum-pad[data-key="' + pad.key + '"]');

  if (isRecording && activeRecordClip && activeRecordClip.type === 'midi') {
    activeRecordClip.events.push({
      kind: 'drum',
      padId: pad.id,
      kit,
      midi: 48,
      beatOffset: Math.max(0, currentBeat - activeRecordClip.startBeat)
    });
  }
}

function buildBassKeys() {
  const container = document.getElementById('bassKeyboard');
  container.innerHTML = '';
  BASS_NOTES.forEach((b) => {
    const el = document.createElement('div');
    el.className = 'bass-key';
    el.dataset.key = b.key;
    el.draggable = true;

    const title = document.createElement('strong');
    title.textContent = b.name;
    const hint = document.createElement('span');
    hint.textContent = '[' + b.key.toUpperCase() + '] • Drag';
    el.appendChild(title);
    el.appendChild(hint);

    el.onmousedown = () => triggerBassNote(b);
    el.addEventListener('dragstart', (e) => {
      const preset = document.getElementById('bassPreset').value;
      e.dataTransfer.setData('dragType', 'singleHit');
      e.dataTransfer.setData(
        'hitPayload',
        JSON.stringify({
          kind: 'bass',
          label: b.name,
          freq: b.freq,
          preset,
          midi: 40
        })
      );
    });

    container.appendChild(el);
  });
}

function triggerBassNote(bassObj) {
  const preset = document.getElementById('bassPreset').value;
  engine.playBassNote(bassObj.freq, preset);
  flashElement('.bass-key[data-key="' + bassObj.key + '"]');

  if (isRecording && activeRecordClip && activeRecordClip.type === 'midi') {
    activeRecordClip.events.push({
      kind: 'bass',
      freq: bassObj.freq,
      preset,
      midi: 40,
      beatOffset: Math.max(0, currentBeat - activeRecordClip.startBeat)
    });
  }
}

function flashElement(selector) {
  const el = document.querySelector(selector);
  if (!el) return;
  el.classList.add('active');
  setTimeout(() => el.classList.remove('active'), 130);
}

function bindVocalFxControls() {
  document.getElementById('armMicBtn').onclick = async (e) => {
    const ok = await engine.enableMicrophone();
    if (ok) {
      e.target.textContent = 'Microphone Active';
      e.target.classList.add('active');
    } else {
      alert('Microphone permission was blocked by your browser.');
    }
  };

  const sliders = [
    { id: 'fxPitch', key: 'pitch', label: 'valPitch', suffix: ' st' },
    { id: 'fxWarmth', key: 'warmth', label: 'valWarmth', suffix: ' dB' },
    { id: 'fxClarity', key: 'clarity', label: 'valClarity', suffix: ' dB' },
    { id: 'fxComp', key: 'comp', label: 'valComp', suffix: '%' },
    { id: 'fxReverb', key: 'reverb', label: 'valReverb', suffix: '%' },
    { id: 'fxDelay', key: 'delay', label: 'valDelay', suffix: '%' }
  ];

  sliders.forEach((s) => {
    const input = document.getElementById(s.id);
    input.oninput = () => {
      const val = parseFloat(input.value);
      document.getElementById(s.label).textContent = val + s.suffix;
      const found = findSelectedClip();
      if (found && found.clip.type === 'vocal') {
        found.clip.fx[s.key] = val;
      }
    };
  });
}

function syncVocalFxUiWithSelectedClip() {
  const found = findSelectedClip();
  const info = document.getElementById('vocalClipInfo');
  if (!found || found.clip.type !== 'vocal') {
    info.textContent = 'Click any pink vocal clip on the timeline to tweak its voice effects.';
    return;
  }
  const fx = found.clip.fx;
  info.textContent = 'Editing FX for: "' + found.clip.name + '"';

  document.getElementById('fxPitch').value = fx.pitch;
  document.getElementById('valPitch').textContent = fx.pitch + ' st';
  document.getElementById('fxWarmth').value = fx.warmth;
  document.getElementById('valWarmth').textContent = fx.warmth + ' dB';
  document.getElementById('fxClarity').value = fx.clarity;
  document.getElementById('valClarity').textContent = fx.clarity + ' dB';
  document.getElementById('fxComp').value = fx.comp;
  document.getElementById('valComp').textContent = fx.comp + '%';
  document.getElementById('fxReverb').value = fx.reverb;
  document.getElementById('valReverb').textContent = fx.reverb + '%';
  document.getElementById('fxDelay').value = fx.delay;
  document.getElementById('valDelay').textContent = fx.delay + '%';
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;

  if (e.code === 'Space') {
    e.preventDefault();
    document.getElementById('playBtn').click();
    return;
  }

  const key = e.key.toLowerCase();
  const activeTab = document.querySelector('.dock-tab.active').dataset.tab;

  if (activeTab === 'piano') {
    const note = PIANO_NOTES.find((n) => n.key === key);
    if (note) triggerPianoNote(note);
  } else if (activeTab === 'drums') {
    const pad = DRUM_PADS.find((p) => p.key === key);
    if (pad) triggerDrumPad(pad);
  } else if (activeTab === 'bass') {
    const bass = BASS_NOTES.find((b) => b.key === key);
    if (bass) triggerBassNote(bass);
  }
});

// START STUDIO
buildLoopLibrary();
buildRuler();
renderTracks();
buildPiano();
buildDrumPads();
buildBassKeys();
bindTransportAndTools();
bindVocalFxControls();
requestAnimationFrame(mainLoop);
