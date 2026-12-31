import { existsSync, readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

/**
 * Pone en la página la versión, el tamaño y el enlace del instalador publicado.
 * GitHub escribe version.json al publicar la página. Sin ese archivo se usan datos de ejemplo.
 */
function instalador() {
  const datos = existsSync('version.json')
    ? JSON.parse(readFileSync('version.json', 'utf8'))
    : { version: '0.0.0', bytes: 113e6, url: '#descarga' }
  return {
    name: 'instalador',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html
          .replaceAll('%INSTALADOR%', datos.url)
          .replaceAll('%VERSION%', datos.version)
          .replaceAll('%MB%', String(Math.round(datos.bytes / 1e6)))
    }
  }
}

// Rutas relativas: la página funciona igual en github.io/Pepitas/ o en un dominio propio.
export default defineConfig({ base: './', plugins: [instalador()] })
