# JustMusic

[Español](#español) · [English](#english)

## Español

**Windows** — [Instalación, inicio y actualización](README.windows.md)

Reproductor de música local desarrollado con React y Vite. Explora tu biblioteca musical, disfruta de visualizaciones de audio en tiempo real y descubre una experiencia inmersiva con fondos dinámicos basados en las carátulas de tus álbumes.

La reproducción, las listas y la demo funcionan sin cuenta ni clave API. Las consultas a un proveedor de IA son opcionales.

## Funciones

- Reproducción aleatoria, repetición de pista y controles de volumen y posición.
- Lectura de metadatos, carátulas y calidad del archivo original.
- Carátulas personalizadas guardadas en el equipo.
- Listas de reproducción con selector, edición y reordenamiento de temas.
- Asistente musical opcional con nube 3D, búsquedas web y visualización de fuentes.
- Interfaz adaptable a móviles y escritorio.
- El botón de expansión junto al volumen activa el modo de reproducción. Pulsa el mismo botón o Escape para regresar a la biblioteca.

## Instalación rápida en macOS

Abre **Terminal** y copia el bloque completo. Necesitas conexión a internet. Si macOS solicita instalar las herramientas de línea de comandos de Apple, pulsa **Instalar**, espera a que termine y vuelve a pegar el bloque. Estas herramientas incluyen Git.

El instalador reutiliza Node.js y npm si son compatibles. Si faltan, instala [nvm](https://github.com/nvm-sh/nvm) y Node.js 24 para tu usuario. Descarga las dependencias con `npm ci` y abre la app.

```sh
(
  set -e
  proyecto="$HOME/JustMusic"
  git clone https://github.com/GitRamonMillan/JustMusic.git "$proyecto"
  cd "$proyecto"
  bash instalar.sh
)
```

Si ya tienes el proyecto, entra en su carpeta y ejecuta `bash instalar.sh`. Si instalaste una versión anterior, actualízala primero. Mantén la Terminal abierta y selecciona **Abrir carpeta** para elegir tu música. Detén el servidor con **Ctrl + C**.

## Volver a abrir JustMusic en macOS

```sh
cd "$HOME/JustMusic" && bash iniciar.sh
```

## Actualizar desde Git en macOS

Detén el servidor. En Terminal ejecuta lo siguiente, ajustando la ruta si corresponde.

```sh
cd "$HOME/JustMusic" && bash actualizar.sh
```

El actualizador comprueba la rama `main`, el origen HTTPS oficial y los cambios locales. Solo avanza si el historial permite una actualización directa. Después ejecuta el instalador y abre la app. Si falla la descarga de dependencias, vuelve a ejecutar `bash instalar.sh`. Los scripts dejan intactas la música y las carátulas locales.

Si tu versión aún no incluye `actualizar.sh`, ejecuta este bloque una vez.

```sh
(
  set -e
  cd "$HOME/JustMusic"
  test "$(git remote get-url origin)" = https://github.com/GitRamonMillan/JustMusic.git
  test "$(git branch --show-current)" = main
  cambios=$(git status --porcelain)
  test -z "$cambios"
  git fetch origin main
  git merge-base --is-ancestor HEAD FETCH_HEAD
  git merge --ff-only --no-overwrite-ignore FETCH_HEAD
  bash instalar.sh
)
```

## Instalación manual con Node.js y npm

Se recomienda Node.js 24. Son compatibles la serie 20 desde 20.19, la serie 22 desde 22.12 y versiones posteriores a la 22. Desde la carpeta del proyecto, ejecuta lo siguiente.

```sh
npm ci --include=dev && npm start
```

## Dirección local y datos guardados

Los scripts abren [JustMusic en localhost](http://localhost:5173). Si el puerto está ocupado, cierra la otra instancia antes de iniciar. Usa siempre el mismo navegador, perfil y puerto para recuperar tus listas, biblioteca y ajustes. Si antes usabas otro puerto, puedes mantenerlo con `npm start -- --port 5174` (en PowerShell, `npm.cmd start -- --port 5174`). Cambia 5174 por tu puerto anterior. Mantén la música fuera de la carpeta de instalación.

## Fuentes de música

En **Fuentes → Añadir carpeta**, elige una ubicación por vez. Todas aparecen en la misma biblioteca. Usa el botón de sincronización de cada carpeta para actualizarla o reconectarla. Si el navegador solicita permisos al volver, selecciona la ubicación original. Quitar una carpeta retira sus temas del catálogo sin modificar archivos ni listas. Las rutas incluyen el nombre de la carpeta y un sufijo para distinguir ubicaciones homónimas. Evita agregar una carpeta y sus subcarpetas por separado.

En **Fuentes → Servicios de música**, elige Spotify o YouTube Music. Busca un tema o guarda un nombre y un enlace compartido de `open.spotify.com` o `music.youtube.com`. La búsqueda y reproducción se abren en el servicio externo. Los enlaces se guardan en el navegador. No se importan cuentas, audio ni playlists remotas. Para añadir servicios, registra su dominio y las funciones de búsqueda y validación de enlaces en `providers.js`.

### Versiones de una canción

La biblioteca muestra la carpeta de origen bajo el título. Pulsa el contador **2×** o la ruta del reproductor para ver las rutas relativas, la calidad y el tamaño, reproducir una versión concreta o añadirla a una lista. El navegador no muestra la ruta absoluta.

Se agrupan posibles versiones dentro del mismo disco cuando coinciden artista, título, álbum, numeración y marcas de edición, con hasta dos segundos de diferencia. Las pistas sin duración o artista identificable se mantienen separadas. La agrupación es aproximada. Al abrir el selector se comparan localmente los archivos accesibles de igual tamaño byte por byte. **Copia exacta** indica igualdad del archivo completo. Diferencias en etiquetas o carátulas pueden hacer que dos archivos con el mismo audio aparezcan como distintos.

En **Fuentes → Versión al reproducir**, elige mejor calidad estimada (predeterminada), prioridad de carpetas (ordénalas con las flechas), última versión reproducida o selección manual. Se prefieren las carpetas disponibles. Las listas conservan la ruta concreta que añadiste y cada archivo mantiene su propia nube.

Para actualizar, usa el mismo navegador, perfil, dirección y puerto. El catálogo anterior se conserva en IndexedDB y la nueva biblioteca se guarda por separado. La primera sincronización puede tardar al leer información de calidad. Si una carpeta necesita permiso, reconéctala desde su fila antes de volver a añadirla.

## Listas de reproducción

Pulsa **+** junto a un tema de la biblioteca o de los resultados de búsqueda. Elige una lista o escribe un nombre y pulsa **Crear y añadir**. Cada tema puede aparecer una vez por lista.

En **Mis listas**, abre el selector para elegir una lista con el mouse o las flechas y Enter. Escape cierra el selector. Puedes crear, renombrar y eliminar listas. Usa las flechas para ordenar los temas y la **×** para quitarlos sin borrar los archivos. Pulsa un tema para escuchar la lista desde ahí. Anterior, siguiente y aleatorio siguen esa lista mientras exploras la biblioteca. Para volver a reproducir toda la biblioteca, selecciona un tema desde **Biblioteca**.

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

## Asistente musical y nube 3D

Inicia JustMusic con su servidor local de Vite. En **Preferencias** desactiva **Modo demo local**. Para OpenAI deja la URL `https://api.openai.com/v1/chat/completions` y el modelo `gpt-5-mini` si tu cuenta tiene acceso. Registra una [clave personal](https://platform.openai.com/api-keys) y elige una contraseña local de al menos 12 caracteres. La API tiene facturación independiente de ChatGPT.

Pulsa **Guardar y desbloquear**. Con OpenAI puedes usar **Comprobar modelo** para consultar el catálogo de tu proyecto. En **Modelo para probar**, elige un modelo compatible con Chat Completions y pulsa **Probar conexión**. Si cambiaste de modelo y funciona, confirma la contraseña local y pulsa **Guardar modelo**. Termina con **Listo**.

La prueba envía un mensaje breve al modelo sin incluir tu música. Tanto la prueba como las consultas pueden generar cargos. JustMusic muestra los tokens de entrada, salida y total cuando el proveedor los informa.

El registro cifrado se conserva en localStorage del navegador y puerto actuales (AES-GCM de 256 bits y PBKDF2-SHA256 con 600 000 iteraciones). Los registros anteriores se pueden desbloquear con su misma contraseña. El formulario de alta maneja la clave mientras la escribes. Durante el desbloqueo el navegador envía el registro cifrado y la contraseña protegida con la clave pública temporal del servidor. Solo Node.js descifra el registro y añade la autorización al consultar al proveedor. El navegador mantiene un identificador de sesión en memoria. Bloquea la clave en Preferencias al terminar. La sesión expira tras 30 minutos de inactividad o al reiniciar Node.js. Si olvidas la contraseña, borra la configuración y vuelve a registrar la clave.

Usa únicamente localhost en un equipo y navegador de confianza. No publiques el servidor. Una extensión o un script malicioso podría capturar el formulario o usar una sesión activa. No guardes secretos en el repositorio. La aplicación estática sin Node.js solo admite la demo.

Si recibes un 401, verifica la clave y el acceso al proyecto. Para un 404 comprueba el modelo y la URL. Para un 429 revisa la cuota y los límites de frecuencia. No compartas tu clave ni captures el formulario de registro.

Para autorizar otro proveedor compatible con Chat Completions y autenticación Bearer, define la variable de entorno `JUSTMUSIC_AI_ENDPOINTS` antes de iniciar Vite con las URL HTTPS completas de confianza separadas por comas. Por ejemplo, en macOS usa `export JUSTMUSIC_AI_ENDPOINTS="https://proveedor.example/v1/chat/completions"` y en PowerShell `$env:JUSTMUSIC_AI_ENDPOINTS="https://proveedor.example/v1/chat/completions"`. Sustituye el ejemplo por la URL real. Usa una clave específica para ese proveedor.

En el modo de reproducción, pasa el mouse por la zona inferior central para mostrar las consultas. Al salir, la barra se oculta y conserva el borrador y los resultados. Si estás escribiendo, se mantiene abierta. En pantallas táctiles pulsa **Preguntar a la IA** y usa la × para ocultar la barra. También puedes abrir las preguntas con el icono de destellos junto a los ajustes, incluso en pausa. Elige una sugerencia o escribe una pregunta. Enter envía la pregunta desde la barra inferior. Los controles de reproducción permanecen visibles. Escape cierra el panel.

Al enviar, Node.js contacta con el proveedor configurado. Comparte tu pregunta, título (puede derivarse del nombre de archivo), artista, álbum, año, género y créditos de composición disponibles. No adjunta audio ni rutas. Pueden aplicarse cargos y políticas de retención del proveedor. Las respuestas pueden contener errores. Cambiar de pista cancela la espera.

**Nubes guardadas.** Al volver al tema en modo de reproducción se recuperan los últimos nodos y fuentes desde IndexedDB en el mismo navegador y dirección local, incluso con la clave bloqueada. Recuperarlos consume cero tokens. Las imágenes externas pueden volver a cargarse. La copia local de resultados se guarda sin cifrar y excluye la pregunta, la clave y el diagnóstico. La demo se guarda por separado. La identificación usa carpeta, ruta y tamaño del archivo.

**Ocultar nodos** conserva la copia. La papelera elimina la nube de ese tema. Enviar otra consulta reemplaza la nube si hay recomendaciones nuevas. Cancelar, recibir un error o una respuesta sin recomendaciones conserva la anterior. El límite de Preferencias se aplica a consultas nuevas. Borrar los datos del sitio elimina todas las nubes.

El modelo debe devolver JSON con el formato `{"results":[{"id":"a","type":"película","affinity":92,"parentAffinity":null,"image":"https://…","text":"Descripción breve","url":"https://…","youtubeUrl":null,"related":[],"children":[]}]}`. Se muestran por defecto los dos resultados válidos de mayor afinidad estimada con el tema. En Preferencias puedes elegir entre 1 y 20 resultados principales. Pulsa un nodo para abrir su enlace en otra pestaña. En pantallas pequeñas desliza las sugerencias horizontalmente. Las imágenes se cargan desde sitios externos que pueden recibir tu IP. Si falta la imagen o no se puede cargar, aparece una ilustración local según el tipo de contenido. Comprueba los enlaces antes de abrirlos.

### Pruebas sin clave API

Con un tema seleccionado, activa **Preferencias → Modo demo local** y pulsa **Probar sugerencias**. Elige una sugerencia y pulsa **Enviar**. Cada categoría incluye cuatro ejemplos ficticios con ilustraciones y fichas locales. El límite de resultados sigue aplicándose. Los ejemplos son fijos y no dependen de la canción. El modo demo se conserva en este navegador. Desactívalo en Preferencias para volver a usar el proveedor.

### Explorar conexiones

**Contenidos relacionados** da prioridad a películas, series, libros y después otros contenidos. El límite en Preferencias cuenta solo los resultados principales. Para ver las cuatro categorías en la demo, elige cuatro resultados.

En **Preferencias → Velocidad de giro de la nube** puedes elegir 72, 36 o 18 segundos por vuelta. El ajuste normal es de 36 segundos y se guarda en el navegador. Arrastra cualquier zona de la nube en horizontal o vertical para girarla en 3D. Los controles bajo la nube permiten pausar el giro automático o girar por pasos. En escritorio aparecen también los niveles secundarios como etiquetas pequeñas. En pantallas estrechas usa el botón de conexiones para verlos. El icono de conexiones abre la cadena de un resultado, desde el nivel 1 hasta el 4 si hay datos. Pulsa **Resultados** para volver. Las líneas continuas indican la jerarquía y las punteadas unen resultados que el proveedor identifica como relacionados. Cada nodo incluye como máximo un sucesor en `children` y puede indicar otros identificadores en `related`. Los niveles se solicitan juntos, sin llamadas adicionales al girar o explorar.

La afinidad estima la cercanía a la canción de 0 a 100. Una relación directa documentada corresponde a 100, una afinidad temática a 50 y la ausencia de relación a 0.

La IA estima la afinidad con la canción (`affinity`, de 0 a 100) y, en cada rama, con el nodo anterior (`parentAffinity`). Los porcentajes son orientativos. Si faltan, se conserva el orden de los resultados sin puntuación. Los nodos con mayor afinidad tienden a estar más cerca de la portada. La perspectiva y el espacio disponible también influyen en la distancia visible.

Pasa el mouse sobre una etiqueta para resaltar sus conexiones. Usa **Reorganizar nodos** para cambiar la distribución, **Ocultar nodos** para ocultarlos temporalmente y el ojo en la barra de consultas para recuperarlos. **Limpiar nodos** descarta los resultados. Estas acciones no hacen consultas nuevas.

La barra de actividad distingue entre espera y procesamiento. **Cancelar consulta** interrumpe la solicitud local. El proveedor podría haber empezado a procesarla y cobrar por ella.

### Enlaces, búsqueda web y diagnóstico

En cualquiera de los cuatro niveles, el botón rojo **YouTube** abre en otra pestaña el video que el modelo recomienda para esa obra en `youtubeUrl`. El enlace principal se conserva. Con búsqueda web, el identificador del video debe aparecer también en las fuentes. En modo normal se valida el formato del enlace, pero el video podría estar equivocado o no estar disponible.

Si falta una URL HTTPS válida, el nodo abre una búsqueda por título en IMDb, Google Books, MusicBrainz, Apple Podcasts o Google. El sitio recibe el texto al abrir el enlace. Si el modelo devuelve una lista vacía, la app muestra búsquedas sobre la canción y las identifica como tales. Los enlaces directos del modo normal son sugerencias del modelo y pueden fallar.

Con OpenAI desbloqueado, elige **Preferencias → Modo de consulta**. **Normal** usa Chat Completions. **Búsqueda web de OpenAI** usa Responses con búsqueda. **Híbrido** primero genera asociaciones y luego busca fuentes, imágenes y videos en una segunda consulta. Si faltan resultados principales, la misma búsqueda intenta completar el límite con obras nuevas que tengan una fuente consultada. Conserva las sugerencias aunque falten fuentes o falle la segunda consulta. Si la primera no propone obras, la segunda busca recomendaciones directamente.

### Prioridad de fuentes

Abre **Preferencias** y activa **Priorizar fuentes**, justo debajo de **Resultados por consulta**. La opción está desactivada de forma predeterminada. Puedes configurarla incluso en la demo o con la clave bloqueada.

El orden inicial es el siguiente.

1. Páginas originales de la obra o de sus creadores encontradas por OpenAI.
2. Sitios públicos de instituciones, medios y archivos.
3. Sitios personales y blogs de autor.
4. Otras fuentes y referencias de buscadores.

Usa las flechas para mover una categoría o pulsa **Restablecer orden**. El navegador guarda tanto el orden como la activación de la opción.

Para aplicar la prioridad, desactiva la demo, desbloquea OpenAI y elige **Búsqueda web de OpenAI** o **Híbrido** en **Modo de consulta**. La preferencia orienta la elección entre fuentes de relevancia y fiabilidad similares en búsquedas nuevas. Las nubes guardadas se conservan sin cambios.

[OAI-SearchBot](https://developers.openai.com/api/docs/bots) es un rastreador. La API no identifica qué páginas encontró ni permite elegir motores externos.

### Consumo y diagnóstico

**Tokens estimados por consulta** compara los modos según el límite elegido. El rango aproxima la entrada y la salida para una pregunta breve con uno a cuatro nodos por resultado principal. Híbrido incluye ambas consultas. La demo consume cero tokens. Se excluyen los tokens variables de contenido web y razonamiento. El consumo real puede quedar fuera del rango. Al finalizar, consulta el consumo informado por el proveedor.

Ambos modos web necesitan un modelo compatible con Responses y búsqueda web. Pueden generar cargos adicionales y compartir términos con servicios externos. El híbrido puede tardar más. **Probar conexión** solo verifica Chat Completions. Los enlaces a obras y videos se cotejan con las fuentes, lo cual no garantiza que la interpretación sea correcta. Consulta **Ver fuentes** para revisarlas.

El icono superior izquierdo de cada nodo indica el vínculo con la canción o con el nodo anterior. Al pasar el ratón o enfocar el nodo aparece el nombre. Los tipos son banda sonora, inspiración, influencia artística, afinidad temática o emocional, contexto cultural, historia y similitud sonora. La cadena indica un vínculo sin clasificar. El porcentaje estima la afinidad por separado.

Activa **Diagnóstico JSON** antes de consultar para ver el contenido devuelto por el modelo mediante **Ver JSON**. Se muestra como texto, hasta 64 000 caracteres. No incluye las cabeceras de autorización. Puede contener datos personales. Ambas opciones están desactivadas al recargar.

## Apoya el proyecto

Si disfrutas escuchando música con JustMusic, puedes [hacer una donación voluntaria a través de PayPal](https://paypal.me/ramonmillanh) para apoyar su desarrollo. Tú eliges el monto.

---

## English

[Español](#español) · [English](#english)

**Windows** · [Installation, startup and updates](README.windows.md#english)

JustMusic is a local music player built with React and Vite. Browse your library, watch real-time audio visualizations and enjoy backgrounds based on album artwork.

Playback, playlists and the demo work without an account or API key. AI features are optional. This guide uses the Spanish labels shown in the app.

## Features

- Shuffle, repeat a track, adjust volume and seek within a track.
- View metadata, cover art and original file quality.
- Save custom artwork on your computer.
- Select and edit playlists and reorder tracks.
- Explore a 3D cloud of recommendations with optional web search and source links.
- Use the responsive layout on desktop or mobile.
- Click the expand button next to the volume control to enter playback mode. Click it again or press Escape to return to the library.

## Quick installation on macOS

Open **Terminal** and paste the entire block. Installation requires internet access. If macOS prompts you to install Apple’s Command Line Tools, click **Install**, wait for installation to finish and paste the block again. These tools include Git.

The installer reuses compatible versions of Node.js and npm. If needed, it installs [nvm](https://github.com/nvm-sh/nvm) and Node.js 24 for your user account. It downloads dependencies with `npm ci` and opens the app.

```sh
(
  set -e
  proyecto="$HOME/JustMusic"
  git clone https://github.com/GitRamonMillan/JustMusic.git "$proyecto"
  cd "$proyecto"
  bash instalar.sh
)
```

If you already have the project, open its folder in Terminal and run `bash instalar.sh`. Update older installations first. Keep Terminal open and click **Abrir carpeta** (Open folder) to choose your music. Press **Ctrl + C** to stop the server.

## Reopen JustMusic on macOS

```sh
cd "$HOME/JustMusic" && bash iniciar.sh
```

## Update from Git on macOS

Stop the server. Run the following command in Terminal, adjusting the path if needed.

```sh
cd "$HOME/JustMusic" && bash actualizar.sh
```

The updater checks the `main` branch, the official HTTPS remote and local changes. It proceeds only if Git can fast-forward. It then runs the installer and opens the app. If dependency installation fails, run `bash instalar.sh` again. The scripts leave your music and local artwork untouched.

If your version predates `actualizar.sh`, run this block once.

```sh
(
  set -e
  cd "$HOME/JustMusic"
  test "$(git remote get-url origin)" = https://github.com/GitRamonMillan/JustMusic.git
  test "$(git branch --show-current)" = main
  cambios=$(git status --porcelain)
  test -z "$cambios"
  git fetch origin main
  git merge-base --is-ancestor HEAD FETCH_HEAD
  git merge --ff-only --no-overwrite-ignore FETCH_HEAD
  bash instalar.sh
)
```

## Manual installation with Node.js and npm

We recommend Node.js 24. Supported versions include 20.19 and later in the 20.x series, 22.12 and later in the 22.x series, and major versions above 22. From the project folder, run the following command.

```sh
npm ci --include=dev && npm start
```

## Local address and saved data

The scripts open [JustMusic on localhost](http://localhost:5173). If the port is busy, close the other instance first. Use the same browser, profile and port to recover your library, playlists and settings. To keep using an older port, run `npm start -- --port 5174` or, in PowerShell, `npm.cmd start -- --port 5174`. Replace 5174 with your previous port. Keep music outside the installation folder.

## Music sources

Use **Fuentes → Añadir carpeta** to add one folder at a time to a shared library. Sync or reconnect each folder individually. Select the original folder if the browser asks again. Removing a folder leaves files and playlists untouched. Paths include the folder name and a suffix for duplicate names. Avoid adding a folder and its subfolders separately.

Under **Fuentes → Servicios de música**, choose Spotify or YouTube Music. Search for a track or save a name and a shared link from `open.spotify.com` or `music.youtube.com`. Search and playback open on the external service. Bookmarks stay in the browser. JustMusic does not import accounts, audio or remote playlists. Add more services by registering the domain, search and link validation functions in `providers.js`.

### Track versions

The library shows the source folder below each title. Click **2×** or the path in the player to see relative paths, quality and size, play a specific file or add it to a playlist. The browser does not expose absolute paths.

Within an album, JustMusic groups possible versions with matching artist, title, album, numbering and edition markers when durations are within two seconds. Tracks without a known artist or duration stay separate. Grouping is approximate. Opening the selector compares accessible files of equal size byte by byte locally. **Copia exacta** means the entire file matches. Different artwork or tags can make files with identical audio appear distinct.

Under **Fuentes → Versión al reproducir**, choose estimated best quality (default), folder priority (use the arrows), last version played or manual selection. Available folders take precedence. Playlists retain the exact file you added and each file keeps its own cloud.

When updating, keep the same browser, profile, address and port. IndexedDB retains the previous catalog and stores the new library separately. The first sync may take longer to read quality information. If a folder requires permission, reconnect it from its row before adding it again.

## Playlists

Click **+** next to a track in your library or search results. Choose a playlist or enter a name and click **Crear y añadir** (Create and add). Each track can appear once per playlist.

Open the selector in **Mis listas** (My playlists). Use the mouse or the arrow keys and Enter to select a playlist. Escape closes the selector. You can create, rename and delete playlists. Use the arrows to reorder tracks and **×** to remove a track from the playlist without deleting its file.

Click a track to start playing from that point. Previous, next and shuffle follow the playlist while you browse. To resume playing your entire library, select a track under **Biblioteca** (Library).

Playlists are saved in this browser for this local address. JustMusic identifies tracks by their root folder name and relative path. If you switch folders, missing tracks stay in your playlists and are skipped during playback. Identical paths in folders with the same name can match. Clearing site data removes your playlists.

## Supported formats

JustMusic recognizes MP3, M4A, AAC, WAV, OGG, Opus, FLAC and WebA files. Playback depends on the codecs available in your browser. You may need to select the folder again or grant access when you return.

## Local data

The browser reads music directly from the folder you select and stores your catalog and session locally. The local server saves custom artwork in `caratulas/`, which Git ignores.

## Development

The interface uses React and Vite. The visualizer uses Web Audio and Canvas. JustMusic reads tags with music-metadata.

- `npm test` runs the tests.
- `npm run build` builds the app in `dist/`.

Custom artwork relies on a Node.js service in the local Vite server. Deploying that feature on a static host such as GitHub Pages requires changes.

## Music assistant and 3D cloud

Start JustMusic with its local Vite server. In **Preferencias** (Preferences), turn off **Modo demo local**. For OpenAI, keep `https://api.openai.com/v1/chat/completions` and `gpt-5-mini` if your account has access. Enter a [personal API key](https://platform.openai.com/api-keys) and choose a local password of at least 12 characters. OpenAI bills API usage separately from ChatGPT.

Click **Guardar y desbloquear** (Save and unlock). With OpenAI, **Comprobar modelo** checks your project's model catalog. Under **Modelo para probar**, choose a Chat Completions model and click **Probar conexión** (Test connection). If you changed models and the test succeeds, confirm your local password and click **Guardar modelo**. Click **Listo** to finish.

The test sends a short message without your music. Both tests and queries may incur charges. JustMusic displays input, output and total token counts when the provider reports them.

### Key storage and troubleshooting

Your browser stores the encrypted record in localStorage for the current local address and port. JustMusic uses 256-bit AES-GCM and PBKDF2-SHA256 with 600,000 iterations. Existing records still work with their original passwords.

The registration form handles your key as you type it. To unlock it, the browser sends the encrypted record and the password protected by the server’s temporary public key. Only Node.js decrypts the record and adds authorization to provider requests. The browser keeps a session identifier in memory. Lock the key in **Preferencias** when finished. Sessions expire after 30 minutes of inactivity or when Node.js restarts. If you forget your password, delete the configuration and register the key again.

Use localhost on a trusted computer and browser. Keep the server private. Malicious extensions or scripts could capture form data or use an active session. Keep secrets out of the repository. A static deployment without Node.js supports only the assistant demo.

- **401** — Check your key and project access.
- **404** — Check the model identifier and endpoint URL.
- **429** — Check your quota and rate limits.

Keep your key private and avoid screenshots of the registration form.

To allow another Chat Completions provider with Bearer authentication, set `JUSTMUSIC_AI_ENDPOINTS` before starting Vite. Supply a comma-separated list of complete, trusted HTTPS endpoints. On macOS use `export JUSTMUSIC_AI_ENDPOINTS="https://provider.example/v1/chat/completions"`. In PowerShell use `$env:JUSTMUSIC_AI_ENDPOINTS="https://provider.example/v1/chat/completions"`. Replace the example with the real endpoint and use a key issued for that provider.

### Ask about a track

In playback mode, hover near the bottom center to show the prompt bar. Moving away hides it while preserving the draft and results. It stays open while you type. On touchscreens, tap **Preguntar a la IA** (Ask AI) and use × to hide the bar. The sparkles icon next to settings also opens the assistant while playback is paused. Choose a suggestion or type a question and press Enter. Playback controls stay visible. Escape closes the panel.

When you submit a question, Node.js sends it to your configured provider along with the title (possibly derived from the filename), artist, album, year, genre and available songwriting credits. Audio and file paths stay local. Provider charges and retention policies may apply. Responses may contain errors. Switching tracks cancels the pending request.

**Saved clouds.** Return to the track in playback mode to restore its latest nodes and sources from IndexedDB in the same browser and local address. This works with the key locked and uses zero tokens. External images may reload. Results are stored locally without encryption. The saved record excludes your question, key and diagnostic output. Demo results are stored separately. The folder, path and file size identify the track.

**Ocultar nodos** (Hide nodes) keeps the saved copy. The trash button deletes that track's cloud. A new query replaces the cloud when it returns new recommendations. Cancellations, errors and empty recommendations preserve the previous cloud. The limit in Preferences applies to new queries. Clearing site data removes all clouds.

The model returns JSON in the following format.

```json
{"results":[{"id":"a","type":"película","affinity":92,"parentAffinity":null,"image":"https://…","text":"Descripción breve","url":"https://…","youtubeUrl":null,"related":[],"children":[]}]}
```

By default, JustMusic shows the two valid results with the highest estimated affinity to the track. Choose 1–20 top-level results in **Preferencias**. Click a node to open its link in a new tab. On small screens, swipe through suggestions horizontally. External image hosts may receive your IP address. A local illustration for the content type appears if the image is missing or fails to load. Check links before opening them.

### Try the demo without an API key

Select a track, enable **Preferencias → Modo demo local** and click **Probar sugerencias**. Choose a suggestion and click **Enviar** (Send). Each category has four fictional examples with local illustrations and detail pages. The result limit still applies. Examples are fixed regardless of the track. The browser remembers demo mode. Turn it off in Preferences to use your provider again.

### Explore connections

**Contenidos relacionados** (Related content) prioritizes films, series, books and then other content. The limit applies only to top-level results. Choose four results to see all four demo categories.

Under **Preferencias → Velocidad de giro de la nube**, choose 72, 36 or 18 seconds per rotation. The default is 36 seconds. Your browser remembers the setting. Drag anywhere on the cloud horizontally or vertically to rotate it in 3D. Use the controls below it to pause automatic rotation or rotate in steps.

Desktop layouts show secondary levels as small tags. On narrow screens, use the connections button to reveal them. It opens a chain from level 1 through level 4 when available. Click **Resultados** to return. Solid lines show the hierarchy. Dotted lines connect results the provider identifies as related. Each node can have one successor in `children` and reference other IDs in `related`. All levels are requested together. Rotating and exploring require no further calls.

The model estimates affinity to the track (`affinity`) and to the previous node in each branch (`parentAffinity`). A score of 100 means a documented direct connection, 50 indicates thematic similarity and 0 means no connection. These scores are approximate. Unscored results keep their relative order. Higher scores tend to bring nodes closer to the cover, though perspective and available space also affect distance.

Hover over a tag to highlight its connections. **Reorganizar nodos** rearranges the cloud. **Ocultar nodos** hides it temporarily. The eye icon on the prompt bar brings it back. **Limpiar nodos** clears saved results. None of these actions sends another query.

The activity bar distinguishes waiting from processing. **Cancelar consulta** cancels the local request. Your provider may already have started processing it and may charge for it.

### Links, web search and diagnostics

At any level, the red **YouTube** button opens the video recommended in `youtubeUrl` in a new tab. The main link remains available. With web search enabled, the video ID must also appear in the sources. Normal mode checks the URL format, but the video may be incorrect or unavailable.

If a valid HTTPS URL is missing, the node opens a title search on IMDb, Google Books, MusicBrainz, Apple Podcasts or Google. The site receives the search text when you open the link. If the model returns an empty list, JustMusic labels and displays suggested searches about the track. Direct links in normal mode come from the model and may fail.

With OpenAI unlocked, choose **Preferencias → Modo de consulta** (Query mode).

- **Normal** uses Chat Completions.
- **Búsqueda web de OpenAI** uses Responses with web search.
- **Híbrido** generates connections first, then makes a second request for sources, images and videos. If the first list is short, the search also looks for additional works backed by sources. Original suggestions remain available if sources are missing or the second request fails. If the first request suggests no works, the second searches directly for recommendations.

### Source priority

Open **Preferencias** (Preferences) and enable **Priorizar fuentes** (Prioritize sources) just below **Resultados por consulta** (Results per query). This option is off by default. You can configure it in demo mode or while the key is locked.

The default order is as follows.

1. Original pages for a work or its creators found through OpenAI search.
2. Public websites run by institutions, media outlets and archives.
3. Personal websites and individual authors’ blogs.
4. Other sources and search engine references.

Use the arrows to move a category or click **Restablecer orden** (Reset order). Your browser remembers both the order and whether the option is enabled.

To apply your preferences, turn off demo mode, unlock OpenAI and select **Búsqueda web de OpenAI** (Web) or **Híbrido** (Hybrid) under **Modo de consulta** (Query mode). The order guides new searches when sources are similarly relevant and reliable. Saved clouds remain unchanged.

[OAI-SearchBot](https://developers.openai.com/api/docs/bots) is a crawler. The API does not identify which pages it discovered or let you choose external search engines.

### Usage and diagnostics

**Tokens estimados por consulta** compares estimated input and output across modes for the selected limit. The range assumes a short question and one to four nodes per top-level result. Hybrid includes both requests. The demo uses zero tokens. Estimates exclude variable web content and reasoning tokens. Actual usage may fall outside the range. Check the provider's reported usage after each query.

Both web modes require a model that supports Responses and web search. They may incur extra charges and share search terms with external services. Hybrid may take longer. **Probar conexión** tests Chat Completions only. JustMusic checks links to works and videos against sources. The interpretation can still be wrong. Click **Ver fuentes** to review the sources.

The upper-left icon on each node identifies its connection to the track or previous node. Hover over the node or focus it to see the label. Types include soundtrack, inspiration, artistic influence, thematic or emotional similarity, cultural context, history and sonic similarity. A chain marks an unclassified connection. The percentage separately estimates affinity.

Enable **Diagnóstico JSON** before submitting a query, then click **Ver JSON** to inspect up to 64,000 characters of the model response as text. Authorization headers are excluded. The response may contain personal data. Reloading resets web search and diagnostics to off.

## Support the project

If you enjoy listening to music with JustMusic, you can [make a voluntary contribution through PayPal](https://paypal.me/ramonmillanh) to support its development. You choose the amount.
