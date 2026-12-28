# SKYBUDDY para Android con Capacitor y Google AdMob

Este repositorio contiene el juego en `www/index.html` y la integración Android con `@capacitor-community/admob`. Ya están configurados los IDs reales de AdMob de SKYBUDDY. El banner solo aparece en el menú principal; no hay anuncios durante el vuelo. El intersticial conserva la frecuencia y espera anti-spam existentes, y el recompensado duplica las monedas de la partida.

La renovación mantiene los seis compañeros y los seis mundos existentes, añade seis compañeros y dos mundos, y reúne tienda, colección, misiones diarias/semanales, eventos y recompensas. Imán, escudo y turbo se activan durante el vuelo desde los botones o con `1`, `2` y `3`; el Pulso de Viento conserva `Shift` y `X`. Los saldos y desbloqueos anteriores se migran sin reiniciarse.

## Probar la app

Antes de compilar, ejecuta `npm ci` y `npm test` para comprobar el juego, la migración de progreso, las misiones, los controles y los identificadores de AdMob.

1. Ejecuta **Build SKYBUDDY Android APK and AAB** en GitHub Actions (o marca como listo para revisión un pull request hacia `main`; los borradores no compilan automáticamente). El workflow ejecuta las pruebas de JavaScript antes de compilar.
2. Descarga `SKYBUDDY-debug-apk` para instalar y probar `app-debug.apk`.
3. Descarga `SKYBUDDY-release-aab` para obtener `app-release.aab`. Sin credenciales de firma el AAB se compila, pero no se puede subir a Google Play.

## Interfaz y audio

El juego conserva sus mundos, personajes, controles y progreso local, con una interfaz adaptada a pantallas pequeñas y áreas seguras de Android. La música ambiental continua se sintetiza localmente con Web Audio, sin archivos externos, continúa durante la partida y se atenúa al pausar. En **Ajustes → Volumen de música** se controla su nivel independientemente de los efectos; ambos ajustes se guardan junto al progreso. La música deja de programar notas al silenciarla o al pasar la app a segundo plano. Hay efectos para volar, sumar puntos, recoger monedas y cristales, usar el pulso, terminar una partida y otras interacciones.

## IDs de AdMob configurados

- App: `ca-app-pub-7829911765906889~4367721387`
- Banner (menú principal): `ca-app-pub-7829911765906889/2677806510`
- Intersticial: `ca-app-pub-7829911765906889/9490626879`
- Recompensado (×2 monedas): `ca-app-pub-7829911765906889/7833609477`

Estos IDs son públicos y están como valores predeterminados en el repositorio. Si necesitas sustituirlos, define las cuatro variables opcionales `ADMOB_APP_ID`, `ADMOB_BANNER_ID`, `ADMOB_INTERSTITIAL_ID` y `ADMOB_REWARDED_ID` en **Settings → Secrets and variables → Actions → Variables**; deben configurarse todas juntas.

## Firma del AAB

Para firmar automáticamente el AAB, configura estos cuatro **Actions secrets** con la clave de carga de Android:

- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

Configúralos todos juntos. Si no hay ninguno, el workflow crea el AAB sin firma; si falta alguno, el workflow falla explícitamente. No subas el keystore ni sus contraseñas al repositorio.

## Publicación en Google Play

El workflow produce un **APK de depuración** y un **AAB de lanzamiento**. Para subirlo a Play Console el AAB debe estar firmado con la clave de carga de la app. El workflow firma el AAB si los cuatro secrets están configurados; no publica automáticamente en Play Console.

Antes de publicar:

1. Completa el alta y la verificación de la app en AdMob; las solicitudes de anuncios pueden tardar en servir anuncios reales.
2. Publica una política de privacidad accesible desde la ficha de Play y completa **Seguridad de los datos** usando las divulgaciones actuales de Google Mobile Ads y el comportamiento real de la app.
3. Declara el uso del ID de publicidad y anuncios en Play Console cuando corresponda, configura el público objetivo y revisa las políticas aplicables a la app.
4. Configura UMP y los mensajes de consentimiento en AdMob si vas a servir anuncios en regiones donde se requiere consentimiento.
5. Si registras un sitio web de desarrollador en Play Console, sustituye el editor de `app-ads.txt.template` por tu ID de editor y publica el archivo como `https://TU-DOMINIO/app-ads.txt`.
6. Genera y prueba el AAB firmado antes de cargarlo a un canal interno de Play Console. Conserva la clave de carga de forma segura; no la subas al repositorio.

La integración no reemplaza las tareas de cuenta, declaraciones, privacidad, revisión de políticas ni firma exigidas por Google Play y AdMob.
