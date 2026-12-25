import {
  AdMob,
  BannerAdPosition,
  BannerAdSize,
  AdmobConsentStatus
} from '@capacitor-community/admob';
import { ADMOB_CONFIG } from './admob-config.js';

let initialized = false;
let runsSinceInterstitial = 0;
let lastInterstitialAt = 0;

/**
 * Inicializa Google AdMob y solicita consentimiento de privacidad (UMP) cuando corresponde
 * (por ejemplo, usuarios en el EEE / Reino Unido / Suiza).
 */
export async function initAdMobWithConsent() {
  if (initialized) return;
  try {
    await AdMob.initialize({
      initializeForTesting: ADMOB_CONFIG.testMode
    });

    const consentInfo = await AdMob.requestConsentInfo();
    if (
      consentInfo.isConsentFormAvailable &&
      consentInfo.status === AdmobConsentStatus.REQUIRED
    ) {
      await AdMob.showConsentForm();
    }
    initialized = true;
  } catch (err) {
    console.warn('[SKYBUDDY AdMob] No se pudo inicializar en este entorno:', err);
  }
}

/**
 * 1. Banner pequeño solo en la parte inferior del menú principal.
 */
export async function showMainMenuBanner() {
  try {
    await initAdMobWithConsent();
    await AdMob.showBanner({
      adId: ADMOB_CONFIG.bannerId,
      adSize: BannerAdSize.BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: ADMOB_CONFIG.testMode
    });
  } catch (err) {
    console.warn('[SKYBUDDY AdMob] Error mostrando banner:', err);
  }
}

export async function hideBanner() {
  try {
    await AdMob.hideBanner();
  } catch {}
}

/**
 * 2. Anuncio intersticial ocasional en Game Over con enfriamiento anti-spam.
 */
export async function maybeShowGameOverInterstitial() {
  runsSinceInterstitial += 1;
  const now = Date.now();
  if (runsSinceInterstitial < ADMOB_CONFIG.interstitialEveryRuns) return false;
  if (now - lastInterstitialAt < ADMOB_CONFIG.interstitialCooldownMs) return false;

  runsSinceInterstitial = 0;
  lastInterstitialAt = now;

  try {
    await initAdMobWithConsent();
    await AdMob.prepareInterstitial({
      adId: ADMOB_CONFIG.interstitialId,
      isTesting: ADMOB_CONFIG.testMode
    });
    await AdMob.showInterstitial();
    return true;
  } catch (err) {
    console.warn('[SKYBUDDY AdMob] Intersticial no disponible:', err);
    return false;
  }
}

/**
 * 3. Anuncio recompensado opcional para duplicar las monedas de la partida.
 * Solo ejecuta onRewardEarned() si el usuario completa el anuncio correctamente.
 */
export async function showRewardedDoubleCoins(onRewardEarned) {
  try {
    await initAdMobWithConsent();
    await AdMob.prepareRewardVideoAd({
      adId: ADMOB_CONFIG.rewardedId,
      isTesting: ADMOB_CONFIG.testMode
    });
    const rewardItem = await AdMob.showRewardVideoAd();
    if (rewardItem && typeof onRewardEarned === 'function') {
      onRewardEarned(rewardItem);
      return true;
    }
    return false;
  } catch (err) {
    console.warn('[SKYBUDDY AdMob] Rewarded no completado:', err);
    return false;
  }
}
