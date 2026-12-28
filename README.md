# JustMusic
Reproductor de música local desarrollado con React y Vite. Explora tu biblioteca musical, disfruta de visualizaciones de audio en tiempo real y descubre una experiencia inmersiva con fondos dinámicos basados en las carátulas de tus álbumes.

## Funciones

- Reproducción aleatoria, repetición de pista y controles de volumen y posición.
- Lectura de metadatos, carátulas y calidad del archivo original.
- Carátulas personalizadas guardadas en el equipo.
- Interfaz adaptable a móviles y escritorio.
- Modo centrado tras 10 segundos de inactividad durante la reproducción. La carátula se convierte en un fondo desenfocado. Mueve el mouse, toca la pantalla o pulsa una tecla para volver a la biblioteca.

## Ejecutar en local

Necesitas Node.js y npm. El proyecto se ha probado con Node.js 20.20.2.

Desde la carpeta del proyecto, ejecuta

```sh
npm ci
npm run dev
```

Abre la dirección local que muestra Vite y selecciona **Abrir carpeta**. Elige la carpeta que contiene tu música. Para detener el servidor, pulsa Ctrl + C en la terminal.

JustMusic reconoce archivos MP3, M4A, AAC, WAV, OGG, Opus, FLAC y WebA. La reproducción depende de los códecs disponibles en el navegador. Según el navegador, puede ser necesario volver a seleccionar la carpeta o conceder acceso al regresar.

## Datos locales

El navegador lee los archivos de música directamente desde la carpeta elegida. El catálogo y la sesión se almacenan en el navegador. El servidor local guarda las carátulas personalizadas en `caratulas/`, una carpeta excluida de Git.

## Desarrollo

La interfaz usa React y Vite. El visualizador usa Web Audio y Canvas. La lectura de etiquetas se realiza con music-metadata.

- `npm test` ejecuta las pruebas.
- `npm run build` genera la aplicación en `dist/`.

El servicio de carátulas personalizadas usa Node.js y se habilita en el servidor local de Vite. Un alojamiento estático como GitHub Pages requiere adaptar esa función.
