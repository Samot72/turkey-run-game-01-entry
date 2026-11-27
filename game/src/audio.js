// Gobble Dash — every sound is synthesised with WebAudio at play time: no
// audio files, no network, nothing to load. A gobble, a coin chime, a thud,
// a knife whistle and a little escape fanfare.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let stepTimer = 0;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, duration, type, gain, slideTo) {
    const audio = ensure();
    if (!audio || muted) return;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, audio.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audio.currentTime + duration);
    amp.gain.setValueAtTime(gain || 0.12, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + duration);
  }

  function noise(duration, gain) {
    const audio = ensure();
    if (!audio || muted) return;
    const length = Math.floor(audio.sampleRate * duration);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = audio.createBufferSource();
    const amp = audio.createGain();
    amp.gain.value = gain || 0.1;
    source.buffer = buffer;
    source.connect(amp);
    amp.connect(audio.destination);
    source.start();
  }

  /** The turkey's own voice: two quick low gobbles. */
  function gobble() {
    tone(180, 0.09, 'square', 0.08, 120);
    setTimeout(() => tone(150, 0.12, 'square', 0.08, 90), 90);
  }

  function jump() {
    tone(300, 0.14, 'sine', 0.1, 620);
  }

  function coin() {
    tone(880, 0.08, 'sine', 0.1);
    setTimeout(() => tone(1318, 0.14, 'sine', 0.1), 70);
  }

  function power() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.1), i * 80));
  }

  function hit() {
    noise(0.18, 0.2);
    tone(140, 0.25, 'sawtooth', 0.14, 60);
  }

  function knifeWhistle() {
    tone(1800, 0.35, 'sine', 0.05, 500);
  }

  function caught() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.12), i * 160));
  }

  function escaped() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.12), i * 110));
  }

  /** Soft footstep ticks while running, throttled so they never spam. */
  function footstep(dt) {
    stepTimer += dt;
    if (stepTimer > 0.28) {
      stepTimer = 0;
      tone(90, 0.05, 'sine', 0.04, 60);
    }
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  return { gobble, jump, coin, power, hit, knifeWhistle, caught, escaped, footstep, toggleMute };
}
