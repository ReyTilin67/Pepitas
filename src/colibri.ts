import { ALTO, ANCHO, dibujarCuenta, preparar } from './cuentas'
import { COLIBRI, COLORES } from './colibri-dibujo'

interface Cuenta {
  letra: string
  /** Lugar en el tejido, en milímetros. */
  x: number
  y: number
  /** De dónde llega y cuándo sale. */
  dx: number
  dy: number
  espera: number
  /** Cuánto la movió el ratón. */
  mx: number
  my: number
  vx: number
  vy: number
}

const COLUMNAS = COLIBRI[0]!.length + 0.5
const VUELO = 620
/** Lo que el lienzo sobresale por arriba y por abajo, para las cuentas que llegan. */
const AIRE = 0.1

/** Arma el colibrí cuenta por cuenta. Después, las cuentas se apartan al pasar el ratón. */
export function animarColibri(caja: HTMLElement) {
  const lienzo = document.createElement('canvas')
  const cuentas: Cuenta[] = []
  COLIBRI.forEach((fila, f) =>
    [...fila].forEach((letra, c) => {
      if (letra === '.') return
      const x = (c + (f % 2 ? 0.5 : 0)) * ANCHO
      const y = f * ALTO
      // Empieza por la flor y termina en la cola.
      const lejos = Math.hypot(x - 72, y - 14) / 90
      cuentas.push({ letra, x, y, dx: (Math.random() - 0.5) * 16, dy: -10 - Math.random() * 14, espera: lejos * 1500 + Math.random() * 380, mx: 0, my: 0, vx: 0, vy: 0 })
    })
  )
  const fin = Math.max(...cuentas.map((c) => c.espera)) + VUELO

  let g: CanvasRenderingContext2D
  let ancho = 0
  let alto = 0
  let escala = 1
  let arriba = 0
  let sellos = new Map<string, HTMLCanvasElement>()
  let inicio = 0
  let pedido = 0
  let raton: { x: number; y: number } | null = null

  function medir() {
    ancho = caja.clientWidth
    alto = caja.clientHeight * (1 + 2 * AIRE)
    if (!ancho) return
    escala = ancho / (COLUMNAS * ANCHO)
    arriba = caja.clientHeight * AIRE + (caja.clientHeight - COLIBRI.length * ALTO * escala) / 2
    g = preparar(lienzo, ancho, alto)
    const nitidez = lienzo.width / ancho
    sellos = new Map(
      Object.entries(COLORES).map(([letra, color]) => {
        const sello = document.createElement('canvas')
        sello.width = Math.ceil(ANCHO * escala * nitidez)
        sello.height = Math.ceil(ALTO * escala * nitidez)
        dibujarCuenta(sello.getContext('2d')!, 0, 0, sello.width, sello.height, color)
        return [letra, sello]
      })
    )
    mover()
  }

  function cuadro(ahora: number) {
    pedido = 0
    inicio ||= ahora
    const t = ahora - inicio
    let sigue = t < fin
    const radio = 6
    g.clearRect(0, 0, ancho, alto)
    for (const c of cuentas) {
      const p = Math.min(1, Math.max(0, (t - c.espera) / VUELO))
      if (p === 0) continue
      if (t >= fin) {
        if (raton) {
          const lx = c.x + ANCHO / 2 - raton.x
          const ly = c.y + ALTO / 2 - raton.y
          const d = Math.hypot(lx, ly)
          if (d < radio) {
            const empuje = ((radio - d) / radio) * 0.32
            c.vx += (lx / (d || 1)) * empuje
            c.vy += (ly / (d || 1)) * empuje
          }
        }
        c.vx = (c.vx - c.mx * 0.09) * 0.8
        c.vy = (c.vy - c.my * 0.09) * 0.8
        c.mx += c.vx
        c.my += c.vy
        if (Math.abs(c.mx) + Math.abs(c.my) + Math.abs(c.vx) + Math.abs(c.vy) > 0.01) sigue = true
        else c.mx = c.my = c.vx = c.vy = 0
      }
      const falta = (1 - p) ** 3
      g.globalAlpha = Math.min(1, p * 3)
      g.drawImage(sellos.get(c.letra)!, (c.x + c.dx * falta + c.mx) * escala, arriba + (c.y + c.dy * falta + c.my) * escala, ANCHO * escala, ALTO * escala)
    }
    g.globalAlpha = 1
    if (sigue) mover()
  }

  function mover() {
    pedido ||= requestAnimationFrame(cuadro)
  }

  function apuntar(evento: PointerEvent) {
    const r = caja.getBoundingClientRect()
    raton = { x: (evento.clientX - r.left) / escala, y: (evento.clientY - r.top + r.height * AIRE - arriba) / escala }
    mover()
  }

  function soltar() {
    raton = null
    mover()
  }

  lienzo.setAttribute('aria-hidden', 'true')
  caja.append(lienzo)
  caja.classList.add('vivo')
  new ResizeObserver(medir).observe(caja)
  caja.addEventListener('pointermove', apuntar)
  caja.addEventListener('pointerdown', apuntar)
  for (const evento of ['pointerleave', 'pointercancel', 'pointerup'] as const) {
    caja.addEventListener(evento, (e) => {
      if (evento !== 'pointerup' || e.pointerType !== 'mouse') soltar()
    })
  }
}
