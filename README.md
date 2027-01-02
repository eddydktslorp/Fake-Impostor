# Fake Impostor: juego de fiesta local para Android

Fake Impostor es un juego de fiesta **para grupos de 2 a 20 personas**, pensado
para jugar en un solo teléfono Android sin conexión. Todos reciben una palabra
secreta menos quien sea Impostor (no la conoce) o Blanco (recibe otra pista);
el grupo debate en voz alta, vota y descubre el resultado.

Es un proyecto propio, no oficial y sin relación con El Impostor ni con sus
creadores. Incluye seis modos (Clásico, Detective, Impostor Ciego, Modo Blanco,
Caos y Aleatorio), 26 paquetes de palabras y nombres, avatares y paquetes
personalizados.

## Inicio rápido

Para desarrollar o ejecutar la interfaz web local:

```bash
npm ci
npm run dev        # servidor Vite con recarga
npm test           # 16 pruebas unitarias del núcleo, respaldos y actualizador
npm run lint       # ESLint
npm run build      # compila la interfaz en dist/
```

Para usar la app en Android, descarga el APK de la
[última Release](https://github.com/eddydktslorp/Fake-Impostor/releases/latest)
o instala el que hayas compilado:

```bash
adb install -r builds/apk/Fake-Impostor-v1.1.0.apk
```

La primera vez que la app se abre no pide permisos. Para actualizar desde una
versión anterior con la misma firma basta instalarla encima; tus datos locales se
conservan. Si vienes de otra firma, Android pedirá desinstalar primero y se
perderán los datos no exportados.

## Requisitos

- **Para usar el APK:** Android 7.0 o posterior (API 24+) y un teléfono o
  emulador. La versión 1.1.0 se comprobó en un emulador API 34.
- **Para desarrollar la web:** Node.js 22.12 o superior (probado con Node 24).
- **Para compilar Android:** Android Studio con Android SDK 36
  (`compileSdk`/`targetSdk`) y **JDK 21** para Gradle. En Windows se usó
  `gradlew.bat`; la configuración de Gradle también funciona en macOS y Linux.
- Las claves de firma release viven fuera del repositorio; consulta la guía de
  compilación.

## Compilación

La guía completa está en [docs/COMPILACION.md](docs/COMPILACION.md): requisitos
de JDK y SDK, firma local, compilación del APK, generación de SHA-256 y
metadatos del actualizador, y publicación de activos.

Resumen de comandos:

```bash
npm run android:sync   # npm run build + cap sync android
npm run android:apk    # sincroniza y ejecuta gradlew.bat assembleRelease
```

El APK resultante queda en `android/app/build/outputs/apk/release/app-release.apk`
y se ignora en Git. La guía explica cómo copiarlo a `builds/apk/`, ejecutar
`npm run updater:metadata` y firmar sin versionar credenciales.

## Capturas de uso

Tomadas en un emulador Android API 34 (1080 × 2400) con el APK release v1.1.0.
Los nombres de jugador son los ficticios que crea la app.

| Inicio | Ajustes y actualizador |
| --- | --- |
| ![Pantalla de inicio de Fake Impostor v1.1.0 con los botones Jugar, Configurar partida y Ajustes y apoyo](docs/screenshots/01-inicio.png) | ![Ajustes con el sistema Estudio visible, versión 1.1.0 y estado del actualizador](docs/screenshots/02-ajustes.png) |

| Apoyo en Ajustes con QR descargable | Respaldo de datos exportado |
| --- | --- |
| ![Ajustes con el QR de Yape, botón Descargar QR, Ko-fi y marca de autoría Por eddydktslorp](docs/screenshots/03-apoyo-qr.png) | ![Ajustes con el botón Restaurar desde archivo y el aviso de respaldo JSON exportado](docs/screenshots/04-respaldo.png) |

## Cómo se juega

1. Elige modo y jugadores en **Configurar partida**; también puedes activar o
   editar paquetes de palabras.
2. Cada jugador ve en privado su rol y su palabra y pulsa **Ya la vi**.
3. El grupo debate durante el tiempo elegido (o sin límite) y vota o pasa.
4. La app revela roles, palabras y resultado. Puedes jugar otra ronda con las
   mismas personas.

La interfaz usa el sistema de diseño **Studio «Impostor Nocturno»** en todas las
pantallas. En Ajustes se muestra su nombre, la paleta y el estado activo; esta
versión tiene un solo tema y no incluye editor de temas ni modo claro. El
movimiento se reduce si el sistema operativo tiene activada esa preferencia.

## Límites y comportamiento de la actualización

- **Dónde funciona:** la entrega oficial es el APK Android. La interfaz web sirve
  para desarrollo y vista previa; no se publica como PWA ni como app de
  escritorio. En navegador, la consulta de versión enlaza la Release, pero el APK
  se descarga e instala manualmente.
- **Actualizador:** en Android la app consulta la API pública de GitHub, avisa
  cuando hay una versión más nueva, muestra notas y tamaño y **solo descarga tras
  tu confirmación**; después abre el instalador del sistema y tú decides instalar.
  La comprobación depende de que GitHub esté accesible; si hay límite de
  peticiones o no hay red se avisa sin afectar al juego. No hay autoactualización
  silenciosa.
- **Probado en esta versión:** instalación sobre una build anterior de la v1.1.0 en emulador, consulta
  real de la Release, exportación de respaldo JSON, descarga del QR visible en
  `Descargas/Fake Impostor` y uso de las pantallas de Inicio y Ajustes. Tras
  retirar el autoarranque se comprobó que Ajustes ya no muestra esa opción y que
  el APK no declara `RECEIVE_BOOT_COMPLETED` ni un receptor de arranque. No se
  probó en teléfono físico.
- **No verificado en esta versión:** la descarga y el diálogo de instalación de
  una versión posterior desde GitHub (v1.1.0 ya era la más reciente al cerrar la
  entrega) ni el selector nativo de importación de respaldos. La lógica asociada
  tiene pruebas unitarias.
- **Datos:** partidas, jugadores, paquetes y configuración se guardan solo en el
  dispositivo. La app migra el formato anterior, guarda un respaldo interno y
  permite exportar/importar JSON; desinstalar borra los datos locales, así que
  exporta antes tu respaldo. Más detalles en [Privacidad y permisos](#privacidad-y-permisos).

## Privacidad y permisos

Sin cuentas, anuncios, analítica ni rastreadores. Las únicas salidas de red son
la consulta y descarga de la Release oficial en
`https://api.github.com/repos/eddydktslorp/Fake-Impostor/releases/latest` y
`https://github.com/eddydktslorp/Fake-Impostor/...` cuando el actualizador
corresponde; como toda conexión HTTPS, GitHub ve tu IP y datos técnicos bajo su
política de privacidad. El código de juego, los respaldos y el QR son locales.

Permisos declarados en Android: `INTERNET` para consultar/descargar la
actualización; `REQUEST_INSTALL_PACKAGES` para que el instalador del sistema
pueda pedir permiso al instalar; y `WRITE_EXTERNAL_STORAGE` solo en Android 9 o
anterior al exportar a Descargas. La app no declara `RECEIVE_BOOT_COMPLETED` ni
se inicia automáticamente al encender el dispositivo. Ningún permiso se solicita
al abrir la app: el instalador y el permiso de orígenes desconocidos son
acciones del sistema que decides tú.

## Autoría y licencia

Creado y mantenido por [eddydktslorp](https://github.com/eddydktslorp). La marca
visible en Ajustes («Por eddydktslorp») enlaza a ese perfil. El código está
distribuido bajo **PolyForm Noncommercial License 1.0.0**: puedes usar, estudiar
y compartir el proyecto con fines no comerciales y respetando la atribución;
consulta el texto completo en [LICENSE](LICENSE). © 2027 eddydktslorp.

## Apoyo

Este proyecto es libre y no comercial. Si te sirve, puedes apoyar su desarrollo en [Ko-fi](https://ko-fi.com/eddydktslorp) o con [Yape (QR)](https://raw.githubusercontent.com/eddydktslorp/Fake-Impostor/main/src/assets/apoyo-qr.png).

<a href="https://raw.githubusercontent.com/eddydktslorp/Fake-Impostor/main/src/assets/apoyo-qr.png"><img src="src/assets/apoyo-qr.png" alt="Código QR de Yape para apoyar el desarrollo de Fake Impostor" width="240"></a>
