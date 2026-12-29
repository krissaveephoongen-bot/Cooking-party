// เสียงทั้งหมดสังเคราะห์สด ไม่ต้องโหลดไฟล์
globalThis.CP = globalThis.CP || {};
{
  let ac, master, music, timer, step = 0, next = 0, fast = false, muted = false, playing = false, noiseBuf;
  const A = CP.audio = {
    start() {
      if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
      const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
      ac = new K(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(ac.destination); music = ac.createGain(); music.gain.value = 0.32; music.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      timer = setInterval(tick, 40);
    },
    mute(v) { muted = v; if (master) master.gain.value = v ? 0 : 0.55; },
    music(on) { playing = on; fast = false; step = 0; next = ac ? ac.currentTime + 0.05 : 0; },
    rush() { fast = true; },
    play(n) { if (ac && FX[n]) FX[n](ac.currentTime); },
  };
  function tone(t, f, d, type = 'sine', v = 0.3, f2, out = master) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02); }
  function noise(t, d, f, v = 0.3, q = 1, type = 'bandpass', out = master) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + d); }
  const FX = {
    pick: t => tone(t, 420, 0.09, 'triangle', 0.25, 700), place: t => tone(t, 300, 0.09, 'triangle', 0.28, 180), plate: t => { tone(t, 1300, 0.18, 'sine', 0.2); tone(t + 0.04, 1950, 0.2, 'sine', 0.14); },
    chop: t => { noise(t, 0.05, 1800, 0.45); tone(t, 210, 0.05, 'square', 0.1, 120); }, chopped: t => { tone(t, 660, 0.1, 'triangle', 0.25); tone(t + 0.08, 990, 0.14, 'triangle', 0.25); },
    knead: t => { noise(t, 0.12, 320, 0.4, 0.7); tone(t, 120, 0.1, 'sine', 0.22, 80); }, sizzle: t => { noise(t, 1.1, 5600, 0.24, 0.6); noise(t, 0.2, 500, 0.25, 0.6); },
    season: t => { tone(t, 1175, 0.12, 'sine', 0.2); tone(t + 0.13, 1175, 0.16, 'sine', 0.2); }, taste_wet: t => { for (let i = 0; i < 5; i++) tone(t + i * 0.1, 330 + i * 40, 0.08, 'sine', 0.2, 520 + i * 50); noise(t + 0.12, 0.6, 3800, 0.14, 0.6); }, taste_dry: t => { for (let i = 0; i < 5; i++) noise(t + i * 0.11, 0.06, 6800, 0.22, 0.8); },
    add: t => { tone(t, 520, 0.09, 'sine', 0.25, 240); noise(t, 0.12, 1500, 0.18); },
    start_boil: t => { noise(t, 0.5, 700, 0.3, 0.7); [240, 330, 290, 400].forEach((f, i) => tone(t + 0.1 + i * 0.09, f, 0.09, 'sine', 0.16, f * 1.7)); }, start_stir: t => { noise(t, 0.9, 5200, 0.3, 0.6); noise(t, 0.35, 420, 0.4, 0.6); }, start_curry: t => { noise(t, 0.4, 420, 0.3); [170, 210, 150].forEach((f, i) => tone(t + i * 0.13, f, 0.12, 'sine', 0.24, f * 1.5)); },
    start_fry: t => { noise(t, 1.2, 6800, 0.32, 0.5); noise(t + 0.05, 0.6, 3000, 0.2, 0.6); }, start_grill: t => { noise(t, 0.5, 600, 0.35, 0.6); noise(t + 0.08, 0.8, 4200, 0.22, 0.7); }, start_dessert: t => [1047, 1319, 1568].forEach((f, i) => tone(t + i * 0.06, f, 0.22, 'sine', 0.14)),
    start_set: t => { noise(t, 0.06, 2200, 0.25); [784, 988, 1175].forEach((f, i) => tone(t + i * 0.07, f, 0.14, 'triangle', 0.16)); }, stir_set: t => { tone(t, 1500 + Math.random() * 300, 0.035, 'square', 0.05); tone(t + 0.05, 1900, 0.035, 'square', 0.04); },
    stir_boil: t => tone(t, 260 + Math.random() * 160, 0.09, 'sine', 0.16, 560), stir_stir: t => { noise(t, 0.12, 5600, 0.2); tone(t, 1700, 0.05, 'square', 0.035); }, stir_curry: t => tone(t, 150 + Math.random() * 60, 0.13, 'sine', 0.22, 300), stir_fry: t => noise(t, 0.16, 7200, 0.18, 0.6), stir_grill: t => { noise(t, 0.14, 3600, 0.17); tone(t, 900, 0.04, 'triangle', 0.08); }, stir_dessert: t => { noise(t, 0.05, 3000, 0.14, 3); noise(t + 0.09, 0.05, 3600, 0.12, 3); },
    start_steam: t => { noise(t, 1, 4600, 0.26, 0.4, 'highpass'); tone(t, 900, 0.5, 'sine', 0.05, 1500); }, start_bake: t => { tone(t, 180, 0.18, 'triangle', 0.3, 90); noise(t + 0.12, 0.8, 380, 0.4, 0.6); }, start_blend: t => { tone(t, 90, 0.7, 'sawtooth', 0.14, 260); noise(t, 0.7, 1500, 0.2, 0.8); },
    stir_steam: t => noise(t, 0.2, 5200, 0.12, 0.5, 'highpass'), stir_bake: t => noise(t, 0.2, 420 + Math.random() * 200, 0.22, 0.7), stir_blend: t => { tone(t, 230 + Math.random() * 40, 0.24, 'sawtooth', 0.09, 270); noise(t, 0.22, 1700, 0.12, 0.8); },
    wave: t => { for (const d of [0, 0.42]) { tone(t + d, 233, 0.34, 'sawtooth', 0.13); tone(t + d, 311, 0.34, 'sawtooth', 0.1); } }, hz_warn: t => { tone(t, 660, 0.16, 'triangle', 0.25); tone(t + 0.2, 880, 0.24, 'triangle', 0.25); }, hz_swash: t => { noise(t, 2.2, 700, 0.5, 0.4); noise(t + 2, 2.4, 1600, 0.3, 0.5); }, hz_rain: t => { noise(t, 6, 5200, 0.22, 0.3); noise(t, 5, 900, 0.16, 0.4); tone(t + 0.3, 70, 1.6, 'triangle', 0.3, 38); },
    hz_holes: t => { for (let i = 0; i < 5; i++) noise(t + i * 0.09, 0.07, 2600 - i * 300, 0.5, 2); noise(t + 0.45, 0.9, 500, 0.5, 0.6); }, hz_gull: t => { for (let i = 0; i < 4; i++) tone(t + i * 0.19, 1500, 0.16, 'sawtooth', 0.09, 950); }, hz_dark: t => { tone(t, 220, 0.9, 'sawtooth', 0.16, 45); noise(t, 0.12, 3200, 0.3); }, hz_wind: t => { noise(t, 4.6, 620, 0.42, 1.4); noise(t + 0.4, 4, 1300, 0.2, 2.2); }, snatch: t => { tone(t, 1700, 0.2, 'sawtooth', 0.1, 900); noise(t, 0.2, 900, 0.25); }, shoo: t => { tone(t, 700, 0.1, 'triangle', 0.22); tone(t + 0.09, 1050, 0.14, 'triangle', 0.22); }, tilt: t => { noise(t, 2.6, 420, 0.5, 0.5); noise(t + 0.3, 1.8, 1500, 0.28, 0.5); tone(t, 120, 1.1, 'triangle', 0.2, 60); },
    cooked: t => { tone(t, 1568, 0.5, 'sine', 0.25); tone(t + 0.12, 2093, 0.6, 'sine', 0.2); }, burnt: t => { noise(t, 0.6, 700, 0.4); tone(t, 240, 0.5, 'sawtooth', 0.12, 90); },
    served: t => [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.07, f, 0.28, 'triangle', 0.3)), order: t => { tone(t, 880, 0.1, 'sine', 0.14); tone(t + 0.1, 1175, 0.16, 'sine', 0.14); }, expire: t => tone(t, 330, 0.4, 'triangle', 0.22, 160),
    dash: t => noise(t, 0.2, 900, 0.3, 0.8), throw: t => tone(t, 300, 0.18, 'sine', 0.25, 760), catch: t => tone(t, 700, 0.1, 'triangle', 0.25, 950), lift: t => tone(t, 220, 0.25, 'square', 0.1, 480),
    bonk: t => { tone(t, 190, 0.16, 'square', 0.26, 70); noise(t, 0.08, 1100, 0.4); }, ko: t => { tone(t, 150, 0.3, 'square', 0.3, 45); noise(t, 0.16, 800, 0.5); [1200, 1500, 1100].forEach((f, i) => tone(t + 0.12 + i * 0.09, f, 0.1, 'sine', 0.13)); },
    splash: t => { noise(t, 0.5, 1300, 0.5, 0.5); noise(t + 0.08, 0.5, 500, 0.4, 0.5); }, respawn: t => tone(t, 300, 0.3, 'sine', 0.2, 900), trash: t => noise(t, 0.15, 400, 0.4), deny: t => tone(t, 170, 0.12, 'square', 0.09, 130), poof: t => noise(t, 0.2, 600, 0.2),
    beep: t => tone(t, 660, 0.18, 'square', 0.14), go: t => { tone(t, 1320, 0.5, 'square', 0.14); tone(t, 990, 0.5, 'square', 0.1); }, rush: t => [0, 0.16, 0.32].forEach(d => tone(t + d, 1100, 0.12, 'square', 0.16)), over: t => [784, 659, 523, 1047].forEach((f, i) => tone(t + i * 0.16, f, 0.4, 'triangle', 0.3)), ui: t => tone(t, 620, 0.07, 'triangle', 0.2, 840),
  };
  // ลูปเพนทาโทนิกจังหวะเด้ง ๆ
  const N = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784], LEAD = [4, -1, 5, 4, 3, -1, 2, 3, 4, -1, 6, 5, 4, 3, 2, -1, 3, -1, 4, 3, 2, -1, 0, 2, 3, 4, 5, 7, 6, -1, 5, -1], BASS = [130.8, 110, 146.8, 98];
  function tick() {
    if (!playing || !ac || ac.state !== 'running') return; const d = 60 / (fast ? 158 : 124) / 2; if (next < ac.currentTime - 0.2) next = ac.currentTime + 0.02;
    while (next < ac.currentTime + 0.12) {
      const i = step % 32, bar = (step >> 3) % 4, s = i % 8, n = LEAD[i]; if (n >= 0) { tone(next, N[n], 0.26, 'triangle', 0.5, 0, music); tone(next, N[n] * 4, 0.05, 'sine', 0.12, 0, music); }
      if (s % 4 === 0) tone(next, BASS[bar], 0.24, 'square', 0.17, 0, music); if (s % 4 === 2) tone(next, BASS[bar] * 1.5, 0.12, 'square', 0.11, 0, music);
      if (s % 4 === 0) tone(next, 130, 0.12, 'sine', 0.7, 45, music); if (s % 4 === 2) noise(next, 0.09, 2100, 0.3, 0.7, 'bandpass', music); if (fast || s % 2) noise(next, 0.03, 8000, 0.15, 1, 'highpass', music);
      step++; next += d;
    }
  }
}
