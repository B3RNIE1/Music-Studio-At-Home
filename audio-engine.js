class StudioAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.micStream = null;
    this.mediaRecorder = null;
    this.micAnalyser = null;
    this.recordedChunks = [];
    this.reverbImpulse = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);
      this.reverbImpulse = this._createReverbImpulse(this.ctx, 2.2, 2.5);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  _createReverbImpulse(audioCtx, duration, decay) {
    const length = audioCtx.sampleRate * duration;
    const impulse = audioCtx.createBuffer(2, length, audioCtx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return impulse;
  }

  // METRONOME CLICK
  playClick(accent = false, dest = null, when = null) {
    this.init();
    const out = dest || this.masterGain;
    const t = when !== null ? when : this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(accent ? 1200 : 800, t);
    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  // PIANO / SYNTH / PLUCK ENGINE
  playKeyNote(freq, preset = 'grand', duration = 0.8, dest = null, when = null, targetCtx = null) {
    if (!targetCtx) this.init();
    const c = targetCtx || this.ctx;
    const out = dest || this.masterGain;
    const t = when !== null ? when : c.currentTime;

    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    const filter = c.createBiquadFilter();
    const gain = c.createGain();

    if (preset === 'grand') {
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, t);
      filter.frequency.exponentialRampToValueAtTime(600, t + duration);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.32, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration + 0.35);
    } else if (preset === 'rhodes') {
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc2.detune.setValueAtTime(6, t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1500, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.3, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration + 0.4);
    } else if (preset === 'modernLead') {
      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      osc1.detune.setValueAtTime(-10, t);
      osc2.detune.setValueAtTime(10, t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3600, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration + 0.2);
    } else if (preset === 'warmPad') {
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc2.detune.setValueAtTime(12, t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.24, t + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration + 0.65);
    } else {
      // Acoustic Pluck
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3200, t);
      filter.frequency.exponentialRampToValueAtTime(350, t + 0.35);
      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    }

    osc1.frequency.setValueAtTime(freq, t);
    if (preset !== 'grand') osc2.frequency.setValueAtTime(freq, t);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain).connect(out);

    const stopTime = t + duration + 0.7;
    osc1.start(t);
    osc2.start(t);
    osc1.stop(stopTime);
    osc2.stop(stopTime);
  }

  // BASS ENGINE (808 / ELECTRIC FINGER / SYNTH)
  playBassNote(freq, preset = '808', duration = 0.7, dest = null, when = null, targetCtx = null) {
    if (!targetCtx) this.init();
    const c = targetCtx || this.ctx;
    const out = dest || this.masterGain;
    const t = when !== null ? when : c.currentTime;

    const osc = c.createOscillator();
    const filter = c.createBiquadFilter();
    const gain = c.createGain();

    if (preset === '808') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 1.4, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.06);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320, t);
      gain.gain.setValueAtTime(0.55, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration + 0.45);
    } else if (preset === 'finger') {
      osc.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, t);
      filter.frequency.exponentialRampToValueAtTime(280, t + 0.3);
      gain.gain.setValueAtTime(0.45, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration + 0.2);
    } else {
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(650, t);
      filter.frequency.exponentialRampToValueAtTime(160, t + duration);
      gain.gain.setValueAtTime(0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration + 0.15);
    }

    osc.connect(filter).connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + duration + 0.5);
  }

  // DRUM SYNTHESIZER (MODERN & CLASSIC KITS)
  playDrum(padId, kit = 'modern', dest = null, when = null, targetCtx = null) {
    if (!targetCtx) this.init();
    const c = targetCtx || this.ctx;
    const out = dest || this.masterGain;
    const t = when !== null ? when : c.currentTime;

    const makeNoise = (dur) => {
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      return src;
    };

    if (padId === 'kick') {
      const osc = c.createOscillator();
      const gain = c.createGain();
      const startFreq = kit === 'modern' ? 165 : 125;
      const endFreq = kit === 'modern' ? 36 : 48;
      const dur = kit === 'modern' ? 0.42 : 0.28;
      osc.frequency.setValueAtTime(startFreq, t);
      osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
      gain.gain.setValueAtTime(0.85, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(out);
      osc.start(t);
      osc.stop(t + dur);
    } else if (padId === 'snare') {
      const noise = makeNoise(0.22);
      const filter = c.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(kit === 'modern' ? 1100 : 750, t);
      const nGain = c.createGain();
      nGain.gain.setValueAtTime(0.45, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      noise.connect(filter).connect(nGain).connect(out);
      noise.start(t);

      const osc = c.createOscillator();
      const oGain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(kit === 'modern' ? 210 : 175, t);
      osc.frequency.exponentialRampToValueAtTime(85, t + 0.12);
      oGain.gain.setValueAtTime(0.4, t);
      oGain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(oGain).connect(out);
      osc.start(t);
      osc.stop(t + 0.15);
    } else if (padId === 'hatClosed') {
      const noise = makeNoise(0.06);
      const filter = c.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(kit === 'modern' ? 7000 : 5500, t);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      noise.connect(filter).connect(gain).connect(out);
      noise.start(t);
    } else if (padId === 'hatOpen') {
      const noise = makeNoise(0.32);
      const filter = c.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(6000, t);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.26, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      noise.connect(filter).connect(gain).connect(out);
      noise.start(t);
    } else if (padId === 'clap') {
      for (let i = 0; i < 3; i++) {
        const offset = i * 0.012;
        const noise = makeNoise(0.16);
        const filter = c.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1400, t + offset);
        const gain = c.createGain();
        gain.gain.setValueAtTime(0.35, t + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.16);
        noise.connect(filter).connect(gain).connect(out);
        noise.start(t + offset);
      }
    } else if (padId === 'tomLow') {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.frequency.setValueAtTime(130, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.3);
      gain.gain.setValueAtTime(0.55, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain).connect(out);
      osc.start(t);
      osc.stop(t + 0.3);
    } else if (padId === 'perc') {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(kit === 'modern' ? 880 : 620, t);
      osc.frequency.exponentialRampToValueAtTime(320, t + 0.09);
      gain.gain.setValueAtTime(0.32, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain).connect(out);
      osc.start(t);
      osc.stop(t + 0.09);
    } else if (padId === 'crash') {
      const noise = makeNoise(0.85);
      const filter = c.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(4200, t);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
      noise.connect(filter).connect(gain).connect(out);
      noise.start(t);
    }
  }

  // PLAY VOCAL CLIP WITH POST-RECORDING FX CHAIN
  playVocalBuffer(audioBuffer, fx, offsetSec, durSec, dest = null, when = null, targetCtx = null) {
    if (!targetCtx) this.init();
    const c = targetCtx || this.ctx;
    const out = dest || this.masterGain;
    const t = when !== null ? when : c.currentTime;

    const src = c.createBufferSource();
    src.buffer = audioBuffer;

    // Pitch shift via playbackRate (semitones)
    const pitchSemis = fx.pitch || 0;
    const rate = Math.pow(2, pitchSemis / 12);
    src.playbackRate.setValueAtTime(rate, t);

    // High-pass rumble filter
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(85, t);

    // Warmth (Low-Mid shelf)
    const warmth = c.createBiquadFilter();
    warmth.type = 'peaking';
    warmth.frequency.setValueAtTime(260, t);
    warmth.gain.setValueAtTime(fx.warmth || 0, t);

    // Clarity (Presence / Air boost)
    const clarity = c.createBiquadFilter();
    clarity.type = 'highshelf';
    clarity.frequency.setValueAtTime(3800, t);
    clarity.gain.setValueAtTime(fx.clarity || 2, t);

    // Dynamics Compressor
    const comp = c.createDynamicsCompressor();
    const compRatio = 1 + ((fx.comp || 50) / 100) * 11;
    comp.threshold.setValueAtTime(-24, t);
    comp.ratio.setValueAtTime(compRatio, t);
    comp.attack.setValueAtTime(0.005, t);
    comp.release.setValueAtTime(0.15, t);

    // Dry / Wet routing for Reverb & Delay
    const dryGain = c.createGain();
    dryGain.gain.setValueAtTime(1.0, t);

    src.connect(hp).connect(warmth).connect(clarity).connect(comp);
    comp.connect(dryGain).connect(out);

    // Studio Reverb
    const revAmt = (fx.reverb || 0) / 100;
    if (revAmt > 0) {
      const convolver = c.createConvolver();
      convolver.buffer = this._createReverbImpulse(c, 2.0, 2.5);
      const revGain = c.createGain();
      revGain.gain.setValueAtTime(revAmt * 0.85, t);
      comp.connect(convolver).connect(revGain).connect(out);
    }

    // Echo Delay
    const delAmt = (fx.delay || 0) / 100;
    if (delAmt > 0) {
      const delay = c.createDelay();
      delay.delayTime.setValueAtTime(0.28, t);
      const feedback = c.createGain();
      feedback.gain.setValueAtTime(0.32, t);
      const delGain = c.createGain();
      delGain.gain.setValueAtTime(delAmt * 0.7, t);

      delay.connect(feedback).connect(delay);
      comp.connect(delay).connect(delGain).connect(out);
    }

    const safeOffset = Math.max(0, Math.min(offsetSec, audioBuffer.duration - 0.05));
    const safeDur = Math.max(0.05, Math.min(durSec, (audioBuffer.duration - safeOffset) / rate));
    src.start(t, safeOffset, safeDur);
    return src;
  }

  // MICROPHONE ACCESS & RECORDING
  async enableMicrophone() {
    this.init();
    if (this.micStream) return true;
    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const micSource = this.ctx.createMediaStreamSource(this.micStream);
      this.micAnalyser = this.ctx.createAnalyser();
      this.micAnalyser.fftSize = 256;
      micSource.connect(this.micAnalyser);
      return true;
    } catch (err) {
      console.error('Microphone access denied:', err);
      return false;
    }
  }

  getMicLevel() {
    if (!this.micAnalyser) return 0;
    const data = new Uint8Array(this.micAnalyser.frequencyBinCount);
    this.micAnalyser.getByteFrequencyData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) sum += data[i];
    return Math.min(100, (sum / data.length) * 1.8);
  }

  startMicCapture() {
    if (!this.micStream) return false;
    this.recordedChunks = [];
    this.mediaRecorder = new MediaRecorder(this.micStream);
    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) this.recordedChunks.push(e.data);
    };
    this.mediaRecorder.start();
    return true;
  }

  stopMicCapture() {
    return new Promise((resolve) => {
      if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
        resolve(null);
        return;
      }
      this.mediaRecorder.onstop = async () => {
        const blob = new Blob(this.recordedChunks, { type: 'audio/webm' });
        const arrayBuf = await blob.arrayBuffer();
        const audioBuffer = await this.ctx.decodeAudioData(arrayBuf);
        resolve(audioBuffer);
      };
      this.mediaRecorder.stop();
    });
  }

  // RENDER ENTIRE PROJECT TO DOWNLOADABLE .WAV
  async exportProjectToWav(tracks, bpm, totalBeats) {
    this.init();
    const secPerBeat = 60 / bpm;
    const totalSeconds = Math.max(4, totalBeats * secPerBeat + 1.5);
    const sampleRate = 44100;
    const offlineCtx = new OfflineAudioContext(2, Math.ceil(totalSeconds * sampleRate), sampleRate);

    const hasSolo = tracks.some((t) => t.solo);

    tracks.forEach((track) => {
      if (track.muted) return;
      if (hasSolo && !track.solo) return;

      const trackGain = offlineCtx.createGain();
      trackGain.gain.value = track.volume;
      trackGain.connect(offlineCtx.destination);

      track.clips.forEach((clip) => {
        const clipStartSec = clip.startBeat * secPerBeat;
        const clipDurSec = clip.durationBeats * secPerBeat;

        if (clip.type === 'midi') {
          clip.events.forEach((ev) => {
            if (ev.beatOffset < 0 || ev.beatOffset >= clip.durationBeats) return;
            const eventTime = clipStartSec + ev.beatOffset * secPerBeat;
            if (ev.kind === 'piano') {
              this.playKeyNote(ev.freq, ev.preset, 0.7, trackGain, eventTime, offlineCtx);
            } else if (ev.kind === 'bass') {
              this.playBassNote(ev.freq, ev.preset, 0.7, trackGain, eventTime, offlineCtx);
            } else if (ev.kind === 'drum') {
              this.playDrum(ev.padId, ev.kit, trackGain, eventTime, offlineCtx);
            }
          });
        } else if (clip.type === 'loop') {
          const patternLen = clip.loopLengthBeats || 4;
          for (let b = 0; b < clip.durationBeats; b += 0.25) {
            const stepIndex = Math.round((b % patternLen) * 4);
            const hits = clip.pattern[stepIndex];
            if (hits) {
              const eventTime = clipStartSec + b * secPerBeat;
              hits.forEach((padId) => {
                this.playDrum(padId, clip.kit || 'modern', trackGain, eventTime, offlineCtx);
              });
            }
          }
        } else if (clip.type === 'vocal' && clip.audioBuffer) {
          const trimOffsetSec = (clip.trimStartBeats || 0) * secPerBeat;
          this.playVocalBuffer(
            clip.audioBuffer,
            clip.fx || {},
            trimOffsetSec,
            clipDurSec,
            trackGain,
            clipStartSec,
            offlineCtx
          );
        }
      });
    });

    const renderedBuffer = await offlineCtx.startRendering();
    return this._audioBufferToWavBlob(renderedBuffer);
  }

  _audioBufferToWavBlob(buffer) {
    const numCh = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const length = buffer.length * numCh * 2 + 44;
    const out = new ArrayBuffer(length);
    const view = new DataView(out);

    const writeString = (offset, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };

    writeString(0, 'RIFF');
    view.setUint32(4, length - 8, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numCh, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numCh * 2, true);
    view.setUint16(32, numCh * 2, true);
    view.setUint16(34, 16, true);
    writeString(36, 'data');
    view.setUint32(40, length - 44, true);

    let offset = 44;
    for (let i = 0; i < buffer.length; i++) {
      for (let ch = 0; ch < numCh; ch++) {
        let sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
        offset += 2;
      }
    }
    return new Blob([out], { type: 'audio/wav' });
  }
}
