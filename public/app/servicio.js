// Guarda la app en el navegador para abrirla sin internet. Cada versión se guarda completa y por
// aparte, así que nunca se mezclan archivos de dos versiones.

// Ruta de cada archivo y su huella. La compilación las pone aquí.
const ARCHIVOS = {
  "assets/biblioteca-DQ3jG2Nu.css": "sha256-u21mdV4zK2X9gfKf937ALBDGwl+cISgs2XTPPg5ifO0=",
  "assets/biblioteca-Dq6aCDlq.js": "sha256-+LAXz5SRVqGmYR8138cNf6oKrKAu+NuNYwYywfOrRnU=",
  "assets/index-DZXc7Bw2.js": "sha256-J4ohBbiSH7D8Fc1+KU3iHkGLLI4oQxLW9OUebqQkwPw=",
  "assets/index-DjBwDNyR.css": "sha256-O5Ou24wmcPy1ChjKr000O959fgWo76JxvrGG20qPFyM=",
  "assets/principal-BMDapjrj.js": "sha256-SnrJRVsAWw2oU0N0188/cxZojO8yX32a0XkD4xgpeMc=",
  "icono-512.png": "sha256-QTN42TU+gQRWH3ctji7klMjTJdqP9rVSYR0V7wmokuY=",
  "icono-recortable.png": "sha256-Xl1XlfX0xNfCHAHa1ed0Sn+rrk7Da/TPy6x6+J9zPus=",
  "icono.png": "sha256-A66pKF47es6jQc0mQHCeiKPfBUVWnUL/rWFBmvaQ6jc=",
  "./": "sha256-yqLXT0Ny2DeqlQRV3q56cXa2dyfYrr935OdUDY682go=",
  "manifest.webmanifest": "sha256-7GvBYEL4yB35c0TPTGNdLXVgBegQH8/vY5F7AxHovGM="
}
// La dirección es compartida con la página de Pepitas: el nombre distingue lo de la app.
const PREFIJO = 'pepitas-app-'
const NOMBRE = PREFIJO + 'ygxeJlGDziCG'

self.addEventListener('install', (e) => {
  // La huella evita guardar un archivo viejo que siga en la memoria del servidor: si no coincide,
  // esta versión no se instala y se intenta más tarde.
  const pedidos = Object.entries(ARCHIVOS).map(
    ([ruta, integrity]) => new Request(new URL(ruta, self.registration.scope), { integrity, cache: 'reload' })
  )
  e.waitUntil(caches.open(NOMBRE).then((c) => c.addAll(pedidos)))
})

self.addEventListener('activate', (e) => {
  const borrarAnteriores = async () => {
    const nombres = await caches.keys()
    await Promise.all(nombres.filter((n) => n.startsWith(PREFIJO) && n !== NOMBRE).map((n) => caches.delete(n)))
  }
  e.waitUntil(borrarAnteriores())
})

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return
  const responder = async () => {
    const guardados = await caches.open(NOMBRE)
    const pedido = e.request.mode === 'navigate' ? self.registration.scope : e.request
    return (await guardados.match(pedido, { ignoreSearch: true })) ?? fetch(e.request)
  }
  e.respondWith(responder())
})

self.addEventListener('message', (e) => {
  if (e.data === 'actualizar') self.skipWaiting()
})
