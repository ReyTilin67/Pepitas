// Sin este archivo la página sirve igual: cada enlace abre su video.

const pedir = <T extends Element>(selector: string) => document.querySelector<T>(selector)!

/** En pantallas pequeñas o con ahorro de datos se usa la versión liviana. */
function fuente(enlace: string) {
  const ahorro = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
  return ahorro || matchMedia('(max-width: 700px), (max-height: 500px)').matches ? enlace.replace(/\.mp4$/, '-liviano.mp4') : enlace
}

const reproducir = (video: HTMLVideoElement) =>
  video.play().catch(() => {
    // El navegador puede impedir que arranque solo. Quedan los controles.
  })

/* Tutoriales */

const tutoriales = [...document.querySelectorAll<HTMLAnchorElement>('.tutoriales a')].map((enlace) => ({
  enlace,
  ancla: '#' + enlace.closest('li')!.id,
  titulo: enlace.querySelector('h3')!.textContent!,
  portada: enlace.querySelector('img')!.src
}))

const visor = pedir<HTMLDialogElement>('#visor')
const video = pedir<HTMLVideoElement>('#visor-video')
const copiar = pedir<HTMLButtonElement>('#visor-copiar')
const anterior = pedir<HTMLButtonElement>('#visor-anterior')
const siguiente = pedir<HTMLButtonElement>('#visor-siguiente')
let actual = -1

function mostrar(i: number) {
  if (i === actual) return
  const tutorial = tutoriales[i]!
  actual = i
  pausarTrailer()
  pedir('#visor-titulo').textContent = `${i + 1}. ${tutorial.titulo}`
  copiar.textContent = 'Copiar enlace'
  anterior.hidden = i === 0
  siguiente.hidden = i === tutoriales.length - 1
  siguiente.textContent = 'Siguiente: ' + (tutoriales[i + 1]?.titulo ?? '')
  video.poster = tutorial.portada
  video.src = fuente(tutorial.enlace.href)
  if (!visor.open) visor.showModal()
  void reproducir(video)
}

/** Deja el visor como dice la dirección, para que sirvan los enlaces directos y el botón de atrás. */
function seguirDireccion() {
  const i = tutoriales.findIndex((t) => t.ancla === location.hash)
  if (i >= 0) mostrar(i)
  else if (visor.open) visor.close()
}

function pasar(a: number) {
  history.replaceState(history.state, '', tutoriales[a]!.ancla)
  seguirDireccion()
}

for (const { enlace, ancla } of tutoriales) {
  enlace.addEventListener('click', (evento) => {
    if (evento.ctrlKey || evento.metaKey || evento.shiftKey) return
    evento.preventDefault()
    history.pushState({ desdeLista: true }, '', ancla)
    seguirDireccion()
  })
}

anterior.addEventListener('click', () => pasar(actual - 1))
siguiente.addEventListener('click', () => pasar(actual + 1))
video.addEventListener('ended', () => {
  if (!siguiente.hidden && !document.fullscreenElement) siguiente.focus()
})

copiar.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(location.href)
    copiar.textContent = 'Enlace copiado'
  } catch {
    copiar.textContent = 'No se pudo copiar'
  }
})

pedir('#visor-cerrar').addEventListener('click', () => visor.close())
visor.addEventListener('click', (evento) => {
  if (evento.target === visor) visor.close()
})
visor.addEventListener('close', () => {
  const enlace = tutoriales[actual]?.enlace
  actual = -1
  video.pause()
  video.removeAttribute('src')
  video.load()
  if (tutoriales.some((t) => t.ancla === location.hash)) {
    if (history.state?.desdeLista) history.back()
    else history.replaceState(null, '', location.pathname + location.search)
  }
  enlace?.focus({ preventScroll: true })
})

addEventListener('popstate', seguirDireccion)
addEventListener('hashchange', seguirDireccion)

/* Tráiler */

let trailer: HTMLVideoElement | undefined

function pausarTrailer() {
  trailer?.pause()
}

pedir<HTMLAnchorElement>('#ver-trailer').addEventListener('click', (evento) => {
  const enlace = evento.currentTarget as HTMLAnchorElement
  if (evento.ctrlKey || evento.metaKey || evento.shiftKey) return
  evento.preventDefault()
  trailer = document.createElement('video')
  trailer.controls = true
  trailer.playsInline = true
  trailer.src = fuente(enlace.href)
  trailer.setAttribute('aria-label', 'Tráiler de Pepitas')
  enlace.parentElement!.querySelector('picture')!.replaceWith(trailer)
  enlace.remove()
  trailer.focus()
  void reproducir(trailer)
})

seguirDireccion()
