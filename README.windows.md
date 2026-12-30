# JustMusic para Windows

JustMusic reproduce música local en el navegador. Incluye reproducción aleatoria, repetición, controles de volumen y posición, metadatos, carátulas y un visualizador de audio. El botón de expansión junto al volumen activa el modo de reproducción. Pulsa el mismo botón o Escape para regresar a la biblioteca.

La música, las listas y la demo funcionan sin clave API. En esta guía también encontrarás cómo configurar el asistente y explorar la nube 3D.

## Instalación rápida con doble clic

Entorno recomendado para Windows 10 u 11 de 64 bits (x64) con Edge o Chrome. Necesitas internet durante la instalación. No necesitas WSL.

1. Abre el [repositorio de JustMusic](https://github.com/GitRamonMillan/JustMusic) y selecciona **Code → Download ZIP**. Si te pide iniciar sesión, usa una cuenta con acceso al proyecto.
2. Haz clic derecho en el ZIP y selecciona **Extraer todo**. Abre la carpeta que contiene `package.json`. Elige una ruta local corta con permiso de escritura.
3. Haz doble clic en **instalar.cmd**. Si falta Node.js, el script intenta instalar la versión LTS con WinGet. Windows puede pedir autorización. Después, el script instala las dependencias con `npm ci` y abre JustMusic en el navegador predeterminado.
4. Pulsa **Abrir carpeta** y selecciona tu carpeta de música. Mantén abierta la consola mientras escuchas.

Si WinGet no está disponible o la versión instalada es incompatible, instala [Node.js 24 con npm](https://nodejs.org/) y vuelve a abrir **instalar.cmd**. También se admiten Node.js 20 desde 20.19, 22 desde 22.12 y versiones mayores que 22.

## Volver a escuchar

Haz doble clic en **iniciar.cmd**. Si el navegador no se abre, copia la dirección local que muestra Vite en Edge o Chrome. Para detener el servidor pulsa **Ctrl + C** en la consola y confirma si Windows lo solicita.

## Instalación con Git y actualizaciones

Si quieres actualizar con doble clic, elige este método desde el principio. Con [Git para Windows](https://git-scm.com/download/win) instalado, pega este bloque en PowerShell. Necesitas que la carpeta de destino esté libre.

```powershell
$destino = Join-Path $HOME 'JustMusic'
git clone https://github.com/GitRamonMillan/JustMusic.git "$destino"
if ($LASTEXITCODE -eq 0) {
    & (Join-Path $destino 'instalar.cmd')
}
```

Para actualizar, detén el servidor y abre **actualizar.cmd**. El script comprueba el origen HTTPS oficial y la rama `main`, descarga los cambios y solo avanza si no hay modificaciones locales ni commits propios pendientes. Luego ejecuta **instalar.cmd** y abre el reproductor. Si falla la instalación después de actualizar el código, corrige el error y repite **instalar.cmd**.

Si tu clon todavía no tiene el actualizador, comprueba que estás en `main`, que `git status` no muestra cambios y que el origen es el repositorio oficial. Ejecuta `git pull --ff-only origin main` y, si termina bien, abre **instalar.cmd**.

Si usaste el ZIP, descarga y extrae la nueva versión en otra carpeta. Copia allí tu carpeta `caratulas` antes de iniciar la instalación. Conserva la versión anterior hasta comprobar que todo funciona.

## Dirección local y datos guardados

Los scripts abren [JustMusic en localhost](http://localhost:5173). Si el puerto está ocupado, cierra la otra instancia antes de iniciar. Usa siempre el mismo navegador, perfil y puerto para recuperar tus listas, biblioteca y ajustes. Si antes usabas otro puerto, puedes mantenerlo con `npm start -- --port 5174` (en PowerShell, `npm.cmd start -- --port 5174`). Cambia 5174 por tu puerto anterior. Mantén la música fuera de la carpeta de instalación.

## Listas de reproducción

Pulsa **+** junto a un tema de la biblioteca o de los resultados de búsqueda. Elige una lista o escribe un nombre y pulsa **Crear y añadir**. Cada tema puede aparecer una vez por lista.

En **Mis listas**, abre el selector para elegir una lista con el mouse o las flechas y Enter. Escape cierra el selector. Puedes crear, renombrar y eliminar listas. Usa las flechas para ordenar los temas y la **×** para quitarlos sin borrar los archivos. Pulsa un tema para escuchar la lista desde ahí. Anterior, siguiente y aleatorio siguen esa lista mientras exploras la biblioteca. Para volver a reproducir toda la biblioteca, selecciona un tema desde **Biblioteca**.

Las listas se guardan en este navegador y dirección local. Se identifica cada tema por el nombre de la carpeta raíz y la ruta relativa. Si cambias de carpeta, los temas ausentes se conservan y se omiten al reproducir. Dos carpetas con el mismo nombre y rutas idénticas pueden coincidir. Borrar los datos del sitio elimina las listas.

## Formatos y datos locales

JustMusic reconoce MP3, M4A, AAC, WAV, OGG, Opus, FLAC y WebA. La reproducción depende de los códecs del navegador. Quizás debas volver a conceder acceso a la carpeta al regresar.

El navegador lee tu música directamente y guarda el catálogo y la sesión. Usa el mismo perfil y la misma dirección local, incluido el puerto, para recuperarlos. El servidor guarda las carátulas personalizadas en `caratulas\`, excluida de Git. Guarda tu música fuera de la carpeta del proyecto.

## Desarrollo

Con Node.js y npm instalados, puedes ejecutar estos comandos por separado en PowerShell desde la carpeta del proyecto.

```powershell
npm.cmd ci --include=dev
npm.cmd test
npm.cmd run build
npm.cmd start
```

La interfaz usa React y Vite, el visualizador usa Web Audio y Canvas, y music-metadata lee las etiquetas. La compilación genera `dist\`. Las carátulas personalizadas requieren el servicio Node.js de Vite y no funcionan por sí solas en un alojamiento estático.

Consulta el [README principal](README.md) para la instalación en macOS.

## Asistente musical y nube 3D

Inicia JustMusic con su servidor local de Vite. En **Preferencias** desactiva **Modo demo local**. Para OpenAI deja la URL `https://api.openai.com/v1/chat/completions` y el modelo `gpt-5-mini` si tu cuenta tiene acceso. Registra una [clave personal](https://platform.openai.com/api-keys) y elige una contraseña local de al menos 12 caracteres. La API tiene facturación independiente de ChatGPT.

Pulsa **Guardar y desbloquear**. Con OpenAI puedes usar **Comprobar modelo** para consultar el catálogo de tu proyecto. En **Modelo para probar**, elige un modelo compatible con Chat Completions y pulsa **Probar conexión**. Si cambiaste de modelo y funciona, confirma la contraseña local y pulsa **Guardar modelo**. Termina con **Listo**.

La prueba envía un mensaje breve al modelo sin incluir tu música. Tanto la prueba como las consultas pueden generar cargos. JustMusic muestra los tokens de entrada, salida y total cuando el proveedor los informa.

El registro cifrado se conserva en localStorage del navegador y puerto actuales (AES-GCM de 256 bits y PBKDF2-SHA256 con 600 000 iteraciones). Los registros anteriores se pueden desbloquear con su misma contraseña. El formulario de alta maneja la clave mientras la escribes. Durante el desbloqueo el navegador envía el registro cifrado y la contraseña protegida con la clave pública temporal del servidor. Solo Node.js descifra el registro y añade la autorización al consultar al proveedor. El navegador mantiene un identificador de sesión en memoria. Bloquea la clave en Preferencias al terminar. La sesión expira tras 30 minutos de inactividad o al reiniciar Node.js. Si olvidas la contraseña, borra la configuración y vuelve a registrar la clave.

Usa únicamente localhost en un equipo y navegador de confianza. No publiques el servidor. Una extensión o un script malicioso podría capturar el formulario o usar una sesión activa. No guardes secretos en el repositorio. La aplicación estática sin Node.js solo admite la demo.

Si recibes un 401, verifica la clave y el acceso al proyecto. Para un 404 comprueba el modelo y la URL. Para un 429 revisa la cuota y los límites de frecuencia. No compartas tu clave ni captures el formulario de registro.

Para autorizar otro proveedor compatible con Chat Completions y autenticación Bearer, define la variable de entorno `JUSTMUSIC_AI_ENDPOINTS` antes de iniciar Vite con las URL HTTPS completas de confianza separadas por comas. Por ejemplo, en macOS usa `export JUSTMUSIC_AI_ENDPOINTS="https://proveedor.example/v1/chat/completions"` y en PowerShell `$env:JUSTMUSIC_AI_ENDPOINTS="https://proveedor.example/v1/chat/completions"`. Sustituye el ejemplo por la URL real. Usa una clave específica para ese proveedor.

En el modo de reproducción, pasa el mouse por la zona inferior central para mostrar las consultas. Al salir, la barra se oculta y conserva el borrador y los resultados. Si estás escribiendo, se mantiene abierta. En pantallas táctiles pulsa **Preguntar a la IA** y usa la × para ocultar la barra. También puedes abrir las preguntas con el icono de destellos junto a los ajustes, incluso en pausa. Elige una sugerencia o escribe una pregunta. Enter envía la pregunta desde la barra inferior. Los controles de reproducción permanecen visibles. Escape cierra el panel.

Al enviar, Node.js contacta con el proveedor configurado. Comparte tu pregunta, título (puede derivarse del nombre de archivo), artista, álbum, año y género disponibles. No adjunta audio ni rutas. Pueden aplicarse cargos y políticas de retención del proveedor. Las respuestas pueden contener errores. Cambiar de pista limpia la consulta y cancela la espera. Las consultas no se guardan en JustMusic.

El modelo debe devolver JSON con el formato `{"results":[{"id":"a","type":"película","affinity":92,"parentAffinity":null,"image":"https://…","text":"Descripción breve","url":"https://…","related":[],"children":[]}]}`. Se muestran por defecto los dos resultados válidos de mayor afinidad estimada con el tema. En Preferencias puedes elegir entre uno y cuatro. Pulsa un nodo para abrir su enlace en otra pestaña. En pantallas pequeñas desliza las sugerencias horizontalmente. Las imágenes se cargan desde sitios externos que pueden recibir tu IP. Si falta la imagen o no se puede cargar, aparece una ilustración local según el tipo de contenido. Comprueba los enlaces antes de abrirlos.

### Pruebas sin clave API

Con un tema seleccionado, activa **Preferencias → Modo demo local** y pulsa **Probar sugerencias**. Elige una sugerencia y pulsa **Enviar**. Cada categoría incluye cuatro ejemplos ficticios con ilustraciones y fichas locales. El límite de resultados sigue aplicándose. Los ejemplos son fijos y no dependen de la canción. El modo demo se conserva en este navegador. Desactívalo en Preferencias para volver a usar el proveedor.

### Explorar conexiones

**Contenidos relacionados** da prioridad a películas, series, libros y después otros contenidos. El límite en Preferencias cuenta solo los resultados principales. Para ver las cuatro categorías en la demo, elige cuatro resultados.

En **Preferencias → Velocidad de giro de la nube** puedes elegir 72, 36 o 18 segundos por vuelta. El ajuste normal es de 36 segundos y se guarda en el navegador. Arrastra cualquier zona de la nube en horizontal o vertical para girarla en 3D. Los controles bajo la nube permiten pausar el giro automático o girar por pasos. En escritorio aparecen también los niveles secundarios como etiquetas pequeñas. En pantallas estrechas usa el botón de conexiones para verlos. El icono de conexiones abre la cadena de un resultado, desde el nivel 1 hasta el 4 si hay datos. Pulsa **Resultados** para volver. Las líneas continuas indican la jerarquía y las punteadas unen resultados que el proveedor identifica como relacionados. Cada nodo incluye como máximo un sucesor en `children` y puede indicar otros identificadores en `related`. Los niveles se solicitan juntos, sin llamadas adicionales al girar o explorar.

La IA estima la afinidad con la canción (`affinity`, de 0 a 100) y, en cada rama, con el nodo anterior (`parentAffinity`). Los porcentajes son orientativos. Si faltan, se conserva el orden de los resultados sin puntuación. Los nodos con mayor afinidad tienden a estar más cerca de la portada. La perspectiva y el espacio disponible también influyen en la distancia visible.

Pasa el mouse sobre una etiqueta para resaltar sus conexiones. Usa **Reorganizar nodos** para cambiar la distribución, **Ocultar nodos** para ocultarlos temporalmente y el ojo en la barra de consultas para recuperarlos. **Limpiar nodos** descarta los resultados. Estas acciones no hacen consultas nuevas.

La barra de actividad distingue entre espera y procesamiento. **Cancelar consulta** interrumpe la solicitud local. El proveedor podría haber empezado a procesarla y cobrar por ella.

### Enlaces, búsqueda web y diagnóstico

Si falta una URL HTTPS válida, el nodo abre una búsqueda por título en IMDb, Google Books, MusicBrainz, Apple Podcasts o Google. El sitio recibe el texto al abrir el enlace. Si el modelo devuelve una lista vacía, la app muestra búsquedas sobre la canción y las identifica como tales. Los enlaces directos del modo normal son sugerencias del modelo y pueden fallar.

Con OpenAI desbloqueado, activa **Búsqueda web de OpenAI** en Preferencias para usar Responses con la herramienta de búsqueda. Requiere acceso a un modelo compatible y puede generar costos adicionales. **Probar conexión** solo verifica Chat Completions. Los enlaces directos de los resultados web se cotejan con las URL devueltas por la herramienta. Consulta **Ver fuentes** para revisarlas. Si una consulta web falla, desactiva la opción para volver al modo normal.

Activa **Diagnóstico JSON** antes de consultar para ver el contenido devuelto por el modelo mediante **Ver JSON**. Se muestra como texto, hasta 64 000 caracteres. No incluye las cabeceras de autorización. Puede contener datos personales. Ambas opciones están desactivadas al recargar.
