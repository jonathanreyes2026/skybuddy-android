# Guía rápida: SKYBUDDY con Capacitor + Google AdMob

Este proyecto incluye el juego **SKYBUDDY** intacto (`www/index.html`) junto con la integración lista para Android de **@capacitor-community/admob** usando los **IDs oficiales de prueba de Google**.

## 1. Compilar e instalar desde tu celular Android (sin PC)

1. Crea un repositorio nuevo en **GitHub** (desde el navegador de tu celular).
2. Sube los archivos de este ZIP (incluyendo `.github/workflows/build-android.yml`, `www/`, `src/`, `package.json` y `capacitor.config.json`).
3. Ve a la pestaña **Actions** en GitHub → selecciona **Build SKYBUDDY Android APK** → pulsa **Run workflow**.
4. Cuando termine (marca verde), baja hasta **Artifacts** y descarga **`SKYBUDDY-debug-apk`**.
5. Descomprime e instala **`app-debug.apk`** en tu celular (activa *Instalar apps desconocidas* para tu navegador o gestor de archivos si Android lo pide).

## 2. Identificadores de prueba incluidos

- **App ID:** `ca-app-pub-3940256099942544~3347511713`
- **Banner (solo menú principal):** `ca-app-pub-3940256099942544/6300978111`
- **Intersticial (cada 3 partidas, pausa de 45s):** `ca-app-pub-3940256099942544/1033173712`
- **Recompensado (opcional ×2 monedas):** `ca-app-pub-3940256099942544/5224354917`

## 3. Qué falta para publicar en Google Play Store (Pacífico Games)

1. **Crear la app y los 3 bloques de anuncios en Google AdMob** (Banner, Intersticial y Recompensado).
2. **Reemplazar los IDs de prueba** por tus IDs reales en:
   - `www/index.html` (`ADMOB_CONFIG` y `testMode: false`)
   - `src/admob-config.js` (`ADMOB_CONFIG` y `testMode: false`)
   - `android/app/src/main/AndroidManifest.xml` (`com.google.android.gms.ads.APPLICATION_ID`)
   - `.github/workflows/build-android.yml`
3. **Subir `app-ads.txt`** en la raíz del sitio web registrado en Play Console (usa `app-ads.txt.template`).
4. **Publicar tu Política de Privacidad** y completar el formulario **Seguridad de los datos (Data Safety)** en Google Play Console declarando que la app usa Google AdMob (ID de publicidad y datos de rendimiento/diagnóstico).
5. **Configurar UMP (consentimiento GDPR)** en AdMob → Privacidad y mensajería si tu juego se distribuirá en Europa/Reino Unido.
6. **Generar el AAB firmado de producción** (`./gradlew bundleRelease`) con tu *keystore* y subirlo a Google Play Console.
