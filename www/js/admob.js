(function () {
  const ADMOB_CONFIG = window.SKYBUDDY_CONFIG;
  const SkyBuddyAdMob = {
    native: () => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) || null,
    initialized: false,
    lastInterstitialAt: 0,
    runsSinceInterstitial: 0,
    currentMode: 'menu',
    bannerWanted: false,
    bannerEpoch: 0,
    interstitialEpoch: 0,
    setMode(mode) {
      this.currentMode = mode;
      if (mode !== 'menu') this.hideBanner();
      if (mode !== 'gameover') this.cancelPendingInterstitial();
    },
    cancelPendingInterstitial() { this.interstitialEpoch += 1; },
    async init() {
      if (this.initialized) return;
      this.initialized = true;
      const admob = this.native();
      if (!admob) return;
      try { await admob.initialize({ initializeForTesting: ADMOB_CONFIG.testMode }); } catch {}
    },
    async showMenuBanner() {
      if (this.currentMode !== 'menu') { this.hideBanner(); return; }
      const epoch = ++this.bannerEpoch;
      this.bannerWanted = true;
      const slot = document.getElementById('adBannerSlot');
      if (slot) slot.style.display = 'flex';
      const admob = this.native();
      if (!admob) return;
      try {
        await this.init();
        if (!this.bannerWanted || this.currentMode !== 'menu' || epoch !== this.bannerEpoch) { this.hideBanner(); return; }
        await admob.showBanner({ adId: ADMOB_CONFIG.bannerId, adSize: 'BANNER', position: 'BOTTOM_CENTER', margin: 10, isTesting: ADMOB_CONFIG.testMode });
        if (!this.bannerWanted || this.currentMode !== 'menu' || epoch !== this.bannerEpoch) {
          try { await admob.hideBanner(); } catch {}
          try { if (typeof admob.removeBanner === 'function') await admob.removeBanner(); } catch {}
        }
      } catch {}
    },
    async hideBanner() {
      this.bannerEpoch += 1;
      this.bannerWanted = false;
      const slot = document.getElementById('adBannerSlot');
      if (slot) slot.style.display = 'none';
      const admob = this.native();
      if (!admob) return;
      try { await admob.hideBanner(); } catch {}
      try { if (typeof admob.removeBanner === 'function') await admob.removeBanner(); } catch {}
    },
    openPreviewModal(title, desc, unitId, seconds, onDone) {
      const bd = document.getElementById('adPreviewBackdrop');
      const btn = document.getElementById('adPreviewCloseBtn');
      document.getElementById('adPreviewTitle').textContent = title;
      document.getElementById('adPreviewDesc').textContent = desc;
      document.getElementById('adPreviewUnit').textContent = unitId;
      bd.classList.add('open');
      let rem = seconds;
      btn.disabled = true;
      btn.textContent = `Espera ${rem}s...`;
      const iv = setInterval(() => {
        rem -= 1;
        if (rem <= 0) { clearInterval(iv); btn.disabled = false; btn.textContent = 'Cerrar y continuar'; }
        else { btn.textContent = `Espera ${rem}s...`; }
      }, 1000);
      btn.onclick = () => { clearInterval(iv); bd.classList.remove('open'); if (onDone) onDone(); };
    },
    async maybeShowInterstitial() {
      if (this.currentMode !== 'gameover') return;
      this.runsSinceInterstitial += 1;
      const now = Date.now();
      if (this.runsSinceInterstitial < ADMOB_CONFIG.interstitialEveryRuns) return;
      if (now - this.lastInterstitialAt < ADMOB_CONFIG.interstitialCooldownMs) return;
      this.runsSinceInterstitial = 0;
      this.lastInterstitialAt = now;
      const epoch = ++this.interstitialEpoch;
      const admob = this.native();
      if (admob) {
        try {
          await this.init();
          if (this.currentMode !== 'gameover' || epoch !== this.interstitialEpoch) return;
          await admob.prepareInterstitial({ adId: ADMOB_CONFIG.interstitialId, isTesting: ADMOB_CONFIG.testMode });
          if (this.currentMode !== 'gameover' || epoch !== this.interstitialEpoch) return;
          await admob.showInterstitial();
          return;
        } catch {}
      }
      if (this.currentMode !== 'gameover' || epoch !== this.interstitialEpoch) return;
      this.openPreviewModal('Intersticial entre partidas', 'Aparece solo en Game Over cada 3 partidas (con pausa anti-spam de 45s). Cero anuncios mientras vuelas.', ADMOB_CONFIG.interstitialId, 2, null);
    },
    async showRewarded(onReward) { return this.showRewardedDoubleCoins(onReward); },
    async showRewardedDoubleCoins(onReward) {
      const admob = this.native();
      if (admob) {
        try {
          await this.init();
          await admob.prepareRewardVideoAd({ adId: ADMOB_CONFIG.rewardedId, isTesting: ADMOB_CONFIG.testMode });
          const res = await admob.showRewardVideoAd();
          if (res && onReward) onReward();
          return;
        } catch {}
      }
      this.openPreviewModal('Video con recompensa', 'Al cerrar el anuncio de prueba recibirás tu recompensa.', ADMOB_CONFIG.rewardedId, 3, onReward);
    }
  };
  window.SkyBuddyAdMob = SkyBuddyAdMob;
})();
