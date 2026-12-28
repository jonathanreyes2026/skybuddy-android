/**
 * Configuración centralizada de Google AdMob para SKYBUDDY (Pacífico Games).
 *
 * IDs reales de SKYBUDDY. El workflow los aplica también a la configuración web y al manifiesto Android.
 */
export const ADMOB_CONFIG = {
  testMode: false,
  appId: 'ca-app-pub-7829911765906889~4367721387',
  bannerId: 'ca-app-pub-7829911765906889/2677806510',
  interstitialId: 'ca-app-pub-7829911765906889/9490626879',
  rewardedId: 'ca-app-pub-7829911765906889/7833609477',
  // Frecuencia anti-spam para intersticiales (solo en Game Over, nunca durante el vuelo)
  interstitialEveryRuns: 3,
  interstitialCooldownMs: 45000
};
