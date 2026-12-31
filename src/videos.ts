import { quieto } from './cuentas'

// Sin este archivo la página sirve igual: cada enlace abre su video.

const pedir = <T extends Element>(selector: string) => document.querySelector<T>(selector)!

const ahorra = () => (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true

/** En pantallas pequeñas o con ahorro de datos se usa la versión liviana. */
function fuente(enlace: string) {
  return ahorra() || matchMedia('(max-width: 700px), (max-height: 500px)').matches ? enlace.replace(/\.mp4$/, '-liviano.mp4') : enlace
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

/* Tráiler: arranca solo, sin sonido, cuando se ve. Los navegadores no dejan arrancar con sonido. */

const abrirTrailer = pedir<HTMLAnchorElement>('#ver-trailer')
const trailer = document.createElement('video')
const conSonido = document.createElement('button')
let seVe = false
let loPausaron = false
let propia = false

function pausarTrailer() {
  if (trailer.paused) return
  propia = true
  trailer.pause()
}

/** Reproduce el tráiler solo mientras se ve, salvo que la persona lo haya pausado. */
function atenderTrailer() {
  if (!trailer.isConnected || loPausaron || trailer.ended) return
  if (seVe && !visor.open) trailer.play().catch(() => {})
  else pausarTrailer()
}

function ponerTrailer(src: string) {
  trailer.src = src
  trailer.controls = true
  trailer.playsInline = true
  trailer.setAttribute('aria-label', 'Tráiler de Pepitas')
  abrirTrailer.before(trailer)
}

trailer.addEventListener('playing', () => {
  loPausaron = false
  propia = false
  trailer.classList.add('listo')
  abrirTrailer.hidden = true
  conSonido.hidden = !trailer.muted
})
trailer.addEventListener('pause', () => {
  if (!propia && !trailer.ended) loPausaron = true
  propia = false
})
trailer.addEventListener('volumechange', () => {
  if (!trailer.muted) conSonido.hidden = true
})
trailer.addEventListener('ended', () => {
  conSonido.hidden = true
})

/** Lo que pide la persona: desde el principio, con sonido y en la mejor calidad. */
function verTrailer() {
  propia = false
  loPausaron = false
  trailer.muted = false
  conSonido.hidden = true
  ponerTrailer(fuente(abrirTrailer.href))
  trailer.focus()
  void reproducir(trailer)
}

abrirTrailer.addEventListener('click', (evento) => {
  if (evento.ctrlKey || evento.metaKey || evento.shiftKey) return
  evento.preventDefault()
  verTrailer()
})

conSonido.type = 'button'
conSonido.className = 'con-sonido'
conSonido.textContent = 'Ver con sonido'
conSonido.hidden = true
conSonido.addEventListener('click', verTrailer)
pedir('#trailer .barra').append(conSonido)

new IntersectionObserver(
  ([entrada]) => {
    seVe = entrada!.isIntersecting
    if (seVe && !trailer.src && !quieto.matches && !ahorra()) {
      trailer.muted = true
      ponerTrailer(abrirTrailer.href.replace(/\.mp4$/, '-liviano.mp4'))
    }
    atenderTrailer()
  },
  { threshold: 0.5 }
).observe(abrirTrailer.parentElement!)
visor.addEventListener('close', atenderTrailer)

seguirDireccion()
