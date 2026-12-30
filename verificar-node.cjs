// Requisitos comunes de Vite y del asistente local.
const [major,minor] = process.versions.node.split('.').map(Number)
const supported = (major===20 && minor>=19) || (major===22 && minor>=12) || major>22
if (!supported || typeof fetch!=='function' || typeof AbortSignal.any!=='function' ||
    !globalThis.crypto || !globalThis.crypto.subtle) {
  console.error('JustMusic necesita Node.js con Fetch y Web Crypto. Instala Node.js 24 con npm.')
  process.exit(1)
}
