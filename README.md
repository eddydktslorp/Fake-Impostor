# 🎭 Fake Impostor

Juego de fiesta **local y sin conexión** para Android: todos reciben una palabra
secreta salvo quien sea Impostor (no la conoce) o Blanco (recibe una pista
parecida). En unos minutos de debate, el grupo tiene que descubrir a quién
señalar… o dejar que los infiltrados se salgan con la suya.

> **Proyecto no oficial de fans**, sin afiliación con El Impostor ni con sus
> creadores. Aquí las palabras, los textos y la interfaz son propios.

- **Versión:** 1.1.0 · **Autor:** [eddydktslorp](https://github.com/eddydktslorp)
- **Repositorio:** <https://github.com/eddydktslorp/Fake-Impostor>
- **Última versión:** <https://github.com/eddydktslorp/Fake-Impostor/releases/latest>
- **Android:** 7.0 o posterior (API 24+), pensado y probado en teléfono vertical.

---

## ✨ Novedades de la v1.1.0

- 🛠️ **Nueva pantalla «Ajustes y apoyo»** con la identidad visual Studio, el QR de apoyo, Ko-fi y la marca de autor enlazada al perfil.
- 🔄 **Actualizador integrado:** consulta la última publicación oficial de GitHub, muestra las notas, el tamaño del APK y avisa en la pantalla de inicio cuando hay una versión nueva. En Android descarga con el gestor del sistema y abre el instalador; en el navegador abre la publicación oficial.
- 💾 **Respaldo local:** exporta tus ajustes, jugadores y paquetes personalizados a un JSON e impórtalos cuando quieras.
- 🗂️ **Guardado v3 más seguro:** un único estado local, migración automática desde las claves anteriores y respaldo interno que se recupera si el guardado principal se daña.
- 📱 **Experiencia nativa cuidada:** inicio automático opcional y desactivado por defecto en Android, animaciones reducidas cuando el dispositivo lo pide y botón atrás controlado para no salir de la partida por accidente.
- ✅ **Pruebas automatizadas** de almacenamiento, respaldos y actualizador, además de mayor contraste, áreas táctiles de 44 px y textos accesibles.

> El actualizador **nunca instala nada por su cuenta**: primero consultas, luego confirmas la descarga y Android pide permiso para instalar. La disponibilidad de la verificación automática depende de que GitHub responda desde tu conexión.

---

## 🎮 Cómo se juega

1. Elegiste un **modo** y entre 2 y 20 jugadores (con nombres y avatares editables).
2. La app reparte las cartas: cada jugador ve su rol y su palabra en privado y pulsa **Ya la vi**.
3. Se debate en voz alta durante el tiempo configurado (o sin límite).
4. Se vota al sospechoso: se puede votar o pasar. La app revela roles, palabras y quién ganó.
5. Otra ronda completa con las mismas personas, o de vuelta al inicio.

### Modos disponibles

- **Clásico:** todos comparten la palabra menos los impostores.
- **Detective:** los impostores reciben una palabra cercana, más difícil de detectar.
- **Impostor Ciego:** el impostor no recibe ninguna pista.
- **Con Blanco:** un jugador inocente recibe una pista relacionada y debe pasar por alguien que sí sabe.
- **Caos:** combina impostores y blancos según la cantidad de jugadores.
- **Aleatorio:** elige una combinación válida al empezar cada ronda.

Hay **26 paquetes temáticos** (más de 500 palabras) con opción de activarlos o desactivarlos; también puedes crear los tuyos. La configuración de impostores/blancos se ajusta al número de jugadores y se valida para que la partida siempre tenga sentido.

### Ajustes de partida

Duración del debate, orden de revelado, pistas de una palabra y qué variantes entran en los modos Caos y Aleatorio. La interfaz usa el tema **Studio «Impostor Nocturno»** en todas las pantallas; en Ajustes puedes ver su nombre y su paleta, pero esta versión no incluye un editor de temas ni un modo claro. El sistema reduce las animaciones cuando el dispositivo tiene activada esa preferencia de accesibilidad.

### Apoyo voluntario

En **Ajustes → Apoyo voluntario** puedes ampliar el QR de Yape, descargarlo como `Fake-Impostor-QR-apoyo.png` (en Android queda en `Descargas/Fake Impostor`; en el navegador, en tus descargas) o abrir [Ko-fi](https://ko-fi.com/eddydktslorp). El apoyo no desbloquea funciones ni cambia el juego. El QR es local: no se carga desde Internet.

---

## 📦 Instalar la app

### Capturas reales de la v1.1.0

Tomadas en un emulador Android (API 34, 1080 × 2400) con el APK release firmado
de esta versión:

| Inicio | Ajustes y actualizador |
| --- | --- |
| ![Inicio de Fake Impostor v1.1.0](docs/screenshots/01-inicio.png) | ![Ajustes con el tema Estudio y el actualizador](docs/screenshots/02-ajustes.png) |

| Apoyo voluntario con QR | Respaldo y segundo plano |
| --- | --- |
| ![QR de Yape y botones de apoyo](docs/screenshots/03-apoyo-qr.png) | ![Respaldo exportado y apertura automática](docs/screenshots/04-respaldo-y-sistema.png) |

### Descarga e instalación

1. Entra en [Releases](https://github.com/eddydktslorp/Fake-Impostor/releases/latest).
2. Descarga `Fake-Impostor-v1.1.0.apk` y opcionalmente su `*.apk.sha256` para comprobar la integridad.
3. Android puede pedir permitir la instalación de orígenes desconocidos para el navegador o gestor de archivos. Eso es normal en un APK fuera de Google Play; concede el permiso solo si confías en la fuente.
4. Si ya tienes la v1.0.0 firmada por el mismo autor, instala encima: la actualización conserva tus datos locales.

El APK publicado está firmado con una clave propia **no incluida en el repositorio**; por eso las actualizaciones oficiales mantienen la misma identidad de firma. Comprueba siempre que la descarga viene de una publicación de `eddydktslorp/Fake-Impostor`.

---

## 🛠️ Desarrollo

### Requisitos

- **Node.js 22.12 o superior** (probado con Node 24).
- **Android Studio** reciente con **Android SDK 36** (compile/target) y **JDK 21** para compilar el módulo Android.
- Windows, macOS o Linux; el proyecto usa npm.

> **Nota sobre JDK:** usa JDK 21 para Gradle. Algunas instalaciones recientes de
> Android Studio incluyen como runtime integrado un JDK más nuevo que Gradle
> 8.14 todavía no puede analizar; en ese caso define `JAVA_HOME` apuntando a un
> JDK 21 (por ejemplo, el descargado por Gradle en `~/.gradle/jdks/`) y
> `ANDROID_HOME`/`ANDROID_SDK_ROOT` a tu SDK antes de compilar. No hace falta
> modificar la configuración de Android Studio.

```bash
npm ci
npm run dev        # servidor local con recarga (Vite)
npm test           # pruebas unitarias del núcleo
npm run lint       # ESLint
npm run build      # construye la web en dist/
npm run preview    # sirve la build web
```

### Compilar y firmar el APK

```bash
npm run android:sync   # build web + cap sync android
npm run android:apk    # sync + gradlew assembleRelease
```

El resultado queda en `android/app/build/outputs/apk/release/app-release.apk`.
La firma se configura **fuera de Git**:

- Variables de entorno `FAKE_IMPOSTOR_KEYSTORE`, `FAKE_IMPOSTOR_KEYSTORE_PASSWORD`,
  `FAKE_IMPOSTOR_KEY_ALIAS` y `FAKE_IMPOSTOR_KEY_PASSWORD`; o
- el archivo local `~/.android/fake-impostor-release/signing.properties` (mismas
  claves que `keystore.properties` en Android: `storeFile`, `storePassword`,
  `keyAlias`, `keyPassword`). Consulta `android/app/build.gradle` para los nombres
  exactos de las propiedades.

**Nunca subas** `.jks`, `.keystore`, `keystore.properties` ni contraseñas: el
`.gitignore` bloquea esos archivos y las claves viven fuera del proyecto. Los
APK se ignoran en Git; las versiones publicadas se adjuntan como artefactos de
cada Release.

### Copiar el APK a builds y generar metadatos de la actualización

```bash
cp android/app/build/outputs/apk/release/app-release.apk builds/apk/Fake-Impostor-v1.1.0.apk
npm run updater:metadata
```

El script `scripts/updater-metadata.mjs` calcula tamaño y SHA-256 del APK de
`builds/apk/`, escribe `builds/apk/Fake-Impostor-v1.1.0.apk.sha256` y genera
`builds/apk/updater.json` con la URL oficial de descarga. Ese JSON es un
artefacto informativo: la app consulta directamente la API de Releases de GitHub,
por lo que no depende de un servicio alojado en el repositorio.

### Estructura del proyecto

```
src/
  App.jsx                 flujo de pantallas y estado de la aplicación
  game/                   reglas, contenido, almacenamiento y lógica del actualizador
  hooks/useUpdater.js     consulta, descarga e instalación (con confirmación)
  native/nativeBridge.js  puente Capacitor + descarga web
  screens/                Inicio, Preparación, Reparto, Debate, Votación, Resultado
  screens/settings/       Ajustes, respaldo, apoyo y actualizaciones
  studio/                 tema y proveedor visual «Estudio»
  components/             UI y diálogos accesibles
  assets/                 recursos locales (QR de apoyo)
android/                  proyecto Capacitor con plugin nativo UpdateManager
  app/src/main/java/.../UpdateManagerPlugin.java
  app/src/main/java/.../AutoStartReceiver.java
scripts/updater-metadata.mjs
tests/                    pruebas con node:test
builds/apk/               APK y metadatos locales (binarios ignorados por Git)
```

### Arquitectura y criterios de calidad

- **Sin backend propio:** React + Vite + Capacitor. El núcleo del juego es
  JavaScript independiente de la UI y se puede probar con Node.
- **Offline primero:** jugar, guardar, importar/exportar respaldos y cambiar de
  tema funciona sin red. La red solo se usa para las novedades del actualizador.
- **Seguro por defecto:** el actualizador valida versiones, ignora borradores y
  prerrequisitos inestables, acepta únicamente assets del repositorio oficial y
  no descarga automáticamente. Los respaldos se validan antes de reemplazar datos.
- **Accesible y honesto:** encabezados y diálogos con roles/etiquetas, foco
  visible, objetivos táctiles de 44 px, respeto por `prefers-reduced-motion` y
  avisos claros de que no hay compras ni recompensas por apoyar al proyecto.

### Verificación de la v1.1.0

- `npm test`: 16 pruebas aprobadas (almacenamiento y migración, respaldo,
  versiones, URL oficiales y errores del actualizador).
- `npm run lint` sin errores y `npm run build` correcto.
- APK release instalado con `adb install -r` sobre el emulador; inicio, Ajustes,
  exportación de respaldo JSON, descarga del QR y cambio de apertura automática
  comprobados en la app real.
- **No probado en esta versión:** descarga e instalación de una actualización
  desde GitHub (el APK v1.1.0 es la versión más reciente en ese momento) ni el
  diálogo nativo de restauración de archivos. La lógica asociada sí tiene
  cobertura unitaria. El rendimiento en un dispositivo físico puede variar.

---

## 🔐 Privacidad y permisos

La app **no tiene cuentas, anuncios, analítica ni rastreadores de terceros**.
Tus partidas, nombres y paquetes se guardan solo en el almacenamiento local del
dispositivo; los respaldos se generan cuando tú lo pides y se guardan donde elijas.

Con autorización o al consultar actualizaciones, la app hace peticiones a
`https://api.github.com/repos/eddydktslorp/Fake-Impostor/releases/latest` y, si
decides descargar, al dominio `github.com`. Como cualquier petición HTTPS, GitHub
recibe tu dirección IP y datos técnicos de conexión bajo su propia política de
privacidad (`https://docs.github.com/site-policy/privacy-policies`). Si hay
límite de peticiones o no hay conexión, la app simplemente avisa que no pudo
consultar y **no afecta al juego**.

Permisos Android declarados: `INTERNET` para consultar o descargar
actualizaciones, `REQUEST_INSTALL_PACKAGES` para abrir el instalador cuando tú lo
pides (Android muestra entonces su propio permiso de “instalar apps
desconocidas”), `RECEIVE_BOOT_COMPLETED` para el inicio automático opcional y
`WRITE_EXTERNAL_STORAGE` solo en Android 9 o anterior cuando exportas un archivo
a Descargas. La app no pide ninguno de estos permisos al abrirse. Navegar por
GitHub, decidir si instalas la descarga y conceder permisos del sistema queda de
tu lado.

El QR de apoyo es una imagen local de `src/assets/apoyo-qr.png`; no se carga desde
un servidor remoto. El texto de apoyo es voluntario: la app no cobra ni restringe
funciones por donaciones.

---

## Licencia

Distribuida bajo **PolyForm Noncommercial License 1.0.0**. Puedes usar, estudiar
y compartir el proyecto con fines no comerciales respetando la atribución; la
licencia no concede derechos sobre la marca ni obliga a que los proyectos
derivados mantengan el mismo nombre. Consulta el texto completo en [LICENSE](LICENSE).

© 2027 eddydktslorp.
