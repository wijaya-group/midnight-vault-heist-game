// MIDNIGHT VAULT — all sounds are synthesised with WebAudio, no audio files.
// A soft night-jazz bass pulse hums under the game; spotlights, pickups and
// the alarm are short oscillator envelopes.

const VaultAudio = (function () {
  let ctx = null;
  let master = null;
  let musicTimer = null;
  let muted = false;
  let alarmOsc = null;
  let alarmGain = null;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch (e) {
      return false;
    }
    return true;
  }

  function unlock() {
    if (ensure() && ctx.state === 'suspended') ctx.resume();
  }

  function tone(freq, dur, type, vol, when, slideTo) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + (when || 0);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  function noiseBurst(dur, vol, lowpass) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass || 900;
    const g = ctx.createGain();
    g.gain.value = vol || 0.15;
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t0);
  }

  // --- one-shot effects -------------------------------------------------
  function step() { noiseBurst(0.05, 0.05, 500); }
  function pickup() { tone(880, 0.16, 'sine', 0.22); tone(1318, 0.24, 'sine', 0.18, 0.07); }
  function diamond() {
    tone(1046, 0.2, 'triangle', 0.25);
    tone(1568, 0.3, 'triangle', 0.22, 0.09);
    tone(2093, 0.4, 'sine', 0.16, 0.18);
  }
  function spotted() { tone(220, 0.35, 'square', 0.12, 0, 440); }
  function smoke() { noiseBurst(0.5, 0.2, 600); }
  function emp() { tone(1200, 0.4, 'sawtooth', 0.1, 0, 120); noiseBurst(0.3, 0.12, 2400); }
  function door() { tone(180, 0.3, 'triangle', 0.2, 0, 90); tone(360, 0.25, 'sine', 0.15, 0.12); }
  function caught() {
    tone(330, 0.25, 'square', 0.16);
    tone(262, 0.25, 'square', 0.16, 0.22);
    tone(196, 0.6, 'square', 0.16, 0.44);
  }
  function roomClear() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.2, i * 0.11));
  }
  function win() {
    [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.45, 'triangle', 0.2, i * 0.13));
  }

  // --- alarm loop: a two-tone siren whose rate follows the alarm level ---
  function setAlarm(level) {
    if (!ensure() || muted) { stopAlarm(); return; }
    if (level <= 0.02) { stopAlarm(); return; }
    if (!alarmOsc) {
      alarmOsc = ctx.createOscillator();
      alarmGain = ctx.createGain();
      alarmGain.gain.value = 0;
      alarmOsc.type = 'sine';
      alarmOsc.frequency.value = 620;
      alarmOsc.connect(alarmGain);
      alarmGain.connect(master);
      alarmOsc.start();
    }
    const rate = 0.5 + level * 2.2; // wobbles per second
    const t = ctx.currentTime;
    alarmOsc.frequency.cancelScheduledValues(t);
    alarmOsc.frequency.setValueAtTime(620, t);
    alarmOsc.frequency.linearRampToValueAtTime(880, t + 0.5 / rate);
    alarmOsc.frequency.linearRampToValueAtTime(620, t + 1 / rate);
    alarmGain.gain.setTargetAtTime(0.02 + level * 0.05, t, 0.1);
  }

  function stopAlarm() {
    if (alarmOsc) {
      try { alarmOsc.stop(); } catch (e) { /* already stopped */ }
      alarmOsc = null;
      alarmGain = null;
    }
  }

  // --- music: a slow double-bass pulse, one soft note every bar ----------
  const BASS_LINE = [55, 0, 55, 0, 65.41, 0, 49, 0, 55, 0, 82.41, 0, 73.42, 0, 49, 0];
  let bassStep = 0;
  function startMusic() {
    if (!ensure() || musicTimer) return;
    musicTimer = setInterval(() => {
      if (muted) return;
      const f = BASS_LINE[bassStep % BASS_LINE.length];
      bassStep++;
      if (f) tone(f, 0.9, 'triangle', 0.10);
    }, 420);
  }
  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  }

  function toggleMute() {
    muted = !muted;
    if (muted) stopAlarm();
    return muted;
  }

  return {
    unlock, startMusic, stopMusic, setAlarm, stopAlarm, toggleMute,
    step, pickup, diamond, spotted, smoke, emp, door, caught, roomClear, win,
    isMuted: () => muted,
  };
})();
