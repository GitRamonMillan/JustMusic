# JustMusic

**Windows** — [Instalación, inicio y actualización](README.windows.md)

Reproductor de música local desarrollado con React y Vite. Explora tu biblioteca musical, disfruta de visualizaciones de audio en tiempo real y descubre una experiencia inmersiva con fondos dinámicos basados en las carátulas de tus álbumes.

## Funciones

- Reproducción aleatoria, repetición de pista y controles de volumen y posición.
- Lectura de metadatos, carátulas y calidad del archivo original.
- Carátulas personalizadas guardadas en el equipo.
- Interfaz adaptable a móviles y escritorio.
- Modo centrado tras 10 segundos de inactividad durante la reproducción. La carátula se convierte en un fondo desenfocado. Mueve el mouse, toca la pantalla o pulsa una tecla para volver a la biblioteca.

## Instalación rápida en macOS

Abre **Terminal** y copia el bloque completo. Necesitas conexión a internet. Si macOS solicita instalar las herramientas de línea de comandos de Apple, pulsa **Instalar**, espera a que termine y vuelve a pegar el bloque. Estas herramientas incluyen Git.

El bloque descarga JustMusic en `~/JustMusic`, instala [nvm](https://github.com/nvm-sh/nvm) si hace falta, instala Node.js 24 con npm y descarga las dependencias del proyecto. Al terminar, abre el reproductor en tu navegador.

```sh
(
  set -e
  git --version
  proyecto="$HOME/JustMusic"
  if [ ! -d "$proyecto/.git" ]; then
    git clone https://github.com/GitRamonMillan/JustMusic.git "$proyecto"
  fi
  cd "$proyecto"
  [ "$(git remote get-url origin)" = "https://github.com/GitRamonMillan/JustMusic.git" ] || {
    echo "La carpeta pertenece a otro repositorio o usa otra URL. Revisa el origen antes de continuar."
    exit 1
  }
  export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
  if [ ! -s "$NVM_DIR/nvm.sh" ]; then
    git clone --depth 1 --branch v0.42.0 https://github.com/nvm-sh/nvm.git "$NVM_DIR"
  fi
  . "$NVM_DIR/nvm.sh" --no-use
  nvm install 24
  npm ci
  npm run dev -- --open
)
```

Si ya tienes JustMusic en tu Mac, ajusta la variable `proyecto` para reutilizar tu copia local con el mismo origen HTTPS. Si GitHub te pide iniciar sesión, usa una cuenta con acceso al repositorio.

Selecciona **Abrir carpeta** y elige tu carpeta de música. Mantén la Terminal abierta mientras escuchas música. Para detener el servidor, pulsa **Ctrl + C**.

## Actualizar una instalación existente

Detén el servidor con **Ctrl + C**. En Terminal, pega el bloque siguiente. Si instalaste JustMusic en otra carpeta, ajusta la ruta. Necesitas una copia clonada con Git en la rama `main` y acceso a GitHub.

```sh
(
  set -e
  cd "$HOME/JustMusic"
  if [ ! -f actualizar.sh ]; then
    [ "$(git branch --show-current)" = main ] && [ -z "$(git status --porcelain)" ] || {
      echo "Revisa la rama y los cambios locales con git status."
      exit 1
    }
    git fetch origin main
    git merge --ff-only --no-overwrite-ignore FETCH_HEAD
  fi
  bash actualizar.sh
)
```

El bloque descarga el script si tu versión todavía no lo incluye. En las próximas actualizaciones bastará con ejecutar lo siguiente.

```sh
cd "$HOME/JustMusic" && bash actualizar.sh
```

El script comprueba el estado de Git, actualiza el código desde `origin/main`, reinstala las dependencias con `npm ci` y abre JustMusic. No modifica la carpeta de música ni las carátulas locales. Si detecta cambios locales o un historial incompatible, se detiene. Si falla la instalación de dependencias después de descargar el código, corrige el error indicado y vuelve a ejecutar el script.

## Volver a abrir JustMusic en macOS

Después de la instalación anterior, pega este bloque en Terminal. Ajusta la ruta si elegiste otra carpeta.

```sh
(
  set -e
  cd "$HOME/JustMusic"
  export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
  . "$NVM_DIR/nvm.sh" --no-use
  nvm use 24
  npm run dev -- --open
)
```

## Si ya tienes Git, Node.js y npm

Con Node.js 20.19 o posterior de la serie 20, o bien 22.12 o superior, puedes ejecutar estos comandos desde la carpeta donde quieras guardar el proyecto. Si ya lo descargaste, abre una terminal en la carpeta del proyecto y ejecuta solo las dos últimas líneas.

```sh
git clone https://github.com/GitRamonMillan/JustMusic.git && cd JustMusic &&
npm ci &&
npm run dev -- --open
```

Si el navegador no se abre, visita la dirección local que muestra Vite en la terminal.

## Listas de reproducción

Pulsa **+** junto a un tema de la biblioteca o de los resultados de búsqueda. Elige una lista o escribe un nombre y pulsa **Crear y añadir**. Cada tema puede aparecer una vez por lista.

En **Mis listas** puedes crear, renombrar y eliminar listas. Usa las flechas para ordenar los temas y la **×** para quitarlos sin borrar los archivos. Pulsa un tema para escuchar la lista desde ahí. Anterior, siguiente y aleatorio siguen esa lista mientras exploras la biblioteca. Para volver a reproducir toda la biblioteca, selecciona un tema desde **Biblioteca**.

Las listas se guardan en este navegador y dirección local. Se identifica cada tema por el nombre de la carpeta raíz y la ruta relativa. Si cambias de carpeta, los temas ausentes se conservan y se omiten al reproducir. Dos carpetas con el mismo nombre y rutas idénticas pueden coincidir. Borrar los datos del sitio elimina las listas.

## Formatos compatibles

JustMusic reconoce archivos MP3, M4A, AAC, WAV, OGG, Opus, FLAC y WebA. La reproducción depende de los códecs disponibles en el navegador. Según el navegador, puede ser necesario volver a seleccionar la carpeta o conceder acceso al regresar.

## Datos locales

El navegador lee los archivos de música directamente desde la carpeta elegida. El catálogo y la sesión se almacenan en el navegador. El servidor local guarda las carátulas personalizadas en `caratulas/`, una carpeta excluida de Git.

## Desarrollo

La interfaz usa React y Vite. El visualizador usa Web Audio y Canvas. La lectura de etiquetas se realiza con music-metadata.

- `npm test` ejecuta las pruebas.
- `npm run build` genera la aplicación en `dist/`.

El servicio de carátulas personalizadas usa Node.js y se habilita en el servidor local de Vite. Un alojamiento estático como GitHub Pages requiere adaptar esa función.
