# JustMusic para Windows

JustMusic reproduce música local en el navegador. Incluye reproducción aleatoria, repetición, controles de volumen y posición, metadatos, carátulas y un visualizador de audio. Tras 10 segundos de reproducción sin actividad, la carátula pasa al fondo. Mueve el mouse, toca la pantalla o pulsa una tecla para volver a la biblioteca.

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

Si usaste el ZIP, descarga y extrae la nueva versión en otra carpeta. Copia allí tu carpeta `caratulas` antes de iniciar la instalación. Conserva la versión anterior hasta comprobar que todo funciona.

## Listas de reproducción

Pulsa **+** junto a un tema de la biblioteca o de los resultados de búsqueda. Elige una lista o escribe un nombre y pulsa **Crear y añadir**. Cada tema puede aparecer una vez por lista.

En **Mis listas** puedes crear, renombrar y eliminar listas. Usa las flechas para ordenar los temas y la **×** para quitarlos sin borrar los archivos. Pulsa un tema para escuchar la lista desde ahí. Anterior, siguiente y aleatorio siguen esa lista mientras exploras la biblioteca. Para volver a reproducir toda la biblioteca, selecciona un tema desde **Biblioteca**.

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
npm.cmd run dev -- --open
```

La interfaz usa React y Vite, el visualizador usa Web Audio y Canvas, y music-metadata lee las etiquetas. La compilación genera `dist\`. Las carátulas personalizadas requieren el servicio Node.js de Vite y no funcionan por sí solas en un alojamiento estático.

Consulta el [README principal](README.md) para la instalación en macOS.
