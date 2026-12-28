# Fake Impostor

Copia no oficial del juego **El Impostor**, adaptada para celulares.

Juego de fiesta para jugar en un solo teléfono: cada persona recibe un rol
secreto, todas debaten y, al final, el grupo vota para descubrir al impostor.

- **Autor:** [eddydktslorp](https://github.com/eddydktslorp)
- **Repositorio:** [eddydktslorp/Fake-Impostor](https://github.com/eddydktslorp/Fake-Impostor)

## Descarga

El APK firmado de la versión 1.0.0 está en
[GitHub Releases](https://github.com/eddydktslorp/Fake-Impostor/releases/tag/v1.0.0).

## Novedades de la versión 1.0.0

- **26 paquetes y 530 palabras** listas para jugar, con buscador de paquetes.
- Inicio rápido con la configuración guardada y repetición de ronda con un
  toque.
- Temporizador en tiempo real que conserva el tiempo restante al volver al
  debate.
- El botón o gesto de retroceso ya no permite volver a las tarjetas ni
  reiniciar los roles durante una ronda.
- Revelado tipo resorte: mantén deslizada la tarjeta para mirar tu rol; al
  soltarla vuelve a tapar la palabra.
- El orden de debate aleatorio se sortea de forma uniforme con
  `crypto.getRandomValues` y se indica en pantalla; como en cualquier sorteo,
  puede coincidir con el orden base.
- Resumen de roles especiales al terminar la partida.
- Identificadores visibles para nombres personalizados, restauración de
  paquetes base y una preparación de partida más compacta.
- Interfaz adaptada a móviles pequeños, tablets y pantallas horizontal.
- Fondo animado único y renderizado más ligero.

## Modalidades

- **Clásico:** civiles contra impostor.
- **Detective:** un civil conoce la pista del impostor.
- **Impostor Ciego:** el impostor recibe otra palabra y no sabe que lo es.
- **Modo Blanco:** algunos jugadores no reciben palabra.
- **Caos:** detective, blancos e impostores ciegos combinables.
- **Aleatorio:** el modo se sortea al empezar; también puede sortear roles,
  impostores, orden y pistas.

Incluye entre 2 y 20 jugadores, 26 paquetes con 530 palabras integradas, editor
de paquetes, importación de paquetes JSON generados con una IA externa y
perfiles de rendimiento para móviles.

## Requisitos

- Node.js 22.12 o superior y npm.
- Para Android: Android Studio, Android SDK 36 y JDK 21.

## Desarrollo web

```bash
npm ci
npm run dev
```

Otros comandos:

```bash
npm run lint
npm run build
npm run preview
```

## Android y APK

La configuración nativa está en `android/`. La carpeta de destino de los APK
es [`builds/apk/`](builds/apk/README.md); los binarios se ignoran en Git.

1. Instala las dependencias y compila la web:

   ```bash
   npm ci
   npm run android:sync
   ```

   `android:sync` ejecuta `vite build` y `cap sync android`. La segunda vez
   que sincronices también puedes usar `npx cap sync android`.

2. Abre el proyecto con `npm run android:open` o desde Android Studio.
3. Genera un APK de depuración o de publicación.

   - APK de depuración por consola (Windows):

     ```powershell
     cd android
     .\gradlew.bat assembleDebug
     ```

   - Salida habitual: `android/app/build/outputs/apk/debug/app-debug.apk`.
   - Para publicación, crea un keystore propio y configura la firma release
     desde Android Studio o Gradle.
   - Copia el APK final a `builds/apk/` con un nombre como
     `Fake-Impostor-v1.0.0.apk`.

Android Studio o la variable de entorno `ANDROID_HOME` deben apuntar al SDK.
No subas `android/local.properties`, keystores, contraseñas ni
`google-services.json`; ya están cubiertos por `.gitignore`.

## Estructura

```text
.
├─ android/                 Proyecto nativo de Capacitor
├─ builds/apk/              Destino fijo de los APK (sin binarios versionados)
├─ public/                  Recursos estáticos
├─ src/
│  ├─ components/           Componentes reutilizables
│  ├─ game/                 Reglas, datos, persistencia e importación JSON
│  ├─ lib/                  Utilidades del navegador
│  ├─ screens/              Pantallas y pestañas de preparación
│  ├─ App.jsx               Estado, navegación y flujo de la partida
│  ├─ main.jsx              Punto de entrada
│  └─ styles.css            Estilos de la aplicación
├─ capacitor.config.json
├─ eslint.config.js
├─ package.json
└─ vite.config.js
```

## Privacidad

- Sin cuentas, anuncios, analíticas ni rastreo.
- Sin peticiones a servicios externos ni permiso de Internet en Android.
- Los nombres de jugadores, la configuración y los paquetes se guardan en
  `localStorage`, dentro del dispositivo.
- La opción de generar paquetes con IA no llama a ninguna API: copia un
  prompt para que lo uses en la IA que elijas y pega después su respuesta
  JSON. No se necesita ninguna clave.

## Licencia

© 2026 **eddydktslorp**. El código original de Fake Impostor se distribuye bajo la [PolyForm Noncommercial License 1.0.0](LICENSE). Puedes usar, copiar, modificar y redistribuir el proyecto sin coste para fines no comerciales, siempre que conserves el aviso de autoría (`Required Notice`) y la licencia. El uso comercial no está permitido. Es una licencia de código disponible, no una licencia de código abierto aprobada por la OSI.

Las dependencias y recursos de terceros conservan sus propias licencias.
