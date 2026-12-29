/**
 * Motor principal de SKYBUDDY (física, renderizado en Canvas, audio, controles, progreso y UI).
 */
(() => {
  const ADMOB_CONFIG = window.SKYBUDDY_CONFIG;
  const STORAGE_KEY = ADMOB_CONFIG.storageKey;
  const SkyBuddyAdMob = window.SkyBuddyAdMob;
  const {
    WORLDS,
    CHARS,
    ACCESSORIES,
    TRAILS,
    EVENTS,
    ACHIEVEMENTS,
    defaultState
  } = window.SKYBUDDY_DATA;

    function loadState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const merged = raw ? { ...defaultState, ...JSON.parse(raw) } : { ...defaultState };
        if (Array.isArray(merged.unlockedChars) && !merged.unlockedChars.includes('skybuddy')) {
          merged.unlockedChars.unshift('skybuddy');
        }
        if (!Array.isArray(merged.claimedEvents)) {
          merged.claimedEvents = merged.eventClaimed ? ['castillo_20'] : [];
        } else if (merged.eventClaimed && !merged.claimedEvents.includes('castillo_20')) {
          merged.claimedEvents.push('castillo_20');
        }
        return merged;
      } catch { return { ...defaultState }; }
    }
    function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {} }

    let state = loadState();
    let customizeTab = 'acc';
    let recordsTab = 'lb';

    // Audio (SFX + Soft Ambient Cloud Music)
    let audioCtx = null;
    let musicGain = null;
    let musicTimer = null;
    let musicStep = 0;
    let appInBackground = false;

    function getAudioCtx() {
      if (appInBackground) return null;
      if (!audioCtx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) audioCtx = new AC(); }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    }

    function stopMusicTimer() {
      if (musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
      }
    }

    function pauseAudioForBackground() {
      appInBackground = true;
      stopMusicTimer();
      if (audioCtx && musicGain) {
        try {
          musicGain.gain.cancelScheduledValues(audioCtx.currentTime);
          musicGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
        } catch {}
      }
      if (audioCtx && audioCtx.state === 'running') {
        audioCtx.suspend().catch(() => {});
      }
      if (mode === 'playing') {
        setMode('paused');
      }
    }

    function resumeAudioFromBackground() {
      if (document.hidden) return;
      appInBackground = false;
      if (audioCtx && audioCtx.state === 'suspended' && (state.musicOn || state.soundOn)) {
        audioCtx.resume().then(() => {
          updateMusicVolume();
          if (state.musicOn) startAmbientMusic();
        }).catch(() => {});
      } else if (state.musicOn && audioCtx) {
        updateMusicVolume();
        startAmbientMusic();
      }
    }

    function ensureAudio() {
      if (appInBackground) return null;
      const ac = getAudioCtx();
      if (ac && state.musicOn) startAmbientMusic();
      return state.soundOn ? ac : null;
    }

    // Dreamy Fmaj7 -> Dm7 -> Bbmaj7 -> C6 gentle floating chord progression
    const MUSIC_CHORDS = [
      [174.61, 220.00, 261.63, 329.63], // Fmaj7
      [146.83, 174.61, 220.00, 261.63], // Dm7
      [116.54, 146.83, 174.61, 220.00], // Bbmaj7
      [130.81, 164.81, 196.00, 220.00]  // C6
    ];
    const MUSIC_MELODY = [
      523.25, 0, 440.00, 392.00, 0, 329.63, 0, 349.23,
      440.00, 0, 349.23, 329.63, 0, 293.66, 0, 329.63
    ];

    function playSoftPad(freqs, dur) {
      const ac = getAudioCtx();
      if (!ac || !musicGain) return;
      const now = ac.currentTime;
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(620, now);
      lp.connect(musicGain);
      freqs.forEach((f, idx) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.022 : 0.011, now + 0.85);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(g);
        g.connect(lp);
        osc.start(now);
        osc.stop(now + dur + 0.1);
      });
    }

    function playSoftNote(freq) {
      if (!freq) return;
      const ac = getAudioCtx();
      if (!ac || !musicGain) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const lp = ac.createBiquadFilter();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1100, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.028, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
      osc.connect(lp); lp.connect(g); g.connect(musicGain);
      osc.start(now); osc.stop(now + 1.45);
    }

    function updateMusicVolume() {
      if (!audioCtx || !musicGain) return;
      const target = (!state.musicOn) ? 0.0001 : (mode === 'paused' ? 0.35 : 0.85);
      musicGain.gain.cancelScheduledValues(audioCtx.currentTime);
      musicGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.18);
    }

    function startAmbientMusic() {
      if (appInBackground || document.hidden || !state.musicOn) {
        stopMusicTimer();
        return;
      }
      const ac = getAudioCtx();
      if (!ac) return;
      if (!musicGain) {
        musicGain = ac.createGain();
        musicGain.gain.setValueAtTime(state.musicOn ? 0.85 : 0.0001, ac.currentTime);
        musicGain.connect(ac.destination);
      }
      if (musicTimer) return;
      // Gentle 760ms step (~79 BPM calm floating pulse)
      const tick = () => {
        if (appInBackground || document.hidden || !state.musicOn || !audioCtx || audioCtx.state !== 'running') return;
        const barIdx = Math.floor(musicStep / 4) % MUSIC_CHORDS.length;
        if (musicStep % 4 === 0) playSoftPad(MUSIC_CHORDS[barIdx], 3.1);
        const note = MUSIC_MELODY[musicStep % MUSIC_MELODY.length];
        if (note && (musicStep % 2 === 0 || Math.random() < 0.45)) playSoftNote(note);
        musicStep += 1;
      };
      tick();
      musicTimer = setInterval(tick, 760);
    }
    function playTone(f1, f2, dur, type = 'sine', vol = 0.08) {
      const ac = ensureAudio(); if (!ac) return;
      const now = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f1, now);
      if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(40, f2), now + dur);
      g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o.connect(g); g.connect(ac.destination); o.start(now); o.stop(now + dur);
    }
    const sfx = {
      flap: () => playTone(340, 560, 0.085, 'triangle', 0.07),
      score: () => playTone(660, 920, 0.1, 'sine', 0.06),
      coin: () => playTone(987, 1396, 0.09, 'sine', 0.07),
      gem: () => playTone(880, 1660, 0.16, 'triangle', 0.08),
      pulse: () => playTone(280, 65, 0.28, 'sawtooth', 0.06),
      hit: () => playTone(180, 55, 0.22, 'sawtooth', 0.09),
      click: () => playTone(520, 640, 0.045, 'sine', 0.04)
    };

    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1;

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      W = rect.width; H = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(W * dpr));
      canvas.height = Math.max(1, Math.floor(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (mode === 'menu') { player.x = W * 0.5; player.y = H * 0.4; }
    }

    let mode = 'menu', worldScroll = 0, time = 0, lastTs = 0, rafId = null;
    let runScore = 0, runCoins = 0, runGems = 0;
    let spawnTimer = 0, pulseCooldown = 0, pulseWave = null, screenShake = 0, lastGapY = null;
    let floatingTexts = [];
    let shieldCharges = 0, invulnTimer = 0, magnetTimer = 0, doubleCoinsTimer = 0;
    let coinStreak = 0, coinStreakTimer = 0;
    const activePowerupsEl = document.getElementById('activePowerups');
    function addFloatingText(x, y, text, color = '#fff275', scale = 1) {
      floatingTexts.push({ x, y, text, color, scale, life: 0.9, maxLife: 0.9, vy: -52 });
    }
    function updatePowerupsHUD() {
      if (!activePowerupsEl) return;
      const pills = [];
      if (shieldCharges > 0) pills.push(`<div class="pu-pill shield">🛡️ Escudo</div>`);
      if (magnetTimer > 0) pills.push(`<div class="pu-pill magnet">🧲 ${magnetTimer.toFixed(1)}s</div>`);
      if (doubleCoinsTimer > 0) pills.push(`<div class="pu-pill double">×2 ${doubleCoinsTimer.toFixed(1)}s</div>`);
      activePowerupsEl.innerHTML = pills.join('');
    }
    const PULSE_CD_MAX = 4.2;

    const player = { x: 130, y: 260, vy: 0, r: 22, rot: 0, flapAnim: 0, squash: 1 };
    let pillars = [], collectibles = [], particles = [], motes = [];

    function initMotes() {
      motes = [];
      for (let i = 0; i < 28; i++) {
        motes.push({
          x: Math.random() * 1400, y: Math.random() * 900,
          vx: -14 - Math.random() * 24, vy: -8 - Math.random() * 16,
          r: 1.4 + Math.random() * 2.8, phase: Math.random() * 6.28
        });
      }
    }

    function getWorld() { return WORLDS.find(w => w.id === state.selectedWorld) || WORLDS[0]; }
    function getChar() { return CHARS.find(c => c.id === state.selectedChar) || CHARS[0]; }
    function getAcc() { return ACCESSORIES.find(a => a.id === state.selectedAcc) || ACCESSORIES[0]; }
    function getTrail() { return TRAILS.find(t => t.id === state.selectedTrail) || TRAILS[0]; }

    const hudStars = document.getElementById('hudStars');
    const hudCoins = document.getElementById('hudCoins');
    const hudGems = document.getElementById('hudGems');
    const menuOverlay = document.getElementById('menuOverlay');
    const playHud = document.getElementById('playHud');
    const playControls = document.getElementById('playControls');
    const pauseBtn = document.getElementById('pauseBtn');
    const soundBtn = document.getElementById('soundBtn');
    const liveScoreEl = document.getElementById('liveScore');
    const liveWorldLabel = document.getElementById('liveWorldLabel');
    const loadoutLine = document.getElementById('loadoutLine');
    const pulseBtn = document.getElementById('pulseBtn');
    const pulseLabel = document.getElementById('pulseLabel');
    const pulseCdBar = document.getElementById('pulseCdBar');
    const toastEl = document.getElementById('toast');

    let toastTimer = null;
    function showToast(msg) {
      toastEl.textContent = msg; toastEl.classList.add('show');
      clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2100);
    }

    function updateHUD() {
      hudStars.textContent = state.stars;
      hudCoins.textContent = state.coins;
      hudGems.textContent = state.gems;
      soundBtn.textContent = state.soundOn ? '🔊' : '🔇';
      const mb = document.getElementById('musicBtn');
      if (mb) mb.textContent = state.musicOn ? '🎵' : '🔇';
      updateMusicVolume();
      loadoutLine.innerHTML = `${getWorld().name} · <span class="gold">${getChar().name}</span> · <span class="cyan">${getAcc().name}</span> · ${getTrail().icon} ${getTrail().name}`;
      liveWorldLabel.textContent = getWorld().name;
    }

    function setMode(next) {
      mode = next;
      menuOverlay.classList.toggle('hidden', next !== 'menu');
      playHud.classList.toggle('active', next === 'playing' || next === 'paused');
      playControls.classList.toggle('active', next === 'playing');
      pauseBtn.style.display = (next === 'playing' || next === 'paused') ? 'flex' : 'none';
      document.getElementById('pauseBackdrop').classList.toggle('open', next === 'paused');
      document.getElementById('gameOverBackdrop').classList.toggle('open', next === 'gameover');
      updateMusicVolume();
      if (SkyBuddyAdMob.setMode) SkyBuddyAdMob.setMode(next);
      if (next === 'menu') SkyBuddyAdMob.showMenuBanner();
      else SkyBuddyAdMob.hideBanner();
    }

    function startRun() {
      ensureAudio(); sfx.click(); closeModal();
      runScore = 0; runCoins = 0; runGems = 0;
      pillars = []; collectibles = []; particles = [];
      if (SkyBuddyAdMob.cancelPendingInterstitial) SkyBuddyAdMob.cancelPendingInterstitial();
      pulseWave = null; pulseCooldown = 0; spawnTimer = 0.55; screenShake = 0; lastGapY = null;
      floatingTexts = []; shieldCharges = 0; invulnTimer = 0; magnetTimer = 0; doubleCoinsTimer = 0;
      coinStreak = 0; coinStreakTimer = 0; updatePowerupsHUD();
      player.x = Math.min(Math.max(W * 0.28, 80), 180);
      player.y = H * 0.43; player.vy = -120; player.rot = 0; player.flapAnim = 1; player.squash = 1;
      liveScoreEl.textContent = '0'; liveWorldLabel.textContent = getWorld().name;
      setMode('playing'); state.totalRuns += 1; saveState();
    }

    function flap() {
      if (mode !== 'playing') return;
      ensureAudio();
      player.vy = state.easyMode ? -315 : -355;
      player.flapAnim = 1;
      player.squash = 1.18;
      sfx.flap();
      const tr = getTrail();
      for (let i = 0; i < 10; i++) {
        particles.push({
          x: player.x - 22, y: player.y + (Math.random() - 0.5) * 18,
          vx: -85 - Math.random() * 110, vy: (Math.random() - 0.5) * 90 + 25,
          life: 0.48 + Math.random() * 0.25, maxLife: 0.72,
          r: 3.5 + Math.random() * 4.5, color: tr.colors[i % tr.colors.length]
        });
      }
    }

    function triggerWindPulse() {
      if (mode !== 'playing' || pulseCooldown > 0) return;
      ensureAudio(); pulseCooldown = PULSE_CD_MAX; state.totalPulses += 1;
      sfx.pulse(); pulseWave = { x: player.x, y: player.y, r: 18, alpha: 0.95 }; screenShake = 9;
      for (const p of pillars) {
        const dist = p.x - player.x;
        if (dist > -40 && dist < 350) {
          p.gapY = Math.max(120, Math.min(H - 120, p.gapY + (player.y - p.gapY) * 0.42));
          p.gap += 28; p.pulsed = 0.75;
        }
      }
      for (const c of collectibles) if (!c.collected && Math.hypot(c.x - player.x, c.y - player.y) < 310) c.magnet = true;
      for (let i = 0; i < 22; i++) {
        const a = (Math.PI * 2 * i) / 22;
        particles.push({
          x: player.x, y: player.y,
          vx: Math.cos(a) * (160 + Math.random() * 100), vy: Math.sin(a) * (160 + Math.random() * 100),
          life: 0.52, maxLife: 0.52, r: 4 + Math.random() * 3.5,
          color: i % 2 === 0 ? '#7cf7ff' : '#ffe45e'
        });
      }
      showToast('💨 ¡Pulso de Viento!'); saveState();
    }

    function spawnPillar() {
      const w = getWorld();
      const responsiveGap = Math.max(w.gap, Math.round(H * 0.21));
      const gap = Math.min(Math.max(responsiveGap, 176), 235) + (state.easyMode ? 32 : 0);
      const safeMargin = Math.max(115, H * 0.22);
      const minY = safeMargin + gap * 0.5;
      const maxY = Math.max(minY + 10, H - safeMargin - gap * 0.5);
      let gapY;
      if (lastGapY === null) {
        gapY = Math.min(maxY, Math.max(minY, H * 0.46 + (Math.random() - 0.5) * 60));
      } else {
        const maxDelta = Math.min(130, Math.max(85, H * 0.16));
        const delta = (Math.random() * 2 - 1) * maxDelta;
        gapY = Math.min(maxY, Math.max(minY, lastGapY + delta));
      }
      lastGapY = gapY;
      const pw = Math.min(84, Math.max(64, W * 0.135));
      pillars.push({ x: W + pw + 24, w: pw, gapY, gap, passed: false, pulsed: 0 });

      if (Math.random() < 0.76) {
        const count = Math.random() < 0.48 ? 3 : 1;
        for (let i = 0; i < count; i++) {
          collectibles.push({
            x: W + pw + 24 + pw * 0.5 + i * 38,
            y: gapY + Math.sin(i) * 14,
            type: 'coin', collected: false, bob: i * 0.7
          });
        }
      } else {
        const roll = Math.random();
        let type = 'gem';
        if (roll < 0.22) type = 'shield';
        else if (roll < 0.42) type = 'magnet';
        else if (roll < 0.58) type = 'double';
        collectibles.push({ x: W + pw + 24 + pw * 0.5, y: gapY, type, collected: false, bob: Math.random() * 6 });
      }
    }

    function finishRun() {
      sfx.hit(); screenShake = 13;
      state.coins += runCoins; state.totalCoinsEarned += runCoins;
      state.gems += runGems; state.totalGemsEarned += runGems;
      state.eventProgress = Math.min(20, state.eventProgress + runScore);
      if (runScore > state.bestScore) {
        state.bestScore = runScore;
        if (runScore >= 3) { state.stars += 1; showToast('⭐ ¡Nuevo récord! +1 Estrella'); }
      }
      saveState(); updateHUD();
      document.getElementById('goScore').textContent = runScore;
      document.getElementById('goBest').textContent = state.bestScore;
      document.getElementById('goCoins').textContent = `+${runCoins}`;
      document.getElementById('goGems').textContent = `+${runGems}`;
      const rBtn = document.getElementById('rewardDoubleBtn');
      if (rBtn) {
        rBtn.disabled = runCoins <= 0;
        rBtn.textContent = runCoins > 0 ? `🎬 Ver anuncio · ×2 Monedas (+${runCoins})` : '🎬 Sin monedas que duplicar';
      }
      setMode('gameover');
      SkyBuddyAdMob.maybeShowInterstitial();
    }

    function drawBackground(w) {
      const img = w.imgId ? document.getElementById(w.imgId) : null;
      if (img && img.complete && img.naturalWidth > 0) {
        const imgAspect = img.naturalWidth / img.naturalHeight;
        const canvasAspect = W / H;
        let dw, dh;
        if (canvasAspect > imgAspect) { dw = W * 1.14; dh = dw / imgAspect; }
        else { dh = H * 1.06; dw = dh * imgAspect; }
        const ox = ((W - dw) * 0.5) + Math.sin(time * 0.14) * (dw * 0.045);
        const oy = (H - dh) * 0.5;
        ctx.drawImage(img, ox, oy, dw, dh);

        // Soft volumetric vignette / atmosphere
        const vg = ctx.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.25, W * 0.5, H * 0.5, Math.max(W, H) * 0.85);
        vg.addColorStop(0, 'rgba(255,255,255,0)');
        vg.addColorStop(1, 'rgba(8,18,45,0.34)');
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, W, H);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, w.sky[0]); grad.addColorStop(0.55, w.sky[1]); grad.addColorStop(1, w.sky[2]);
        ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
        if (w.id === 'beach') {
          ctx.fillStyle = '#ffe45e'; ctx.beginPath(); ctx.arc(W * 0.78, H * 0.22, 48, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#12b8c9'; ctx.fillRect(0, H * 0.72, W, H * 0.28);
          ctx.fillStyle = '#f4d58d'; ctx.fillRect(0, H * 0.86, W, H * 0.14);
        } else if (w.id === 'snow') {
          for (let i = 0; i < 5; i++) {
            const mx = i * (W * 0.25);
            ctx.fillStyle = i % 2 === 0 ? '#4d82b8' : '#3a6ba1';
            ctx.beginPath(); ctx.moveTo(mx - 120, H); ctx.lineTo(mx + 60, H * (0.36 + (i % 2) * 0.1)); ctx.lineTo(mx + 240, H); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#f2fbff';
            ctx.beginPath(); ctx.moveTo(mx + 60, H * (0.36 + (i % 2) * 0.1)); ctx.lineTo(mx + 12, H * 0.5); ctx.lineTo(mx + 108, H * 0.5); ctx.closePath(); ctx.fill();
          }
        }
      }

      // Floating atmospheric light motes
      ctx.fillStyle = w.mote;
      for (const m of motes) {
        const mx = ((m.x + time * m.vx * 1.4) % W + W) % W;
        const my = ((m.y + time * m.vy * 1.2) % H + H) % H;
        ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(time * 1.8 + m.phase));
        ctx.beginPath(); ctx.arc(mx, my, m.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // 3D-shaded carved stone pillars with bevels, fractures, glowing runes & lush moss
    function drawPillar(p, w) {
      const topH = Math.max(0, p.gapY - p.gap * 0.5);
      const botY = p.gapY + p.gap * 0.5;
      const botH = Math.max(0, H - botY);
      const capH = 28;

      const drawColumn = (x, y, pw, h, isTop) => {
        if (h <= 0) return;

        // Ambient contact shadow edge
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(x - 4, y, pw + 8, h);

        // Cylindrical 3D gradient
        const grad = ctx.createLinearGradient(x, 0, x + pw, 0);
        grad.addColorStop(0, w.pillarDark);
        grad.addColorStop(0.18, w.pillarLight);
        grad.addColorStop(0.42, w.pillarBase);
        grad.addColorStop(0.78, w.pillarBase);
        grad.addColorStop(1, w.pillarDark);
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, pw, h);

        // Stone block seams
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.lineWidth = 2;
        for (let by = y + 36; by < y + h - 18; by += 48) {
          ctx.beginPath(); ctx.moveTo(x + 2, by); ctx.lineTo(x + pw - 2, by); ctx.stroke();
        }

        // Specular bevel highlight
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.fillRect(x + 9, y, 7, h);

        // Glowing carved rune circuit
        const glowColor = p.pulsed > 0 ? '#ffffff' : w.rune;
        ctx.save();
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 4.5;
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = p.pulsed > 0 ? 22 : 14;
        const cx = x + pw * 0.5;
        ctx.beginPath(); ctx.moveTo(cx, y + 10); ctx.lineTo(cx, y + h - 10); ctx.stroke();
        const nodeY = isTop ? Math.max(y + 22, y + h - 62) : Math.min(y + h - 22, y + 62);
        if (h > 52) {
          ctx.fillStyle = w.pillarDark;
          ctx.beginPath(); ctx.arc(cx, nodeY, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = glowColor;
          ctx.beginPath(); ctx.arc(cx, nodeY, 5.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        // Outer rim
        ctx.strokeStyle = w.pillarDark;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x, y, pw, h);

        // Rounded beveled cap
        const capY = isTop ? y + h - capH : y;
        const capGrad = ctx.createLinearGradient(x - 8, capY, x + pw + 8, capY);
        capGrad.addColorStop(0, w.pillarDark);
        capGrad.addColorStop(0.25, w.pillarLight);
        capGrad.addColorStop(0.75, w.pillarBase);
        capGrad.addColorStop(1, w.pillarDark);
        ctx.fillStyle = capGrad;
        ctx.beginPath(); ctx.roundRect(x - 8, capY, pw + 16, capH, 10); ctx.fill();
        ctx.strokeStyle = w.pillarDark; ctx.lineWidth = 2.5; ctx.stroke();

        // Lush moss / rim foliage
        ctx.fillStyle = w.moss;
        ctx.beginPath();
        ctx.roundRect(x - 9, isTop ? capY + capH - 10 : capY - 2, pw + 18, 12, 6);
        ctx.fill();
        ctx.fillStyle = w.mossDark;
        for (let mx = x + 4; mx < x + pw - 4; mx += 16) {
          ctx.beginPath();
          ctx.arc(mx, isTop ? capY + capH - 2 : capY + 8, 5.2, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      drawColumn(p.x, 0, p.w, topH, true);
      drawColumn(p.x, botY, p.w, botH, false);
    }

    function drawCollectible(c) {
      if (c.collected) return;
      const by = c.y + Math.sin(time * 5 + c.bob) * 5;
      ctx.save(); ctx.translate(c.x, by);
      if (c.type === 'coin') {
        ctx.shadowColor = '#ffe45e'; ctx.shadowBlur = 14;
        const cg = ctx.createRadialGradient(-4, -4, 2, 0, 0, 16);
        cg.addColorStop(0, '#fff7a8'); cg.addColorStop(0.55, '#ffc300'); cg.addColorStop(1, '#d96b00');
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#9c4300'; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fff9d6';
        ctx.beginPath();
        ctx.moveTo(2, -8); ctx.lineTo(-5, 1); ctx.lineTo(0, 1);
        ctx.lineTo(-2, 8); ctx.lineTo(5, -1); ctx.lineTo(0, -1);
        ctx.closePath(); ctx.fill();
      } else if (c.type === 'shield' || c.type === 'magnet' || c.type === 'double') {
        const palette = {
          shield: { glow: '#5cf2ff', bg: '#0c5cb8', border: '#c4fbff', emoji: '🛡️' },
          magnet: { glow: '#ffe45e', bg: '#a84700', border: '#fff2a6', emoji: '🧲' },
          double: { glow: '#ff9d42', bg: '#8f1d78', border: '#ffd1f5', emoji: '×2' }
        }[c.type];
        ctx.shadowColor = palette.glow; ctx.shadowBlur = 20;
        ctx.fillStyle = palette.bg;
        ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = palette.border; ctx.lineWidth = 2.4; ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fff';
        ctx.font = c.type === 'double' ? '900 16px sans-serif' : '20px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(palette.emoji, 0, 1);
      } else {
        ctx.shadowColor = '#7cf7ff'; ctx.shadowBlur = 18;
        const gg = ctx.createLinearGradient(0, -17, 0, 17);
        gg.addColorStop(0, '#e3fdff'); gg.addColorStop(0.5, '#30c5ff'); gg.addColorStop(1, '#1256c4');
        ctx.fillStyle = gg;
        ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(13, 0); ctx.lineTo(0, 18); ctx.lineTo(-13, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#d4fbff'; ctx.lineWidth = 1.6; ctx.stroke();
      }
      ctx.restore();
    }

    function drawAccessoryBack(accId, size) {
      if (accId !== 'angelwings') return;
      const flap = Math.sin(time * (mode === 'playing' ? 14 : 5)) * 0.22;
      ctx.save();
      ctx.shadowColor = '#9df8ff';
      ctx.shadowBlur = 16;
      const wingW = size * 0.52;
      const wingH = size * 0.28;
      [-1, 1].forEach(dir => {
        ctx.save();
        ctx.translate(dir * size * 0.14, -size * 0.04);
        ctx.rotate(dir * (-0.38 + flap));
        const wg = ctx.createLinearGradient(0, -wingH, dir * wingW, wingH * 0.4);
        wg.addColorStop(0, 'rgba(255,255,255,0.96)');
        wg.addColorStop(0.6, 'rgba(155,242,255,0.88)');
        wg.addColorStop(1, 'rgba(120,190,255,0.45)');
        ctx.fillStyle = wg;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.5, size * 0.015);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(dir * wingW * 0.55, -wingH * 1.15, dir * wingW, -wingH * 0.45);
        ctx.quadraticCurveTo(dir * wingW * 0.85, wingH * 0.2, dir * wingW * 0.45, wingH * 0.5);
        ctx.quadraticCurveTo(dir * wingW * 0.22, wingH * 0.25, 0, wingH * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      ctx.restore();
    }

    function drawAccessoryFront(accId, size) {
      if (!accId || accId === 'none' || accId === 'angelwings') return;
      ctx.save();
      const s = size / 100;
      if (accId === 'goggles') {
        // Strap
        ctx.strokeStyle = '#182447';
        ctx.lineWidth = 4.2 * s;
        ctx.beginPath();
        ctx.moveTo(-24 * s, -22 * s);
        ctx.quadraticCurveTo(2 * s, -17 * s, 26 * s, -22 * s);
        ctx.stroke();
        // Lenses
        [-10.5, 11.5].forEach(lx => {
          ctx.fillStyle = '#0e1d42';
          ctx.beginPath(); ctx.ellipse(lx * s, -21 * s, 10.5 * s, 8.2 * s, 0, 0, Math.PI * 2); ctx.fill();
          const lg = ctx.createLinearGradient(lx * s, -28 * s, lx * s, -14 * s);
          lg.addColorStop(0, '#c8fcff');
          lg.addColorStop(0.55, '#38d8ff');
          lg.addColorStop(1, '#0b78d6');
          ctx.fillStyle = lg;
          ctx.beginPath(); ctx.ellipse(lx * s, -21 * s, 8.2 * s, 6.2 * s, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.beginPath(); ctx.ellipse((lx - 2.5) * s, -23.5 * s, 3 * s, 1.8 * s, -0.35, 0, Math.PI * 2); ctx.fill();
        });
        ctx.strokeStyle = '#ffe45e';
        ctx.lineWidth = 2.6 * s;
        ctx.beginPath(); ctx.moveTo(-1 * s, -21 * s); ctx.lineTo(2 * s, -21 * s); ctx.stroke();
      } else if (accId === 'headphones') {
        // Headband arc
        ctx.strokeStyle = '#6c2bd9';
        ctx.lineWidth = 5.5 * s;
        ctx.beginPath();
        ctx.arc(0, -10 * s, 26 * s, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
        ctx.strokeStyle = '#ff8811';
        ctx.lineWidth = 2.4 * s;
        ctx.beginPath();
        ctx.arc(0, -10 * s, 26 * s, Math.PI * 1.18, Math.PI * 1.82);
        ctx.stroke();
        // Earcups
        [-24, 24].forEach(ex => {
          ctx.fillStyle = '#3b1578';
          ctx.strokeStyle = '#ff9d42';
          ctx.lineWidth = 2.2 * s;
          ctx.beginPath(); ctx.roundRect((ex - 5.5) * s, -17 * s, 11 * s, 18 * s, 5 * s); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#5cf2ff';
          ctx.beginPath(); ctx.arc(ex * s, -8 * s, 3.1 * s, 0, Math.PI * 2); ctx.fill();
        });
      } else if (accId === 'cap') {
        // Crown
        const cg = ctx.createLinearGradient(0, -48 * s, 0, -24 * s);
        cg.addColorStop(0, '#a855f7');
        cg.addColorStop(1, '#4c1d95');
        ctx.fillStyle = cg;
        ctx.strokeStyle = '#1e1036';
        ctx.lineWidth = 2.2 * s;
        ctx.beginPath();
        ctx.arc(0, -25 * s, 22 * s, Math.PI, 0, false);
        ctx.lineTo(22 * s, -24 * s);
        ctx.lineTo(-22 * s, -24 * s);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Brim
        ctx.fillStyle = '#3b0764';
        ctx.beginPath();
        ctx.ellipse(9 * s, -24 * s, 20 * s, 5.5 * s, 0.08, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        // Golden lightning emblem
        ctx.fillStyle = '#ffe45e';
        ctx.beginPath();
        ctx.moveTo(2 * s, -41 * s); ctx.lineTo(-4 * s, -33 * s); ctx.lineTo(0, -33 * s);
        ctx.lineTo(-2 * s, -26 * s); ctx.lineTo(5 * s, -34 * s); ctx.lineTo(1 * s, -34 * s);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    function drawPlayer() {
      const ch = getChar();
      const accId = state.selectedAcc;
      const sprite = ch.spriteId ? document.getElementById(ch.spriteId) : null;
      const bob = mode === 'menu' ? Math.sin(time * 3.1) * 11 : 0;

      ctx.save();
      ctx.translate(player.x, player.y + bob);
      ctx.rotate(mode === 'menu' ? Math.sin(time * 2.2) * 0.05 : player.rot);

      // Subtle radiant flight aura behind character
      const auraR = mode === 'menu' ? 88 : 42;
      const ag = ctx.createRadialGradient(0, 0, 8, 0, 0, auraR);
      ag.addColorStop(0, ch.aura || 'rgba(110, 235, 255, 0.42)');
      ag.addColorStop(1, 'rgba(110, 235, 255, 0)');
      ctx.fillStyle = ag;
      ctx.beginPath(); ctx.arc(0, 0, auraR, 0, Math.PI * 2); ctx.fill();

      // Render ultra-detailed 3D transparent sprite + equipped accessory when selected!
      if (sprite && sprite.complete && sprite.naturalWidth > 0) {
        const size = mode === 'menu' ? Math.min(200, Math.max(150, H * 0.25)) : 82;
        const sx = 1 + (player.squash - 1) * 0.4;
        const sy = 1 / sx;
        ctx.scale(sx, sy);
        drawAccessoryBack(accId, size);
        ctx.drawImage(sprite, -size * 0.5, -size * 0.5, size, size);
        drawAccessoryFront(accId, size);
        if (shieldCharges > 0 || invulnTimer > 0) {
          const sr = size * 0.52 + Math.sin(time * 8) * 3;
          ctx.strokeStyle = invulnTimer > 0 ? 'rgba(255,245,150,0.92)' : 'rgba(92,242,255,0.9)';
          ctx.fillStyle = invulnTimer > 0 ? 'rgba(255,245,150,0.16)' : 'rgba(92,242,255,0.14)';
          ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(0, 0, sr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
        return;
      }

      // Stylized procedural fallback for secondary unlockable characters
      const scale = mode === 'menu' ? 1.85 : 1.15;
      ctx.scale(scale, scale);
      const wingFlap = Math.sin(time * 16) * (player.flapAnim > 0 ? 0.65 : 0.25);

      ctx.fillStyle = ch.accent; ctx.strokeStyle = '#132145'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-16, 2); ctx.lineTo(-32, -8); ctx.lineTo(-26, 4); ctx.lineTo(-31, 13); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ch.body; ctx.beginPath(); ctx.ellipse(0, 0, 22, 18.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ch.belly; ctx.beginPath(); ctx.ellipse(7, 4, 13.5, 11.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(-5, 3); ctx.rotate(wingFlap);
      ctx.fillStyle = ch.wing; ctx.beginPath(); ctx.ellipse(-6, 0, 12, 7, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#1e1036'; ctx.beginPath(); ctx.ellipse(10, -3, 7.2, 8.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a04dff'; ctx.beginPath(); ctx.arc(10.5, -1, 4.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(12.2, -5.8, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    function update(dt) {
      time += dt;
      player.squash += (1 - player.squash) * Math.min(1, dt * 10);
      const w = getWorld();

      if (mode === 'menu') {
        worldScroll += 40 * dt;
        player.x = W * 0.5;
        player.y = H * 0.4;
        if (Math.random() < 0.65) {
          const tr = getTrail();
          particles.push({
            x: player.x - 44, y: player.y + Math.sin(time * 3.1) * 11 + (Math.random() - 0.5) * 34,
            vx: -70 - Math.random() * 65, vy: (Math.random() - 0.5) * 32,
            life: 0.92, maxLife: 0.92, r: 5 + Math.random() * 5.5,
            color: tr.colors[Math.floor(Math.random() * tr.colors.length)],
            glow: true
          });
        }
      } else if (mode === 'playing') {
        const speedBoost = 1 + Math.min(0.22, Math.floor(runScore / 10) * 0.04);
        const speed = w.speed * (state.easyMode ? 0.86 : 1) * speedBoost;
        if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
        if (magnetTimer > 0) magnetTimer = Math.max(0, magnetTimer - dt);
        if (doubleCoinsTimer > 0) doubleCoinsTimer = Math.max(0, doubleCoinsTimer - dt);
        if (coinStreakTimer > 0) { coinStreakTimer -= dt; if (coinStreakTimer <= 0) coinStreak = 0; }
        updatePowerupsHUD();
        worldScroll += speed * dt;
        if (pulseCooldown > 0) pulseCooldown = Math.max(0, pulseCooldown - dt);
        if (player.flapAnim > 0) player.flapAnim = Math.max(0, player.flapAnim - dt * 3);

        if (pulseCooldown > 0) {
          pulseBtn.classList.add('cooling');
          pulseLabel.textContent = `Recargando ${pulseCooldown.toFixed(1)}s`;
          pulseCdBar.style.width = `${((PULSE_CD_MAX - pulseCooldown) / PULSE_CD_MAX) * 100}%`;
        } else {
          pulseBtn.classList.remove('cooling');
          pulseLabel.textContent = 'Pulso de Viento (Shift)';
          pulseCdBar.style.width = '100%';
        }

        player.vy += (state.easyMode ? 760 : 920) * dt;
        player.y += player.vy * dt;
        player.rot = Math.max(-0.5, Math.min(0.8, player.vy / 460));

        if (Math.random() < 0.85) {
          const tr = getTrail();
          particles.push({
            x: player.x - 24, y: player.y + (Math.random() - 0.5) * 18,
            vx: -speed * 0.42, vy: (Math.random() - 0.5) * 32,
            life: 0.58, maxLife: 0.58, r: 4.5 + Math.random() * 4.5,
            color: tr.colors[Math.floor(Math.random() * tr.colors.length)],
            glow: true
          });
        }

        if (player.y - player.r < 0) { player.y = player.r; player.vy = 0; }
        if (player.y + player.r > H) {
          if (invulnTimer > 0) {
            player.y = H - player.r - 4; player.vy = -260;
          } else if (shieldCharges > 0) {
            shieldCharges = 0; invulnTimer = 1.4; screenShake = 11; sfx.pulse();
            player.y = Math.min(H * 0.55, H - player.r - 40); player.vy = -290;
            addFloatingText(player.x, player.y - 38, '🛡️ ¡SALVADO!', '#5cf2ff', 1.25);
            for (let k = 0; k < 16; k++) {
              const a = (Math.PI * 2 * k) / 16;
              particles.push({ x: player.x, y: player.y, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, life: 0.45, maxLife: 0.45, r: 4.5, color: '#5cf2ff' });
            }
          } else { finishRun(); return; }
        }

        spawnTimer -= dt;
        if (spawnTimer <= 0) { spawnPillar(); spawnTimer = Math.max(1.22, 345 / speed); }

        for (let i = pillars.length - 1; i >= 0; i--) {
          const p = pillars[i]; p.x -= speed * dt;
          if (p.pulsed > 0) p.pulsed -= dt;
          if (!p.passed && p.x + p.w < player.x) {
            p.passed = true; runScore += 1; liveScoreEl.textContent = runScore; sfx.score();
            liveScoreEl.classList.remove('pop'); void liveScoreEl.offsetWidth; liveScoreEl.classList.add('pop');
            if (runScore > 0 && runScore % 10 === 0) addFloatingText(player.x + 28, player.y - 36, `¡${runScore} PTS!`, '#7cf7ff', 1.25);
          }
          const hr = player.r * 0.62;
          const withinX = player.x + hr > p.x && player.x - hr < p.x + p.w;
          if (withinX && (player.y - hr < p.gapY - p.gap * 0.5 || player.y + hr > p.gapY + p.gap * 0.5)) {
            if (invulnTimer > 0) {
              // Invulnerable right after shield break
            } else if (shieldCharges > 0) {
              shieldCharges = 0; invulnTimer = 1.4; screenShake = 11; sfx.pulse();
              player.y = p.gapY; player.vy = -140;
              addFloatingText(player.x, player.y - 38, '🛡️ ¡SALVADO!', '#5cf2ff', 1.25);
              for (let k = 0; k < 16; k++) {
                const a = (Math.PI * 2 * k) / 16;
                particles.push({ x: player.x, y: player.y, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, life: 0.45, maxLife: 0.45, r: 4.5, color: '#5cf2ff' });
              }
            } else { finishRun(); return; }
          }
          if (p.x + p.w < -45) pillars.splice(i, 1);
        }

        for (let i = collectibles.length - 1; i >= 0; i--) {
          const c = collectibles[i];
          if (c.magnet || (magnetTimer > 0 && (c.type === 'coin' || c.type === 'gem') && Math.hypot(c.x - player.x, c.y - player.y) < 290)) {
            const dx = player.x - c.x, dy = player.y - c.y, d = Math.max(1, Math.hypot(dx, dy));
            c.x += (dx / d) * 540 * dt; c.y += (dy / d) * 540 * dt;
          } else c.x -= speed * dt;

          if (!c.collected && Math.hypot(c.x - player.x, c.y - player.y) < player.r + 18) {
            c.collected = true;
            if (c.type === 'coin') {
              const gain = doubleCoinsTimer > 0 ? 2 : 1;
              runCoins += gain; coinStreak += 1; coinStreakTimer = 2.6; sfx.coin();
              addFloatingText(c.x, c.y - 16, `+${gain}${coinStreak >= 5 ? ' 🔥' : ''}`, doubleCoinsTimer > 0 ? '#ff9d42' : '#ffe45e', doubleCoinsTimer > 0 ? 1.1 : 0.95);
            } else if (c.type === 'shield') {
              shieldCharges = 1; sfx.gem(); addFloatingText(c.x, c.y - 20, '🛡️ ¡ESCUDO!', '#5cf2ff', 1.15);
            } else if (c.type === 'magnet') {
              magnetTimer = 6.0; sfx.gem(); addFloatingText(c.x, c.y - 20, '🧲 ¡IMÁN 6s!', '#ffe45e', 1.15);
            } else if (c.type === 'double') {
              doubleCoinsTimer = 7.0; sfx.gem(); addFloatingText(c.x, c.y - 20, '×2 MONEDAS 7s', '#ff9d42', 1.15);
            } else {
              runGems += 1; sfx.gem(); addFloatingText(c.x, c.y - 16, '+1 💎', '#7cf7ff', 1.05);
            }
            for (let k = 0; k < 9; k++) {
              const a = (Math.PI * 2 * k) / 9;
              particles.push({ x: c.x, y: c.y, vx: Math.cos(a) * 100, vy: Math.sin(a) * 100, life: 0.36, maxLife: 0.36, r: 3.5, color: c.type === 'coin' ? '#ffe45e' : '#7cf7ff' });
            }
          }
          if (c.collected || c.x < -50) collectibles.splice(i, 1);
        }
      }

      if (pulseWave) { pulseWave.r += 720 * dt; pulseWave.alpha -= 1.8 * dt; if (pulseWave.alpha <= 0) pulseWave = null; }
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
      for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i]; ft.y += ft.vy * dt; ft.life -= dt;
        if (ft.life <= 0) floatingTexts.splice(i, 1);
      }
      if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 28);
    }

    function render() {
      const w = getWorld();
      ctx.save();
      if (screenShake > 0) ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
      drawBackground(w);
      for (const p of pillars) drawPillar(p, w);
      for (const c of collectibles) drawCollectible(c);
      if (pulseWave) {
        ctx.save();
        ctx.strokeStyle = `rgba(124, 247, 255, ${Math.max(0, pulseWave.alpha)})`; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.arc(pulseWave.x, pulseWave.y, pulseWave.r, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        if (pt.glow) {
          ctx.shadowColor = pt.color;
          ctx.shadowBlur = 10;
        }
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
        if (pt.glow) ctx.shadowBlur = 0;
      }
      ctx.globalAlpha = 1;
      drawPlayer();
      for (const ft of floatingTexts) {
        const alpha = Math.max(0, ft.life / ft.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `900 ${Math.round(18 * ft.scale)}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#0c1d4a';
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }
      ctx.restore();
    }

    function loop(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.04, (ts - lastTs) / 1000);
      lastTs = ts;
      update(dt); render();
      rafId = requestAnimationFrame(loop);
    }

    // Modals
    const modalBackdrop = document.getElementById('modalBackdrop');
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');
    function closeModal() { modalBackdrop.classList.remove('open'); }
    function spend(amount, type) {
      if (type === 'coins' && state.coins >= amount) { state.coins -= amount; return true; }
      if (type === 'gems' && state.gems >= amount) { state.gems -= amount; return true; }
      showToast(type === 'coins' ? 'Faltan monedas' : 'Faltan cristales'); return false;
    }

    function openModal(kind) {
      ensureAudio(); sfx.click(); modalBody.innerHTML = '';

      if (kind === 'worlds') {
        modalTitle.innerHTML = '🌋 Mundos Épicos';
        WORLDS.forEach(w => {
          const unlocked = state.unlockedWorlds.includes(w.id);
          const selected = state.selectedWorld === w.id;
          const img = w.imgId ? document.getElementById(w.imgId) : null;
          const bgStyle = img && img.src ? `background-image:url('${img.src}');` : `background:linear-gradient(135deg,${w.sky[0]},${w.sky[2]});`;
          const card = document.createElement('div');
          card.className = 'item-card' + (selected ? ' selected' : '');
          card.innerHTML = `
            <div class="item-left">
              <div class="swatch-badge" style="${bgStyle}">${img ? '' : w.icon}</div>
              <div class="item-info"><div class="item-name">${w.name}</div><div class="item-desc">${w.desc}</div></div>
            </div>
            <button class="action-btn ${selected ? 'active-tag' : ''}">${selected ? 'Activo' : unlocked ? 'Elegir' : `${w.unlockCost} ${w.costType === 'coins' ? '🪙' : '💎'}`}</button>
          `;
          card.querySelector('button').addEventListener('click', () => {
            if (unlocked) { state.selectedWorld = w.id; sfx.click(); showToast(`Mundo: ${w.name}`); }
            else if (spend(w.unlockCost, w.costType)) { state.unlockedWorlds.push(w.id); state.selectedWorld = w.id; sfx.gem(); showToast(`¡Desbloqueaste ${w.name}!`); }
            saveState(); updateHUD(); openModal('worlds');
          });
          modalBody.appendChild(card);
        });
      } else if (kind === 'chars') {
        modalTitle.innerHTML = '🐾 Personajes';
        const grid = document.createElement('div');
        grid.className = 'chars-grid';
        modalBody.appendChild(grid);
        CHARS.forEach(c => {
          const unlocked = state.unlockedChars.includes(c.id);
          const selected = state.selectedChar === c.id;
          const spr = c.spriteId ? document.getElementById(c.spriteId) : null;
          const bgStyle = spr && spr.src ? `background-image:url('${spr.src}');background-size:contain;background-repeat:no-repeat;background-color:${c.body};` : `background:${c.body};`;
          const card = document.createElement('div');
          card.className = 'item-card' + (selected ? ' selected' : '');
          card.innerHTML = `
            <div class="item-left">
              <div class="swatch-badge" style="${bgStyle}">${spr ? '' : (unlocked ? c.icon : '❓')}</div>
              <div class="item-info"><div class="item-name">${c.name}</div><div class="item-desc">${c.desc}</div></div>
            </div>
            <button class="action-btn ${selected ? 'active-tag' : ''}">${selected ? 'Activo' : unlocked ? 'Elegir' : `${c.cost} ${c.costType === 'coins' ? '🪙' : '💎'}`}</button>
          `;
          card.querySelector('button').addEventListener('click', () => {
            if (unlocked) { state.selectedChar = c.id; sfx.click(); }
            else if (spend(c.cost, c.costType)) { state.unlockedChars.push(c.id); state.selectedChar = c.id; sfx.gem(); showToast(`¡Desbloqueaste a ${c.name}!`); }
            saveState(); updateHUD(); openModal('chars');
          });
          grid.appendChild(card);
        });
      } else if (kind === 'customize') {
        modalTitle.innerHTML = '🥽 Personaliza';
        const tabs = document.createElement('div'); tabs.className = 'sub-tabs';
        tabs.innerHTML = `<button class="sub-tab ${customizeTab === 'acc' ? 'active' : ''}" data-t="acc">Accesorios</button><button class="sub-tab ${customizeTab === 'trail' ? 'active' : ''}" data-t="trail">Estelas</button>`;
        tabs.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { customizeTab = b.dataset.t; openModal('customize'); }));
        modalBody.appendChild(tabs);
        const isAcc = customizeTab === 'acc', list = isAcc ? ACCESSORIES : TRAILS;
        list.forEach(item => {
          const unlocked = isAcc ? state.unlockedAcc.includes(item.id) : state.unlockedTrails.includes(item.id);
          const selected = isAcc ? state.selectedAcc === item.id : state.selectedTrail === item.id;
          const swatchBg = (!isAcc && Array.isArray(item.colors))
            ? `linear-gradient(135deg, ${item.colors.join(', ')})`
            : 'rgba(124,210,255,0.2)';
          const card = document.createElement('div'); card.className = 'item-card' + (selected ? ' selected' : '');
          card.innerHTML = `
            <div class="item-left">
              <div class="swatch-badge" style="background:${swatchBg};">${item.icon}</div>
              <div class="item-info"><div class="item-name">${item.name}</div><div class="item-desc">${item.desc}</div></div>
            </div>
            <button class="action-btn ${selected ? 'active-tag' : ''}">${selected ? 'Activo' : unlocked ? 'Usar' : `${item.cost} ${item.costType === 'coins' ? '🪙' : '💎'}`}</button>
          `;
          card.querySelector('button').addEventListener('click', () => {
            if (unlocked) {
              if (isAcc) { state.selectedAcc = item.id; showToast(`Equipado: ${item.name}`); }
              else { state.selectedTrail = item.id; showToast(`Estela activa: ${item.name}`); }
              sfx.click();
            } else if (spend(item.cost, item.costType)) {
              if (isAcc) { state.unlockedAcc.push(item.id); state.selectedAcc = item.id; showToast(`Equipado: ${item.name}`); }
              else { state.unlockedTrails.push(item.id); state.selectedTrail = item.id; showToast(`Estela activa: ${item.name}`); }
              sfx.gem();
            }
            saveState(); updateHUD(); openModal('customize');
          });
          modalBody.appendChild(card);
        });
      } else if (kind === 'challenges') {
        modalTitle.innerHTML = '🎁 Retos Diarios';
        [
          { id: 'd_runs', name: 'Calentamiento', desc: 'Juega 3 partidas.', prog: state.totalRuns, target: 3, reward: 25, rType: 'coins' },
          { id: 'd_pulse', name: 'Ráfaga de Poder', desc: 'Usa Pulso de Viento 3 veces.', prog: state.totalPulses, target: 3, reward: 4, rType: 'gems' },
          { id: 'd_score', name: 'Vuelo Alto', desc: 'Alcanza 8 puntos en una partida.', prog: state.bestScore, target: 8, reward: 45, rType: 'coins' }
        ].forEach(d => {
          const claimed = state.claimedChallenges.includes(d.id), done = d.prog >= d.target, pct = Math.min(100, (d.prog / d.target) * 100);
          const card = document.createElement('div'); card.className = 'item-card';
          card.innerHTML = `<div class="item-info" style="flex:1;"><div class="item-name">${d.name}</div><div class="item-desc">${d.desc} (${Math.min(d.prog, d.target)}/${d.target})</div><div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${pct}%;"></div></div></div><button class="action-btn ${claimed ? 'secondary' : ''}" ${(!done || claimed) ? 'disabled' : ''}>${claimed ? 'Listo' : `+${d.reward} ${d.rType === 'coins' ? '🪙' : '💎'}`}</button>`;
          card.querySelector('button').addEventListener('click', () => {
            if (!done || claimed) return; state.claimedChallenges.push(d.id);
            if (d.rType === 'coins') { state.coins += d.reward; state.totalCoinsEarned += d.reward; } else { state.gems += d.reward; state.totalGemsEarned += d.reward; }
            sfx.gem(); showToast('¡Recompensa reclamada!'); saveState(); updateHUD(); openModal('challenges');
          });
          modalBody.appendChild(card);
        });
      } else if (kind === 'events') {
        modalTitle.innerHTML = '👑 Eventos Especiales';
        if (!Array.isArray(state.claimedEvents)) state.claimedEvents = state.eventClaimed ? ['castillo_20'] : [];
        EVENTS.forEach(ev => {
          const val = state[ev.stat] || 0;
          const claimed = state.claimedEvents.includes(ev.id);
          const done = val >= ev.target;
          const pct = Math.min(100, (val / ev.target) * 100);
          const rewardParts = [];
          if (ev.rewardGems) rewardParts.push(`+${ev.rewardGems} 💎`);
          if (ev.rewardCoins) rewardParts.push(`+${ev.rewardCoins} 🪙`);
          if (ev.rewardStars) rewardParts.push(`+${ev.rewardStars} ⭐`);
          const card = document.createElement('div');
          card.className = 'item-card' + (done && !claimed ? ' selected' : '');
          card.innerHTML = `<div class="item-left" style="flex:1;"><div class="swatch-badge" style="background:rgba(255,228,94,0.18);">${ev.icon}</div><div class="item-info" style="flex:1;"><div class="item-name">${ev.name}</div><div class="item-desc">${ev.desc} (${Math.min(val, ev.target)}/${ev.target})</div><div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${pct}%;"></div></div></div></div><button class="action-btn ${claimed ? 'secondary' : done ? 'active-tag' : ''}" ${(!done || claimed) ? 'disabled' : ''}>${claimed ? 'Listo' : rewardParts.join(' ')}</button>`;
          card.querySelector('button').addEventListener('click', () => {
            if (!done || claimed) return;
            state.claimedEvents.push(ev.id);
            if (ev.id === 'castillo_20') state.eventClaimed = true;
            if (ev.rewardGems) { state.gems += ev.rewardGems; state.totalGemsEarned += ev.rewardGems; }
            if (ev.rewardCoins) { state.coins += ev.rewardCoins; state.totalCoinsEarned += ev.rewardCoins; }
            if (ev.rewardStars) { state.stars += ev.rewardStars; }
            sfx.gem();
            showToast(`👑 ¡Evento completado: ${rewardParts.join(' ')}!`);
            saveState(); updateHUD(); openModal('events');
          });
          modalBody.appendChild(card);
        });
      } else if (kind === 'records') {
        modalTitle.innerHTML = '🏆 Récords y Logros';
        const tabs = document.createElement('div'); tabs.className = 'sub-tabs';
        tabs.innerHTML = `<button class="sub-tab ${recordsTab === 'lb' ? 'active' : ''}" data-t="lb">Tabla Mundial</button><button class="sub-tab ${recordsTab === 'ach' ? 'active' : ''}" data-t="ach">Logros</button>`;
        tabs.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { recordsTab = b.dataset.t; openModal('records'); }));
        modalBody.appendChild(tabs);
        if (recordsTab === 'lb') {
          [{ name: 'AeroMax_SV', score: 48 }, { name: 'LunaSky', score: 37 }, { name: 'DracoPro', score: 29 }, { name: 'Estela23', score: 23 }, { name: 'Tú (' + getChar().name + ')', score: state.bestScore, me: true }]
            .sort((a, b) => b.score - a.score).forEach((r, i) => {
              const el = document.createElement('div'); el.className = 'lb-row' + (r.me ? ' me' : '');
              el.innerHTML = `<span>#${i + 1} · ${r.name}</span><span style="color:#ffe45e;">${r.score} pts</span>`;
              modalBody.appendChild(el);
            });
        } else {
          ACHIEVEMENTS.forEach(a => {
            const val = state[a.stat] || 0, claimed = state.claimedAchievements.includes(a.id), done = val >= a.target, pct = Math.min(100, (val / a.target) * 100);
            const card = document.createElement('div'); card.className = 'item-card';
            card.innerHTML = `<div class="item-left" style="flex:1;"><div class="swatch-badge" style="background:rgba(255,228,94,0.18);">${a.icon}</div><div class="item-info" style="flex:1;"><div class="item-name">${a.name}</div><div class="item-desc">${a.desc} (${Math.min(val, a.target)}/${a.target})</div><div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${pct}%;"></div></div></div></div><button class="action-btn ${claimed ? 'secondary' : ''}" ${(!done || claimed) ? 'disabled' : ''}>${claimed ? 'Listo' : `+${a.reward} ${a.rType === 'coins' ? '🪙' : '💎'}`}</button>`;
            card.querySelector('button').addEventListener('click', () => {
              if (!done || claimed) return; state.claimedAchievements.push(a.id);
              if (a.rType === 'coins') { state.coins += a.reward; state.totalCoinsEarned += a.reward; } else { state.gems += a.reward; state.totalGemsEarned += a.reward; }
              sfx.gem(); showToast(`🏆 ¡Logro: ${a.name}!`); saveState(); updateHUD(); openModal('records');
            });
            modalBody.appendChild(card);
          });
        }
      } else if (kind === 'shop') {
        modalTitle.innerHTML = '🛍️ Tienda';
        modalBody.innerHTML = `
          <div class="item-card" style="border-color:#7cf7ff;">
            <div class="item-left">
              <div class="swatch-badge" style="background:linear-gradient(135deg,#1ea7f2,#5b25c4);">🎬</div>
              <div class="item-info">
                <div class="item-name">Cofre Gratis (+25 Monedas)</div>
                <div class="item-desc">Mira un video corto de AdMob para sumar monedas.</div>
              </div>
            </div>
            <button class="action-btn active-tag" id="shopAdCoinsBtn">Ver video</button>
          </div>
          <div class="shop-grid">
            <div class="shop-pack">
              <div class="chest">🎁</div>
              <div class="pack-name">Pack Inicial</div>
              <div class="pack-loot">🪙 +500<br>💎 +50</div>
              <button class="soon-pill" data-soon="Pack Inicial">Pronto</button>
            </div>
            <div class="shop-pack featured">
              <div class="chest">👑</div>
              <div class="pack-name">Pack Pro</div>
              <div class="pack-loot">🪙 +2,000<br>💎 +250</div>
              <button class="soon-pill" data-soon="Pack Pro">Pronto</button>
            </div>
            <div class="shop-pack">
              <div class="chest">💎</div>
              <div class="pack-name">Pack Épico</div>
              <div class="pack-loot">🪙 +5,000<br>💎 +600</div>
              <button class="soon-pill" data-soon="Pack Épico">Pronto</button>
            </div>
          </div>
        `;
        const adBtn = document.getElementById('shopAdCoinsBtn');
        if (adBtn) {
          adBtn.addEventListener('click', () => {
            SkyBuddyAdMob.showRewarded(() => {
              state.coins += 25; state.totalCoinsEarned += 25; saveState(); updateHUD();
              sfx.gem(); showToast('¡+25 Monedas ganadas! 🪙');
            });
          });
        }
        modalBody.querySelectorAll('[data-soon]').forEach(b => {
          b.addEventListener('click', () => showToast(`${b.dataset.soon}: disponible al conectar pagos en Google Play.`));
        });
      } else if (kind === 'powers') {
        modalTitle.innerHTML = '⚡ Poderes';
        modalBody.innerHTML = `
          <div class="powers-grid">
            <div class="power-tile">
              <div class="p-ico">🧲</div>
              <div class="p-name">Imán</div>
              <div class="p-desc">Atrae monedas y gemas por 6 s.</div>
              <div class="p-ok">Activo ✓</div>
            </div>
            <div class="power-tile">
              <div class="p-ico">🛡️</div>
              <div class="p-name">Escudo</div>
              <div class="p-desc">Te salva de 1 golpe (pilar o suelo).</div>
              <div class="p-ok">Activo ✓</div>
            </div>
            <div class="power-tile">
              <div class="p-ico">💨</div>
              <div class="p-name">Pulso</div>
              <div class="p-desc">Abre pilares y jala monedas.</div>
              <div class="p-ok">Activo ✓</div>
            </div>
          </div>
          <div class="item-card" style="margin-top:4px;border-color:#ff9d42;">
            <div class="item-left">
              <div class="swatch-badge" style="background:linear-gradient(135deg,#ff7b00,#8f1d78);">×2</div>
              <div class="item-info">
                <div class="item-name">×2 Monedas</div>
                <div class="item-desc">Duplica cada moneda recogida durante 7 segundos en vuelo.</div>
              </div>
            </div>
            <span class="action-btn active-tag">En vuelo</span>
          </div>
        `;
      } else if (kind === 'settings') {
        modalTitle.innerHTML = '⚙️ Ajustes';
        modalBody.innerHTML = `
          <div class="setting-row"><span>Música ambiental suave</span><button class="action-btn ${state.musicOn ? 'active-tag' : 'secondary'}" id="setMusicToggle">${state.musicOn ? 'Activada' : 'Apagada'}</button></div>
          <div class="setting-row"><span>Efectos de sonido</span><button class="action-btn ${state.soundOn ? 'active-tag' : 'secondary'}" id="setSoundToggle">${state.soundOn ? 'Activado' : 'Silencio'}</button></div>
          <div class="setting-row"><span>Modo brisa suave (más fácil)</span><button class="action-btn ${state.easyMode ? 'active-tag' : 'secondary'}" id="setEasyToggle">${state.easyMode ? 'Sí' : 'No'}</button></div>
          <div class="setting-row"><span>Récord personal</span><span style="color:#ffe45e;font-weight:900;">${state.bestScore} pts</span></div>
          <div class="setting-row"><span>Reiniciar progreso</span><button class="danger-btn" id="setResetBtn">Restablecer</button></div>
        `;
        document.getElementById('setMusicToggle').addEventListener('click', () => { state.musicOn = !state.musicOn; if (state.musicOn) startAmbientMusic(); else stopMusicTimer(); saveState(); updateHUD(); openModal('settings'); });
        document.getElementById('setSoundToggle').addEventListener('click', () => { state.soundOn = !state.soundOn; saveState(); updateHUD(); openModal('settings'); });
        document.getElementById('setEasyToggle').addEventListener('click', () => { state.easyMode = !state.easyMode; saveState(); openModal('settings'); });
        document.getElementById('setResetBtn').addEventListener('click', () => { state = { ...defaultState }; saveState(); updateHUD(); openModal('settings'); showToast('Progreso restablecido'); });
      }
      modalBackdrop.classList.add('open');
    }

    document.getElementById('playBtn').addEventListener('click', startRun);
    document.getElementById('rewardDoubleBtn').addEventListener('click', () => {
      if (runCoins <= 0) return;
      const rBtn = document.getElementById('rewardDoubleBtn');
      rBtn.disabled = true;
      SkyBuddyAdMob.showRewardedDoubleCoins(() => {
        state.coins += runCoins;
        state.totalCoinsEarned += runCoins;
        document.getElementById('goCoins').textContent = `+${runCoins * 2}`;
        rBtn.textContent = '✅ ¡Monedas duplicadas!';
        sfx.gem();
        showToast(`🎉 +${runCoins} monedas extra`);
        runCoins = 0;
        saveState();
        updateHUD();
      });
    });
    document.getElementById('retryBtn').addEventListener('click', startRun);
    document.getElementById('goMenuBtn').addEventListener('click', () => { sfx.click(); setMode('menu'); });
    document.getElementById('pauseMenuBtn').addEventListener('click', () => { sfx.click(); setMode('menu'); });
    document.getElementById('resumeBtn').addEventListener('click', () => { sfx.click(); setMode('playing'); });
    document.getElementById('pauseBtn').addEventListener('click', () => { if (mode === 'playing') setMode('paused'); else if (mode === 'paused') setMode('playing'); });
    document.getElementById('musicBtn').addEventListener('click', () => {
      state.musicOn = !state.musicOn;
      if (state.musicOn) { startAmbientMusic(); showToast('🎵 Música suave activada'); }
      else { stopMusicTimer(); showToast('🔇 Música silenciada'); }
      saveState(); updateHUD();
    });
    document.getElementById('soundBtn').addEventListener('click', () => { state.soundOn = !state.soundOn; saveState(); updateHUD(); if (state.soundOn) sfx.click(); });
    document.addEventListener('pointerdown', () => { if (state.musicOn) startAmbientMusic(); }, { once: true });
    document.getElementById('settingsBtn').addEventListener('click', () => openModal('settings'));
    const rtBtn = document.getElementById('recordsTopBtn'); if (rtBtn) rtBtn.addEventListener('click', () => openModal('records'));
    document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
    modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) closeModal(); });
    document.querySelectorAll('.nav-card-btn').forEach(btn => btn.addEventListener('click', () => openModal(btn.dataset.modal)));
    pulseBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); triggerWindPulse(); });
    canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (mode === 'playing') flap(); });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (mode === 'playing') { e.preventDefault(); flap(); }
        else if (mode === 'gameover' && e.code === 'Space') { e.preventDefault(); startRun(); }
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyX') {
        if (mode === 'playing') triggerWindPulse();
      } else if (e.code === 'Escape') {
        if (modalBackdrop.classList.contains('open')) closeModal();
        else if (mode === 'playing') setMode('paused');
        else if (mode === 'paused') setMode('playing');
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pauseAudioForBackground();
      else resumeAudioFromBackground();
    });
    window.addEventListener('pagehide', pauseAudioForBackground);
    window.addEventListener('blur', pauseAudioForBackground);
    window.addEventListener('pageshow', resumeAudioFromBackground);
    window.addEventListener('focus', resumeAudioFromBackground);
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
      try {
        window.Capacitor.Plugins.App.addListener('appStateChange', ({ isActive }) => {
          if (isActive) resumeAudioFromBackground();
          else pauseAudioForBackground();
        });
      } catch {}
    }

    window.addEventListener('resize', resize);
    window.onload = () => {
      initMotes(); resize(); updateHUD(); setMode('menu');
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(loop);
    };
  
    const goShareBtn = document.getElementById('goShareBtn');
    if (goShareBtn) {
      goShareBtn.addEventListener('click', () => {
        const text = `¡Hice ${runScore} puntos en SKYBUDDY (récord: ${state.bestScore})! ¿Puedes superarme? 🚀`;
        if (navigator.share) {
          navigator.share({ title: 'SKYBUDDY', text }).catch(() => {});
        } else if (navigator.clipboard) {
          navigator.clipboard.writeText(text).then(() => showToast('Récord copiado para compartir')).catch(() => showToast(text));
        } else {
          showToast(text);
        }
      });
    }

})();
