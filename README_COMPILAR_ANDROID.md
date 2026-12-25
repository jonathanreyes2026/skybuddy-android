# SKYBUDDY para Android con Capacitor y Google AdMob

Este repositorio contiene el juego en `www/index.html`, la integración Android con `@capacitor-community/admob` y los **IDs oficiales de prueba de Google** como valores predeterminados. La app no empezará a mostrar anuncios que generen ingresos hasta que registres la app y sus bloques en tu propia cuenta de AdMob y configures esos IDs.

## Probar la app

1. Ejecuta el workflow **Build SKYBUDDY Android APK** en GitHub Actions (o abre un pull request hacia `main`).
2. Descarga el artefacto `SKYBUDDY-debug-apk` cuando termine el workflow.
3. Instala `app-debug.apk` en un dispositivo Android. Esta es una compilación de depuración para pruebas, no la versión que se sube a producción en Google Play.
4. En modo de prueba usa exclusivamente los anuncios de prueba. No hagas clic en anuncios reales durante las pruebas.

## Configurar tu cuenta de AdMob

1. Inicia sesión en [Google AdMob](https://apps.admob.com/) con tu cuenta y registra una app Android con el mismo ID de paquete de Play Console: `com.pacificogames.skybuddy`.
2. Crea bloques de anuncios de tipo banner, intersticial y recompensado, y copia el ID de app y los tres IDs de bloque.
3. En GitHub, abre **Settings → Secrets and variables → Actions → Variables** del repositorio y crea estas cuatro variables (son IDs públicos de AdMob, no contraseñas):
   - `ADMOB_APP_ID`
   - `ADMOB_BANNER_ID`
   - `ADMOB_INTERSTITIAL_ID`
   - `ADMOB_REWARDED_ID`
4. Configura las cuatro variables juntas. El workflow las valida y aplica a `www/index.html`, `src/admob-config.js`, `capacitor.config.json` y al manifiesto Android generado. Si faltan todas, la compilación usa los IDs oficiales de prueba; si solo falta alguna, se mezclan IDs de prueba y de producción o los IDs pertenecen a editores distintos, la compilación falla para evitar una configuración accidental.
5. Ejecuta de nuevo el workflow después de guardar los cambios; por ahora genera un APK de depuración para comprobar la configuración, no un paquete de producción para Google Play.

Los IDs oficiales de prueba que se usan por defecto son:

- App: `ca-app-pub-3940256099942544~3347511713`
- Banner: `ca-app-pub-3940256099942544/6300978111`
- Intersticial: `ca-app-pub-3940256099942544/1033173712`
- Recompensado: `ca-app-pub-3940256099942544/5224354917`

## Publicación en Google Play

El workflow actual produce únicamente un **APK de depuración**. Para publicar, hace falta generar un **Android App Bundle (AAB) de lanzamiento** firmado con la clave de carga de la app; este repositorio todavía no automatiza esa firma ni sube a Play Console.

Antes de publicar:

1. Completa el alta y la verificación de la app en AdMob; las solicitudes de anuncios pueden tardar en servir anuncios reales.
2. Publica una política de privacidad accesible desde la ficha de Play y completa **Seguridad de los datos** usando las divulgaciones actuales de Google Mobile Ads y el comportamiento real de la app.
3. Declara el uso del ID de publicidad y anuncios en Play Console cuando corresponda, configura el público objetivo y revisa las políticas aplicables a la app.
4. Configura UMP y los mensajes de consentimiento en AdMob si vas a servir anuncios en regiones donde se requiere consentimiento.
5. Si registras un sitio web de desarrollador en Play Console, sustituye el editor de `app-ads.txt.template` por tu ID de editor y publica el archivo como `https://TU-DOMINIO/app-ads.txt`.
6. Genera y prueba el AAB firmado antes de cargarlo a un canal interno de Play Console. Conserva la clave de carga de forma segura; no la subas al repositorio.

La integración no reemplaza las tareas de cuenta, declaraciones, privacidad, revisión de políticas ni firma exigidas por Google Play y AdMob.
