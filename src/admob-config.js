/**
 * Configuración centralizada de Google AdMob para SKYBUDDY (Pacífico Games).
 *
 * Durante desarrollo utiliza SIEMPRE los identificadores de prueba oficiales de Google.
 * Antes de publicar en Google Play Store:
 *   1. Cambia testMode a false.
 *   2. Reemplaza appId, bannerId, interstitialId y rewardedId con tus IDs reales de AdMob.
 *   3. Actualiza también AndroidManifest.xml (meta-data APPLICATION_ID).
 */
export const ADMOB_CONFIG = {
  testMode: true,
  appId: 'ca-app-pub-3940256099942544~3347511713',
  bannerId: 'ca-app-pub-3940256099942544/6300978111',
  interstitialId: 'ca-app-pub-3940256099942544/1033173712',
  rewardedId: 'ca-app-pub-3940256099942544/5224354917',
  // Frecuencia anti-spam para intersticiales (solo en Game Over, nunca durante el vuelo)
  interstitialEveryRuns: 3,
  interstitialCooldownMs: 45000
};
