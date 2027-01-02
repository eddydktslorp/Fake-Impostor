# Compilación y publicación de Fake Impostor

Guía para reproducir la build web y el APK release de Android sin incluir
credenciales en el repositorio. Autor: eddydktslorp.

## Requisitos

| Herramienta | Versión usada | Uso |
| --- | --- | --- |
| Node.js y npm | Node 24, requisito `>=22.12` | Vite, ESLint, pruebas y Capacitor |
| JDK | 21 | Gradle 8.14 y Android Gradle Plugin 8.13 |
| Android SDK | Plataforma 36, build-tools 36.0.0, platform-tools | Compilar el APK, `apksigner`, `aapt` y `adb` |
| Android Studio / Gradle wrapper | AGP 8.13.0; wrapper incluido | Proyecto Android y sincronización Capacitor |

En Windows se compiló con Gradle usando JDK 21. Android Studio puede traer como
runtime integrado un JDK más reciente que Gradle 8.14 todavía no analiza
(`Unsupported class file major version 69`). No hace falta cambiar Android
Studio: apunta `JAVA_HOME` a un JDK 21 para esa terminal y `ANDROID_HOME` (o
`ANDROID_SDK_ROOT`) al SDK. Por ejemplo, en PowerShell:

```powershell
$env:JAVA_HOME = "C:\ruta\jdk-21"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = "$env:ANDROID_HOME"
```

En Bash:

```bash
export JAVA_HOME="$HOME/ruta/jdk-21"
export ANDROID_HOME="$HOME/Android/Sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
```

No se necesita `google-services.json`; el proyecto no usa Firebase.

## Build web y pruebas

Desde la raíz del repositorio:

```bash
npm ci
npm test
npm run lint
npm run build
npm run dev        # vista local con recarga
npm run preview    # sirve dist/
```

`npm test` ejecuta las 16 pruebas de `tests/` con `node:test`, sin navegador ni
dependencias nativas. `npm run build` genera `dist/`, que Capacitor copia a
`android/app/src/main/assets/public/` durante la sincronización.

## Firmar el APK sin versionar credenciales

La build release se firma con una clave propia que no está en Git. Gradle lee
las propiedades `storeFile`, `storePassword`, `keyAlias` y `keyPassword` de una
de estas fuentes:

- el archivo indicado por `FAKE_IMPOSTOR_SIGNING_PROPERTIES` o la propiedad
  Gradle `-PsigningPropertiesFile=...`; por defecto
  `~/.android/fake-impostor-release/signing.properties`; o
- las variables `FAKE_IMPOSTOR_KEYSTORE`, `FAKE_IMPOSTOR_KEYSTORE_PASSWORD`,
  `FAKE_IMPOSTOR_KEY_ALIAS` y `FAKE_IMPOSTOR_KEY_PASSWORD`.

El `storeFile` de las variables o del archivo de propiedades apunta a la clave
fuera del repositorio. Si no hay firma configurada, Gradle produce un APK release
sin firmar: sirve para compilar, no para publicar. El `.gitignore` excluye
`*.jks`, `*.keystore`, `*.p12`, `*.pfx`, `keystore.properties`,
`signing.properties`, `*.apk` y credenciales de entorno. Nunca subas estos
archivos ni pegues sus contraseñas en la documentación.

La clave usada para v1.0.0 y v1.1.0 tiene el certificado público
`CN=Fake Impostor, OU=Open Source, O=eddydktslorp, C=PE`, con huella SHA-256
`083261fdbca23655f9873b8d67b100fd3a4ecea6fcfdafd495beac24d0c3277f`.
Conservar esa misma clave permite instalar una versión nueva encima de la
anterior sin perder datos locales. No es un secreto; la clave privada sí lo es.

## Compilar el APK

```bash
npm run android:sync   # vite build + cap sync android
npm run android:apk    # sync + gradlew.bat assembleRelease
```

`android:apk` está pensado para Windows, donde se probó. En macOS o Linux usa
la sincronización y luego el wrapper de la plataforma:

```bash
npm run android:sync
cd android && ./gradlew assembleRelease
```

El resultado es `android/app/build/outputs/apk/release/app-release.apk`. El
código de versión y el nombre de versión se mantienen juntos en
`android/app/build.gradle` (`versionCode 2`, `versionName "1.1.0"`), y
`package.json` y `APP_VERSION` en `src/game/constants.js` deben coincidir.
El plugin nativo `UpdateManagerPlugin.java` implementa el guardado de QR y
respaldos, la descarga del APK y la apertura del instalador. La app no incluye
autoarranque ni receptor de `BOOT_COMPLETED`. La firma y el número de versión del
APK se pueden comprobar con:

```bash
apksigner verify --print-certs android/app/build/outputs/apk/release/app-release.apk
aapt dump badging android/app/build/outputs/apk/release/app-release.apk | grep -E "^package:|sdkVersion|targetSdkVersion"
```

## Copiar artefactos y generar metadatos

Desde la raíz, con Bash:

```bash
cp android/app/build/outputs/apk/release/app-release.apk builds/apk/Fake-Impostor-v1.1.0.apk
npm run updater:metadata
```

`scripts/updater-metadata.mjs` lee `package.json` y `APP_VERSION`, exige que
coincidan, calcula el tamaño y el SHA-256 del APK y genera:

- `builds/apk/Fake-Impostor-v1.1.0.apk.sha256`, con el formato
  `<sha256>  <nombre-del-apk>`;
- `builds/apk/updater.json`, con versión, URL oficial de descarga, tamaño, mime
  del APK, checksum y política de actualización.

El nombre de archivo de los activos debe ser exactamente
`Fake-Impostor-v1.1.0.apk` y `updater.json` apunta a
`https://github.com/eddydktslorp/Fake-Impostor/releases/download/v1.1.0/...`.
El APK no se versiona en Git; el `.sha256` y `updater.json` sí. El actualizador
de la app consulta directamente la API de Releases, no el JSON del repositorio.

## Verificación y publicación

Antes de publicar:

```bash
npm test
npm run lint
npm run build
```

Comprueba la firma y el tamaño del APK, ejecuta la app emulada y revisa las
pantallas clave. Tras subir `main` y crear el tag anotado `v1.1.0`, publica una
Release no borrador ni prerelease con el cuerpo en español y adjunta como
activos **el APK, el `.sha256` y `updater.json`**. La forma de reemplazar una
versión existente es mover el tag al commit nuevo y reemplazar los tres activos
a la vez; nunca mezcles binarios y sumas de versiones distintas.

Consulta después la API pública:

```bash
curl -sS https://api.github.com/repos/eddydktslorp/Fake-Impostor/releases/latest
```

Verifica `tag_name`, `draft: false`, `prerelease: false`, los nombres y tamaños
de `assets`, y que el SHA-256 calculado sobre el APK descargado coincide con el
`.sha256`, con `updater.json` y con el APK local. En v1.1.0 el SHA-256 publicado
es `8bcdfc8d5e6505bef90ecbb0a86ee659bb30484405763073d1fdd0d62b15069e`; si
reemplazas la versión, actualiza también este texto y el README.

No hay despliegue automático a Google Play: la entrega oficial es la Release de
GitHub. Para reproducir una entrega limpia, borra antes `dist/` y ejecuta
`npm ci`; los binarios y metadatos finales se reconstruyen con los pasos
anteriores.
