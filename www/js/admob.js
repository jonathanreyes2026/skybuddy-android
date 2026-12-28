/**
 * Servicio de integración de Google AdMob con Capacitor para SKYBUDDY.
 * - Banner pequeño únicamente en el menú principal.
 * - Intersticial ocasional solo en Game Over (con cooldown anti-spam).
 * - Video con recompensa opcional (x2 monedas).
 * - Cero anuncios durante el vuelo o dentro de los niveles.
 */
(function () {
  const ADMOB_CONFIG = window.SKYBUDDY_CONFIG;
    const SkyBuddyAdMob = {
      native: () => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) || null,
      initialized: false,
      lastInterstitialAt: 0,
      runsSinceInterstitial: 0,
      async init() {
        if (this.initialized) return;
        this.initialized = true;
        const admob = this.native();
        if (!admob) return;
        try {
          await admob.initialize({ initializeForTesting: ADMOB_CONFIG.testMode });
        } catch {}
      },
      async showMenuBanner() {
        const slot = document.getElementById('adBannerSlot');
        if (slot) slot.style.display = 'flex';
        const admob = this.native();
        if (!admob) return;
        try {
          await this.init();
          await admob.showBanner({
            adId: ADMOB_CONFIG.bannerId,
            adSize: 'BANNER',
            position: 'BOTTOM_CENTER',
            isTesting: ADMOB_CONFIG.testMode
          });
        } catch {}
      },
      async hideBanner() {
        const slot = document.getElementById('adBannerSlot');
        if (slot) slot.style.display = 'none';
        const admob = this.native();
        if (!admob) return;
        try { await admob.hideBanner(); } catch {}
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
          if (rem <= 0) {
            clearInterval(iv);
            btn.disabled = false;
            btn.textContent = 'Cerrar y continuar';
          } else {
            btn.textContent = `Espera ${rem}s...`;
          }
        }, 1000);
        btn.onclick = () => {
          clearInterval(iv);
          bd.classList.remove('open');
          if (onDone) onDone();
        };
      },
      async maybeShowInterstitial() {
        this.runsSinceInterstitial += 1;
        const now = Date.now();
        if (this.runsSinceInterstitial < ADMOB_CONFIG.interstitialEveryRuns) return;
        if (now - this.lastInterstitialAt < ADMOB_CONFIG.interstitialCooldownMs) return;
        this.runsSinceInterstitial = 0;
        this.lastInterstitialAt = now;

        const admob = this.native();
        if (admob) {
          try {
            await this.init();
            await admob.prepareInterstitial({ adId: ADMOB_CONFIG.interstitialId, isTesting: ADMOB_CONFIG.testMode });
            await admob.showInterstitial();
            return;
          } catch {}
        }
        this.openPreviewModal(
          'Intersticial entre partidas',
          'Aparece solo en Game Over cada 3 partidas (con pausa anti-spam de 45s). Cero anuncios mientras vuelas.',
          ADMOB_CONFIG.interstitialId,
          2,
          null
        );
      },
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
        this.openPreviewModal(
          'Video con recompensa (×2 Monedas)',
          'Al cerrar el anuncio de prueba se duplican las monedas ganadas en esta partida.',
          ADMOB_CONFIG.rewardedId,
          3,
          onReward
        );
      }
    };
    window.SkyBuddyAdMob = SkyBuddyAdMob;

})();
