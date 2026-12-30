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
  // Lower Octave (Z row + S D G H J)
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
  // Upper Octave (Q row + 2 3 5 6 7)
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
    item.innerHTML = `
      <div class="loop-meta">
        <strong>${loop.name}</strong>
        <span>${loop.style}</span>
      </div>
      <button class="preview-loop-btn">&#9654;</button>
    `;

    item.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('loopIndex', idx);
    });

    item.querySelector('button').onclick = (e) => {
      e.stopPropagation();
      previewBeatLoop(loop);
    };

    list.appendChild(item);
  });
}

function previewBeatLoop(loop) {
  engine.init();
  
