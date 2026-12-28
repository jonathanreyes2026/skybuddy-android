/**
 * Configuración centralizada de SKYBUDDY — Pacífico Games
 *
 * IMPORTANTE:
 * - Mientras estés probando, mantén testMode en true para evitar tráfico inválido en AdMob.
 * - Antes de publicar en Google Play Store:
 *   1. Cambia testMode a false.
 *   2. Reemplaza appId en PRODUCTION_IDS con tu App ID real de AdMob (formato ca-app-pub-7829911765906889~XXXXXXXXXX).
 *   3. Actualiza también android-snippets/strings.xml (o android/app/src/main/res/values/strings.xml).
 */
(function () {
  const TEST_IDS = {
    appId: 'ca-app-pub-3940256099942544~3347511713',
    bannerId: 'ca-app-pub-3940256099942544/6300978111',
    interstitialId: 'ca-app-pub-3940256099942544/1033173712',
    rewardedId: 'ca-app-pub-3940256099942544/5224354917'
  };

  const PRODUCTION_IDS = {
    // App ID real de SKYBUDDY (Pacífico Games) en Google AdMob
    appId: 'ca-app-pub-7829911765906889~4367721387',
    // IDs reales de tus bloques de anuncios de SKYBUDDY (Pacífico Games)
    bannerId: 'ca-app-pub-7829911765906889/2677806510',       // SKYBUDDY_BANNER_MENU
    interstitialId: 'ca-app-pub-7829911765906889/9490626879', // SKYBUDDY_INTERSTITIAL
    rewardedId: 'ca-app-pub-7829911765906889/7833609477'      // SKYBUDDY_REWARDED_COINS
  };

  const testMode = false;
  const active = testMode ? TEST_IDS : PRODUCTION_IDS;

  window.SKYBUDDY_CONFIG = {
    appName: 'SKYBUDDY',
    packageId: 'com.pacificogames.skybuddy',
    storageKey: 'sky_buddy_admob_v7',
    testMode: testMode,
    appId: active.appId,
    bannerId: active.bannerId,
    interstitialId: active.interstitialId,
    rewardedId: active.rewardedId,
    // Control anti-spam: intersticial solo en Game Over cada 3 partidas y mínimo 45s entre anuncios
    interstitialEveryRuns: 3,
    interstitialCooldownMs: 45000
  };
})();
