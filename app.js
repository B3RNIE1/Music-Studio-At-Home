const engine = new StudioAudioEngine();

// STUDIO STATE
const PIXELS_PER_BEAT = 44;
const TOTAL_BARS = 16;
const BEATS_PER_BAR = 4;
const TOTAL_BEATS = TOTAL_BARS * BEATS_PER_BAR;

let bpm = 115;
let isPlaying = false;
let isRecording = false;
let countInActive = false;
let loopEnabled = true;
let metronomeEnabled = false;
let snapEnabled = true;

let currentBeat = 0;
let lastFrameTime = null;
let lastScheduledStep = -1;
let activeAudioNodes = [];

let selectedTrackId = 'track-1';
let selectedClipId = null;
let activeRecordClip = null;

// DEFAULT TRACKS
let tracks = [
  { id: 'track-1', name: '1. Keys & Lead', volume: 0.85, muted: false, solo: false, clips: [] },
  { id: 'track-2', name: '2. Drums & Beats', volume: 0.9, muted: false, solo: false, clips: [] },
  { id: 'track-3', name: '3. Bassline', volume: 0.85, muted: false, solo: false, clips: [] },
  { id: 'track-4', name: '4. Lead Vocals', volume: 0.95, muted: false, solo: false, clips: [] }
];

// BUILT-IN BEAT LOOPS (16 sixteenth-note steps = 4 beats / 1 bar)
const BUILT_IN_LOOPS = [
  {
    name: 'Modern Trap Bounce',
    style: 'Modern • 1 Bar',
    kit: 'modern',
    loopLengthBeats: 4,
    pattern: {
      0: ['kick', 'hatClosed'], 2: ['hatClosed'], 3: ['hatClosed'], 4: ['snare', 'hatClosed'],
      6: ['hatClosed'], 7: ['kick'], 8: ['hatClosed'], 10: ['kick', 'hatClosed'],
      11: ['hatClosed'], 12: ['snare', 'clap', 'hatClosed'], 14: ['hatClosed'], 15: ['hatOpen']
    }
  },
  {
    name: 'Classic Rock / Pop Groove',
    style: 'Classic • 1 Bar',
    kit: 'classic',
    loopLengthBeats: 4,
    pattern: {
      0: ['kick', 'hatClosed'], 2: ['hatClosed'], 4: ['snare', 'hatClosed'], 6: ['hatClosed'],
      8: ['kick', 'hatClosed'], 10: ['kick', 'hatClosed'], 12: ['snare', 'hatClosed'], 14: ['hatOpen']
    }
  },
  {
    name: 'Lo-Fi Chill Boom-Bap',
    style: 'Classic • 1 Bar',
    kit: 'classic',
    loopLengthBeats: 4,
    pattern: {
      0: ['kick', 'hatClosed'], 3: ['hatClosed'], 4: ['snare', 'hatClosed'], 7: ['kick'],
      8: ['hatClosed'], 10: ['kick'], 12: ['snare', 'hatClosed'], 14: ['hatClosed']
    }
  },
  {
    name: 'Four-on-the-Floor Club',
    style: 'Modern • 1 Bar',
    kit: 'modern',
    loopLengthBeats: 4,
    pattern: {
      0: ['kick'], 2: ['hatOpen'], 4: ['kick', 'clap'], 6: ['hatOpen'],
      8: ['kick'], 10: ['hatOpen'], 12: ['kick', 'clap'], 14: ['hatOpen']
    }
  }
];

// KEYBOARD MAPPINGS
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

// INITIALIZATION
function initUI() {
  buildLoopLibrary();
  buildRuler();
  renderTracks();
  buildPiano();
  buildDrumPads();
  buildBassKeys();
  bindTransportAndTools();
  bindVocalFxControls();
  requestAnimationFrame(mainLoop);
}

// SIDEBAR BEAT LOOPS
function buildLoopLibrary() {
  const list = document.getElementById('loopLibrary');
  list.innerHTML = '';
  BUILT_IN_LOOPS.forEach((loop, idx) => {
    const item = document.createElement('div');
    item.className = 'loop-item';
    item.draggable = true;

    const meta = document.createElement('div');
    meta.className = 'loop-meta';
    const title = document.createElement('strong');
    title.textContent = loop.name;
    const sub = document.createElement('span');
    sub.textContent = loop.style;
    meta.appendChild(title);
    meta.appendChild(sub);

    const prevBtn = document.createElement('button');
    prevBtn.className = 'preview-loop-btn';
    prevBtn.textContent = '▶';
    prevBtn.onclick = (e) => {
      e.stopPropagation();
      previewBeatLoop(loop);
    };

    item.appendChild(meta);
    item.appendChild(prevBtn);

    item.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('loopIndex', String(idx));
    });

    list.appendChild(item);
  });
}

function previewBeatLoop(loop) {
  engine.init();
  const stepSec = 60 / bpm / 4;
  for (let s = 0; s < 16; s++) {
    const hits = loop.pattern[s];
    if (hits) {
      hits.forEach((padId) => {
        engine.playDrum(padId, loop.kit, null, engine.ctx.currentTime + s * stepSec);
      });
    }
  }
}

// TIMELINE RULER & TRACKS
function buildRuler() {
  const ruler = document.getElementById('timelineRuler');
  const totalWidth = TOTAL_BEATS * PIXELS_PER_BEAT;
  ruler.style.width = totalWidth + 'px';
  ruler.innerHTML = '';

  for (let bar = 0; bar < TOTAL_BARS; bar++) {
    const marker = document.createElement('div');
    marker.className = 'bar-marker';
    marker.style.left = (bar * BEATS_PER_BAR * PIXELS_PER_BEAT) + 'px';
    marker.style.width = (BEATS_PER_BAR * PIXELS_PER_BEAT) + 'px';
    marker.textContent = 'Bar ' + (bar + 1);
    ruler.appendChild(marker);
  }

  ruler.onclick = (e) => {
    const rect = ruler.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    let beat = clickX / PIXELS_PER_BEAT;
    if (snapEnabled) beat = Math.round(beat);
    setPlayheadBeat(Math.max(0, Math.min(TOTAL_BEATS, beat)));
  };
}

function renderTracks() {
  const wrapper = document.getElementById('tracksWrapper');
  const playhead = document.getElementById('playhead');
  wrapper.innerHTML = '';
  wrapper.appendChild(playhead);

  const laneWidth = TOTAL_BEATS * PIXELS_PER_BEAT;

  tracks.forEach((track) => {
    const row = document.createElement('div');
    row.className = 'track-row' + (track.id === selectedTrackId ? ' selected' : '');

    // Left Track Controls
    const controls = document.createElement('div');
    controls.className = 'track-controls';

    const topRow = document.createElement('div');
    topRow.className = 'track-top';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'track-name';
    nameSpan.textContent = track.name;

    const btnGroup = document.createElement('div');
    btnGroup.className = 'track-btns';

    const muteBtn = document.createElement('button');
    muteBtn.className = 'mini-btn mute' + (track.muted ? ' active' : '');
    muteBtn.textContent = 'M';
    muteBtn.onclick = (e) => {
      e.stopPropagation();
      track.muted = !track.muted;
      renderTracks();
    };

    const soloBtn = document.createElement('button');
    soloBtn.className = 'mini-btn solo' + (track.solo ? ' active' : '');
    soloBtn.textContent = 'S';
    soloBtn.onclick = (e) => {
      e.stopPropagation();
      track.solo = !track.solo;
      renderTracks();
    };

    btnGroup.appendChild(muteBtn);
    btnGroup.appendChild(soloBtn);
    topRow.appendChild(nameSpan);
    topRow.appendChild(btnGroup);

    const sliderRow = document.createElement('div');
    sliderRow.className = 'track-sliders';
    const volLabel = document.createElement('span');
    volLabel.textContent = 'Vol';
    const volInput = document.createElement('input');
    volInput.type = 'range';
    volInput.min = '0';
    volInput.max = '1';
    volInput.step = '0.02';
    volInput.value = String(track.volume);
    volInput.onclick = (e) => e.stopPropagation();
    volInput.oninput = (e) => {
      e.stopPropagation();
      track.volume = parseFloat(e.target.value);
    };

    sliderRow.appendChild(volLabel);
    sliderRow.appendChild(volInput);
    controls.appendChild(topRow);
    controls.appendChild(sliderRow);

    controls.onclick = () => {
      selectedTrackId = track.id;
      renderTracks();
    };

    // Right Timeline Lane
    const lane = document.createElement('div');
    lane.className = 'track-lane';
    lane.style.width = laneWidth + 'px';
    lane.style.backgroundSize = PIXELS_PER_BEAT + 'px 100%';

    // Drag-and-drop beat loops onto lane
    lane.ondragover = (e) => e.preventDefault();
    lane.ondrop = (e) => {
      e.preventDefault();
      const loopIdx = e.dataTransfer.getData('loopIndex');
      if (loopIdx !== '') {
        const rect = lane.getBoundingClientRect();
        let dropBeat = (e.clientX - rect.left) / PIXELS_PER_BEAT;
        if (snapEnabled) dropBeat = Math.round(dropBeat);
        const loopTemplate = BUILT_IN_LOOPS[parseInt(loopIdx, 10)];
        const newClip = {
          id: 'clip-' + Date.now() + Math.random().toString(36).slice(2, 6),
          type: 'loop',
          name: loopTemplate.name,
          kit: loopTemplate.kit,
          loopLengthBeats: loopTemplate.loopLengthBeats,
          pattern: JSON.parse(JSON.stringify(loopTemplate.pattern)),
          startBeat: Math.max(0, dropBeat),
          durationBeats: 4
        };
        track.clips.push(newClip);
        selectedTrackId = track.id;
        selectedClipId = newClip.id;
        renderTracks();
      }
    };

    track.clips.forEach((clip) => {
      const clipEl = createClipElement(track, clip);
      lane.appendChild(clipEl);
    });

    row.appendChild(controls);
    row.appendChild(lane);
    wrapper.appendChild(row);
  });
}

function createClipElement(track, clip) {
  const el = document.createElement('div');
  el.className = 'clip ' + clip.type + (clip.id === selectedClipId ? ' selected' : '');
  el.style.left = (clip.startBeat * PIXELS_PER_BEAT) + 'px';
  el.style.width = (Math.max(0.5, clip.durationBeats) * PIXELS_PER_BEAT) + 'px';

  const leftTrim = document.createElement('div');
  leftTrim.className = 'trim-handle left';

  const title = document.createElement('div');
  title.className = 'clip-title';
  title.textContent = clip.name;

  const canvas = document.createElement('canvas');

  const rightTrim = document.createElement('div');
  rightTrim.className = 'trim-handle right';

  el.appendChild(leftTrim);
  el.appendChild(title);
  el.appendChild(canvas);
  el.appendChild(rightTrim);

  requestAnimationFrame(() => drawClipVisuals(canvas, clip));

  el.onmousedown = (e) => {
    e.stopPropagation();
    selectedTrackId = track.id;
    selectedClipId = clip.id;
    syncVocalFxUiWithSelectedClip();

    const startX = e.clientX;
    const origStart = clip.startBeat;
    const origDur = clip.durationBeats;
    const origTrimStart = clip.trimStartBeats || 0;

    const isLeftTrim = e.target.classList.contains('left');
    const isRightTrim = e.target.classList.contains('right');

    const onMouseMove = (moveEv) => {
      const deltaBeats = (moveEv.clientX - startX) / PIXELS_PER_BEAT;
      if (isRightTrim) {
        let newDur = origDur + deltaBeats;
        if (snapEnabled) newDur = Math.round(newDur * 2) / 2;
        clip.durationBeats = Math.max(0.5, Math.min(TOTAL_BEATS - clip.startBeat, newDur));
      } else if (isLeftTrim) {
        let shift = deltaBeats;
        if (snapEnabled) shift = Math.round(shift * 2) / 2;
        shift = Math.max(-origStart, Math.min(origDur - 0.5, shift));
        clip.startBeat = origStart + shift;
        clip.durationBeats = origDur - shift;
        if (clip.type === 'vocal') {
          clip.trimStartBeats = Math.max(0, origTrimStart + shift);
        }
      } else {
        let newStart = origStart + deltaBeats;
        if (snapEnabled) newStart = Math.round(newStart * 2) / 2;
        clip.startBeat = Math.max(0, Math.min(TOTAL_BEATS - clip.durationBeats, newStart));
      }
      el.style.left = (clip.startBeat * PIXELS_PER_BEAT) + 'px';
      el.style.width = (clip.durationBeats * PIXELS_PER_BEAT) + 'px';
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      renderTracks();
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  return el;
}

function drawClipVisuals(canvas, clip) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = (canvas.width = canvas.offsetWidth || 120);
  const h = (canvas.height = canvas.offsetHeight || 56);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';

  if (clip.type === 'vocal' && clip.audioBuffer) {
    const data = clip.audioBuffer.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / w));
    for (let x = 0; x < w; x++) {
      let peak = 0;
      for (let i = 0; i < step; i++) {
        const val = Math.abs(data[x * step + i] || 0);
        if (val > peak) peak = val;
      }
      const barH = Math.max(2, peak * h * 0.9);
      ctx.fillRect(x, (h - barH) / 2, 1.5, barH);
    }
  } else if (clip.type === 'midi') {
    clip.events.forEach((ev) => {
      const x = (ev.beatOffset / Math.max(0.5, clip.durationBeats)) * w;
      const y = h - (((ev.midi || 60) - 36) / 48) * h;
      ctx.fillRect(x, Math.max(4, Math.min(h - 8, y)), 8, 4);
    });
  } else if (clip.type === 'loop') {
    for (let x = 4; x < w; x += 10) {
      const barH = (x % 20 === 4) ? h * 0.65 : h * 0.35;
      ctx.fillRect(x, (h - barH) / 2, 4, barH);
    }
  }
}

// PLAYBACK & RECORDING SCHEDULER
function setPlayheadBeat(beat) {
  currentBeat = beat;
  const playhead = document.getElementById('playhead');
  playhead.style.left = (210 + currentBeat * PIXELS_PER_BEAT) + 'px';

  const bar = Math.floor(currentBeat / 4) + 1;
  const beatInBar = Math.floor(currentBeat % 4) + 1;
  const sixteenth = Math.floor((currentBeat % 1) * 4) + 1;
  document.getElementById('timeDisplay').textContent =
    String(bar).padStart(2, '0') + ':' + String(beatInBar).padStart(2, '0') + ':' + sixteenth;
}

function mainLoop(timestamp) {
  if (lastFrameTime !== null && (isPlaying || isRecording) && !countInActive) {
    const dtSec = (timestamp - lastFrameTime) / 1000;
    const beatsElapsed = dtSec * (bpm / 60);
    const prevBeat = currentBeat;
    let nextBeat = currentBeat + beatsElapsed;

    scheduleStepAudio(prevBeat, nextBeat);

    if (activeRecordClip) {
      activeRecordClip.durationBeats = Math.max(0.5, nextBeat - activeRecordClip.startBeat);
    }

    if (nextBeat >= TOTAL_BEATS) {
      if (loopEnabled && !isRecording) {
        nextBeat = 0;
        lastScheduledStep = -1;
        stopAllActiveVocalNodes();
      } else {
        stopPlaybackAndRecording();
        nextBeat = 0;
      }
    }

    setPlayheadBeat(nextBeat);
  }

  const meter = document.getElementById('micMeter');
  if (meter) meter.style.width = engine.getMicLevel() + '%';

  lastFrameTime = timestamp;
  requestAnimationFrame(mainLoop);
}

function scheduleStepAudio(prevBeat, nextBeat) {
  const currStep = Math.floor(nextBeat * 4);
  if (currStep === lastScheduledStep) return;
  lastScheduledStep = currStep;

  if (metronomeEnabled && currStep % 4 === 0) {
    engine.playClick(currStep % 16 === 0);
  }

  const hasSolo = tracks.some((t) => t.solo);
  const secPerBeat = 60 / bpm;

  tracks.forEach((track) => {
    if (track.muted) return;
    if (hasSolo && !track.solo) return;

    track.clips.forEach((clip) => {
      if (clip === activeRecordClip) return;

      const clipEnd = clip.startBeat + clip.durationBeats;
      if (nextBeat < clip.startBeat || nextBeat >= clipEnd) return;

      const beatInsideClip = nextBeat - clip.startBeat;
      const stepInsideClip = Math.floor(beatInsideClip * 4);

      if (clip.type === 'loop') {
        const patternStep = stepInsideClip % 16;
        const hits = clip.pattern[patternStep];
        if (hits) {
          hits.forEach((padId) => {
            const gainNode = engine.ctx.createGain();
            gainNode.gain.value = track.volume;
            gainNode.connect(engine.masterGain);
            engine.playDrum(padId, clip.kit || 'modern', gainNode);
          });
        }
      } else if (clip.type === 'midi') {
        clip.events.forEach((ev) => {
          const evStep = Math.round(ev.beatOffset * 4);
          if (evStep === stepInsideClip) {
            const gainNode = engine.ctx.createGain();
            gainNode.gain.value = track.volume;
            gainNode.connect(engine.masterGain);
            if (ev.kind === 'piano') engine.playKeyNote(ev.freq, ev.preset, 0.65, gainNode);
            if (ev.kind === 'bass') engine.playBassNote(ev.freq, ev.preset, 0.65, gainNode);
            if (ev.kind === 'drum') engine.playDrum(ev.padId, ev.kit, gainNode);
          }
        });
      } else if (clip.type === 'vocal' && clip.audioBuffer && !clip._playingNow) {
        clip._playingNow = true;
        const gainNode = engine.ctx.createGain();
        gainNode.gain.value = track.volume;
        gainNode.connect(engine.masterGain);

        const trimOffsetSec = ((clip.trimStartBeats || 0) + beatInsideClip) * secPerBeat;
        const remainingDurSec = (clip.durationBeats - beatInsideClip) * secPerBeat;
        const src = engine.playVocalBuffer(
          clip.audioBuffer,
          clip.fx || {},
          trimOffsetSec,
          remainingDurSec,
          gainNode
        );
        src.onended = () => {
          clip._playingNow = false;
        };
        activeAudioNodes.push({ src, clip });
      }
    });
  });
}

function stopAllActiveVocalNodes() {
  activeAudioNodes.forEach(({ src, clip }) => {
    try { src.stop(); } catch (_) {}
    clip._playingNow = false;
  });
  activeAudioNodes = [];
}

// TRANSPORT & EDITING CONTROLS
function bindTransportAndTools() {
  const playBtn = document.getElementById('playBtn');
  const recordBtn = document.getElementById('recordBtn');

  playBtn.onclick = () => {
    engine.init();
    if (isPlaying || isRecording) {
      stopPlaybackAndRecording();
    } else {
      isPlaying = true;
      lastScheduledStep = -1;
      playBtn.classList.add('active');
      playBtn.innerHTML = '&#9646;&#9646; Pause';
    }
  };

  recordBtn.onclick = async () => {
    engine.init();
    if (isRecording || countInActive) {
      stopPlaybackAndRecording();
      return;
    }

    const activeTab = document.querySelector('.dock-tab.active').dataset.tab;
    const isVocalTab = activeTab === 'vocal';

    if (isVocalTab) {
      const micReady = await engine.enableMicrophone();
      if (!micReady) {
        alert('Please allow microphone access in your browser to record vocals.');
        return;
      }
    }

    countInActive = true;
    recordBtn.classList.add('active');
    const banner = document.getElementById('statusBanner');
    const beatMs = (60 / bpm) * 1000;

    for (let i = 0; i < 4; i++) {
      if (!countInActive) return;
      banner.textContent = 'Count-in: ' + (i + 1) + ' / 4...';
      engine.playClick(i === 0);
      await new Promise((r) => setTimeout(r, beatMs));
    }

    if (!countInActive) return;
    countInActive = false;
    isRecording = true;
    isPlaying = true;
    lastScheduledStep = -1;
    playBtn.classList.add('active');
    playBtn.innerHTML = '&#9646;&#9646; Pause';

    const targetTrack = tracks.find((t) => t.id === selectedTrackId) || tracks[0];

    if (isVocalTab) {
      banner.textContent = 'Recording Microphone Vocals... Press Rec or Space to stop.';
      engine.startMicCapture();
      activeRecordClip = {
        id: 'clip-' + Date.now(),
        type: 'vocal',
        name: 'Vocal Take',
        startBeat: currentBeat,
        durationBeats: 0.5,
        trimStartBeats: 0,
        audioBuffer: null,
        fx: { pitch: 0, warmth: 0, clarity: 2, comp: 50, reverb: 20, delay: 10 }
      };
      targetTrack.clips.push(activeRecordClip);
    } else {
      banner.textContent = 'Recording Live Instrument... Play keys or pads!';
      activeRecordClip = {
        id: 'clip-' + Date.now(),
        type: 'midi',
        name: activeTab.toUpperCase() + ' Take',
        startBeat: currentBeat,
        durationBeats: 0.5,
        events: []
      };
      targetTrack.clips.push(activeRecordClip);
    }
    selectedClipId = activeRecordClip.id;
    renderTracks();
  };

  document.getElementById('rewindBtn').onclick = () => {
    stopAllActiveVocalNodes();
    lastScheduledStep = -1;
    setPlayheadBeat(0);
  };

  document.getElementById('loopBtn').onclick = (e) => {
    loopEnabled = !loopEnabled;
    e.target.classList.toggle('active', loopEnabled);
  };

  document.getElementById('metronomeBtn').onclick = (e) => {
    metronomeEnabled = !metronomeEnabled;
    e.target.classList.toggle('active', metronomeEnabled);
  };

  document.getElementById('bpmInput').onchange = (e) => {
    bpm = Math.max(60, Math.min(200, parseInt(e.target.value, 10) || 115));
    e.target.value = bpm;
  };

  document.getElementById('snapToggle').onchange = (e) => {
    snapEnabled = e.target.checked;
  };

  // Dock Tabs
  document.querySelectorAll('.dock-tab').forEach((tab) => {
    tab.onclick = () => {
      document.querySelectorAll('.dock-tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.dock-panel').forEach((p) => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('panel-' + tab.dataset.tab).classList.add('active');
    };
  });

  // Timeline Editing Tools
  document.getElementById('splitClipBtn').onclick = () => {
    const found = findSelectedClip();
    if (!found) return;
    const { track, clip } = found;
    if (currentBeat <= clip.startBeat + 0.25 || currentBeat >= clip.startBeat + clip.durationBeats - 0.25) {
      return;
    }
    const firstDur = currentBeat - clip.startBeat;
    const secondDur = clip.durationBeats - firstDur;

    const clone = JSON.parse(JSON.stringify(clip));
    clone.id = 'clip-' + Date.now();
    clone.startBeat = currentBeat;
    clone.durationBeats = secondDur;

    if (clip.type === 'vocal') {
      clone.audioBuffer = clip.audioBuffer;
      clone.trimStartBeats = (clip.trimStartBeats || 0) + firstDur;
    } else if (clip.type === 'midi') {
      clone.events = clip.events
        .filter((ev) => ev.beatOffset >= firstDur)
        .map((ev) => ({ ...ev, beatOffset: ev.beatOffset - firstDur }));
      clip.events = clip.events.filter((ev) => ev.beatOffset < firstDur);
    }

    clip.durationBeats = firstDur;
    track.clips.push(clone);
    selectedClipId = clone.id;
    renderTracks();
  };

  document.getElementById('duplicateClipBtn').onclick = () => {
    const found = findSelectedClip();
    if (!found) return;
    const { track, clip } = found;
    const copy = JSON.parse(JSON.stringify(clip));
    copy.id = 'clip-' + Date.now();
    copy.startBeat = Math.min(TOTAL_BEATS - copy.durationBeats, clip.startBeat + clip.durationBeats);
    if (clip.type === 'vocal') copy.audioBuffer = clip.audioBuffer;
    track.clips.push(copy);
    selectedClipId = copy.id;
    renderTracks();
  };

  document.getElementById('deleteClipBtn').onclick = () => {
    const found = findSelectedClip();
    if (!found) return;
    found.track.clips = found.track.clips.filter((c) => c.id !== found.clip.id);
    selectedClipId = null;
    renderTracks();
  };

  document.getElementById('addTrackBtn').onclick = () => {
    const num = tracks.length + 1;
    const newTrack = {
      id: 'track-' + Date.now(),
      name: num + '. Audio / Synth',
      volume: 0.85,
      muted: false,
      solo: false,
      clips: []
    };
    tracks.push(newTrack);
    selectedTrackId = newTrack.id;
    renderTracks();
  };

  document.getElementById('clearProjectBtn').onclick = () => {
    stopPlaybackAndRecording();
    tracks.forEach((t) => (t.clips = []));
    selectedClipId = null;
    setPlayheadBeat(0);
    renderTracks();
  };

  // WAV EXPORT
  document.getElementById('exportBtn').onclick = async () => {
    const btn = document.getElementById('exportBtn');
    btn.textContent = 'Rendering...';
    let maxBeat = 16;
    tracks.forEach((t) =>
      t.clips.forEach((c) => {
        if (c.startBeat + c.durationBeats > maxBeat) maxBeat = c.startBeat + c.durationBeats;
      })
    );
    const wavBlob = await engine.exportProjectToWav(tracks, bpm, maxBeat);
    const url = URL.createObjectURL(wavBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Aether-Studio-Song.wav';
    a.click();
    btn.textContent = 'Export .WAV';
  };
}

async function stopPlaybackAndRecording() {
  countInActive = false;
  isPlaying = false;
  stopAllActiveVocalNodes();

  const playBtn = document.getElementById('playBtn');
  const recordBtn = document.getElementById('recordBtn');
  playBtn.classList.remove('active');
  playBtn.innerHTML = '&#9654; Play';
  recordBtn.classList.remove('active');
  document.getElementById('statusBanner').textContent = 'Ready.';

  if (isRecording) {
    isRecording = false;
    if (activeRecordClip && activeRecordClip.type === 'vocal') {
      const audioBuf = await engine.stopMicCapture();
      if (audioBuf) {
        activeRecordClip.audioBuffer = audioBuf;
        activeRecordClip.durationBeats = Math.max(1, (audioBuf.duration * bpm) / 60);
        syncVocalFxUiWithSelectedClip();
      }
    }
    activeRecordClip = null;
    renderTracks();
  }
}

function findSelectedClip() {
  for (const track of tracks) {
    const clip = track.clips.find((c) => c.id === selectedClipId);
    if (clip) return { track, clip };
  }
  return null;
}

// INSTRUMENTS: PIANO, DRUMS, BASS
function buildPiano() {
  const container = document.getElementById('pianoKeyboard');
  container.innerHTML = '';

  const whiteNotes = PIANO_NOTES.filter((n) => !n.black);
  const whiteCount = whiteNotes.length;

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
    const title = document.createElement('strong');
    title.textContent = pad.name;
    const hint = document.createElement('span');
    hint.textContent = 'Key [' + pad.key + ']';
    el.appendChild(title);
    el.appendChild(hint);
    el.onmousedown = () => triggerDrumPad(pad);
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
    const title = document.createElement('strong');
    title.textContent = b.name;
    const hint = document.createElement('span');
    hint.textContent = '[' + b.key.toUpperCase() + ']';
    el.appendChild(title);
    el.appendChild(hint);
    el.onmousedown = () => triggerBassNote(b);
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

// VOCAL MIC & POST-RECORDING FX CONTROLS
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

// GLOBAL LAPTOP KEYBOARD SHORTCUTS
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

initUI();
