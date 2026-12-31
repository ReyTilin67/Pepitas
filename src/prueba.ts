import { ALTO, ANCHO, dibujarCuenta, preparar, quieto } from './cuentas'

const COLORES = [
  ['Rojo', '#c62839'],
  ['Verde', '#2e7d43'],
  ['Verde claro', '#8ccb5e'],
  ['Rosado', '#f7a8bd'],
  ['Turquesa', '#2f9fa3'],
  ['Amarillo', '#f6c945']
] as const

/** Las cerezas del primer tutorial: r rojo, v verde, c verde claro, p rosado. */
const CEREZAS = [
  '.................',
  '............c....',
  '..........cccc...',
  '.........ccccccc.',
  '.........vcccc...',
  '........vvv.c....',
  '.......v..v......',
  '......vv...vv....',
  '....vv......v....',
  '....v........v...',
  '..rrrr.......v...',
  '..rprrr....rrrr..',
  '.rprrrr...rprrr..',
  '.rrrrrrr..rprrrr.',
  '.rrrrrr..rrrrrrr.',
  '..rrrrr...rrrrrr.',
  '..rrrr....rrrrr..',
  '...........rrrr..'
]
const COLUMNAS = CEREZAS[0]!.length
const FILAS = CEREZAS.length

/** Lo que va en cada celda: 0 es vacía y lo demás, el lugar del color más uno. */
const GUIA = CEREZAS.flatMap((fila) => [...fila].map((letra) => '.rvcp'.indexOf(letra)))
const INICIAL = GUIA.map((color, i) => (i % COLUMNAS < 9 || i < 7 * COLUMNAS ? color : 0))

const corrida = (fila: number) => (fila % 2 === 0 ? 0.5 : 0)

function vecinas(i: number) {
  const f = Math.floor(i / COLUMNAS)
  const c = i % COLUMNAS
  const lado = corrida(f) ? 1 : -1
  return [
    [f, c - 1],
    [f, c + 1],
    [f - 1, c],
    [f + 1, c],
    [f - 1, c + lado],
    [f + 1, c + lado]
  ].flatMap(([y, x]) => (y! >= 0 && y! < FILAS && x! >= 0 && x! < COLUMNAS ? y! * COLUMNAS + x! : []))
}

/** Cuadrícula para pintar en la página. */
export function montarPrueba(hoja: HTMLElement) {
  const pedir = <T extends Element>(selector: string) => hoja.querySelector<T>(selector)!
  const lienzo = pedir<HTMLCanvasElement>('canvas')
  const deshacer = pedir<HTMLButtonElement>('#prueba-deshacer')
  const reiniciar = pedir<HTMLButtonElement>('#prueba-reiniciar')
  const total = pedir('.total')
  const aviso = pedir('[role=status]')
  const herramientas = [...hoja.querySelectorAll<HTMLButtonElement>('[data-herramienta]')]

  let celdas = [...INICIAL]
  let historia: number[][] = []
  let herramienta = 'pincel'
  let color = 1
  let trazo: { antes: number[]; borra: boolean; ultima: number } | null = null
  let apuntada = -1
  let conTeclado = false
  let completa = false
  const saltos = new Map<number, number>()

  let g: CanvasRenderingContext2D
  let e = 1
  let margenX = 0
  let margenY = 0
  let pedido = 0

  /* Dibujo */

  function medir() {
    const ancho = lienzo.parentElement!.clientWidth
    if (!ancho) return
    const letra = ancho < 480 ? 9 : 13
    margenX = letra * 1.9
    margenY = letra * 1.7
    e = Math.min((ancho - margenX - 1) / ((COLUMNAS + 0.5) * ANCHO), 520 / (FILAS * ALTO))
    const w = margenX + (COLUMNAS + 0.5) * ANCHO * e + 1
    const h = margenY + FILAS * ALTO * e + 1
    lienzo.style.width = w + 'px'
    lienzo.style.height = h + 'px'
    g = preparar(lienzo, w, h)
    g.font = `500 ${letra}px 'Inter Variable', system-ui, sans-serif`
    g.textBaseline = 'middle'
    dibujar()
  }

  const lugar = (i: number) => {
    const f = Math.floor(i / COLUMNAS)
    return { x: margenX + ((i % COLUMNAS) + corrida(f)) * ANCHO * e, y: margenY + f * ALTO * e }
  }

  function pintarCuadro(ahora: number) {
    pedido = 0
    const w = ANCHO * e
    const h = ALTO * e
    g.clearRect(0, 0, lienzo.width, lienzo.height)
    const fa = Math.floor(apuntada / COLUMNAS)
    const ca = apuntada % COLUMNAS
    const numero = (n: number, x: number, y: number, sobre: boolean) => {
      g.fillStyle = sobre ? '#b3273f' : '#6f665e'
      g.fillText(String(n + 1), x, y)
    }
    g.textAlign = 'center'
    for (let c = 0; c < COLUMNAS; c++) numero(c, margenX + (c + 0.75) * w, margenY * 0.45, apuntada >= 0 && c === ca)
    g.textAlign = 'right'
    for (let f = 0; f < FILAS; f++) numero(f, margenX * 0.78, margenY + (f + 0.5) * h, apuntada >= 0 && f === fa)

    g.lineWidth = 1
    g.strokeStyle = '#d2c8bb'
    celdas.forEach((v, i) => {
      if (v) return
      const { x, y } = lugar(i)
      g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1)
      if (!GUIA[i]) return
      g.fillStyle = COLORES[GUIA[i]! - 1]![1]
      g.globalAlpha = 0.24
      g.fillRect(x + 1, y + 1, w - 2, h - 2)
      g.globalAlpha = 1
    })
    const ultimas: (() => void)[] = []
    celdas.forEach((v, i) => {
      if (!v) return
      const { x, y } = lugar(i)
      const tinta = COLORES[v - 1]![1]
      const desde = saltos.get(i)
      const p = desde === undefined ? 1 : (ahora - desde) / 200
      if (p >= 1) {
        saltos.delete(i)
        dibujarCuenta(g, x, y, w, h, tinta)
      } else {
        const crece = p > 0 ? 0.3 * Math.sin(Math.PI * p) : 0
        ultimas.push(() => dibujarCuenta(g, x - (w * crece) / 2, y - (h * crece) / 2, w * (1 + crece), h * (1 + crece), tinta))
      }
    })
    for (const una of ultimas) una()
    if (apuntada >= 0) {
      const { x, y } = lugar(apuntada)
      g.lineWidth = 2
      g.strokeStyle = '#fff'
      g.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5)
      g.strokeStyle = '#2b2622'
      g.strokeRect(x + 1, y + 1, w - 2, h - 2)
    }
    if (saltos.size) dibujar()
  }

  function dibujar() {
    pedido ||= requestAnimationFrame(pintarCuadro)
  }

  /* Estado */

  const botones = COLORES.map(([nombre, tinta], n) => {
    const boton = document.createElement('button')
    const cuantas = document.createElement('span')
    boton.type = 'button'
    boton.style.setProperty('--color', tinta)
    boton.append(cuantas)
    boton.addEventListener('click', () => {
      color = n + 1
      if (herramienta === 'borrador') herramienta = 'pincel'
      actualizar()
    })
    pedir('.colores').append(boton)
    return { nombre, boton, cuantas }
  })

  function actualizar() {
    const suma = celdas.filter(Boolean).length
    botones.forEach(({ nombre, boton, cuantas }, n) => {
      const cuenta = celdas.filter((v) => v === n + 1).length
      cuantas.textContent = String(cuenta)
      boton.setAttribute('aria-label', `${nombre}: ${cuenta} cuentas`)
      boton.title = nombre
      boton.setAttribute('aria-pressed', String(herramienta !== 'borrador' && color === n + 1))
    })
    for (const b of herramientas) b.setAttribute('aria-pressed', String(b.dataset['herramienta'] === herramienta))
    deshacer.disabled = !historia.length
    reiniciar.disabled = celdas.every((v, i) => v === INICIAL[i])
    total.textContent = `${suma} cuentas`

    const lista = GUIA.every((v, i) => !v || celdas[i] === v)
    if (lista && !completa) {
      aviso.textContent = '¡Terminaste las cerezas!'
      total.textContent = `¡Listas! ${suma} cuentas`
      if (!quieto.matches) {
        const ahora = performance.now()
        GUIA.forEach((v, i) => v && saltos.set(i, ahora + 120 + (i % COLUMNAS) * 45))
      }
    } else if (lista) total.textContent = `¡Listas! ${suma} cuentas`
    completa = lista
    dibujar()
  }

  function guardar(antes: number[]) {
    if (antes.every((v, i) => v === celdas[i])) return
    historia.push(antes)
    if (historia.length > 200) historia.shift()
    actualizar()
  }

  function poner(i: number, v: number) {
    if (celdas[i] === v) return
    celdas[i] = v
    if (v && !quieto.matches) saltos.set(i, performance.now())
    dibujar()
  }

  /** Llena la zona del mismo color. Las marcas de las cerezas cuentan como una zona aparte. */
  function llenar(desde: number) {
    const zona = (i: number) => celdas[i]! * 10 + (celdas[i] ? 0 : GUIA[i]!)
    const igual = zona(desde)
    if (celdas[desde] === color) return
    const vistas = new Set([desde])
    for (const i of vistas) for (const v of vecinas(i)) if (zona(v) === igual) vistas.add(v)
    for (const i of vistas) poner(i, color)
  }

  function usar(i: number, borra: boolean) {
    if (borra) poner(i, 0)
    else if (herramienta === 'balde') llenar(i)
    else poner(i, color)
  }

  /* Ratón y dedo */

  function celdaEn(evento: PointerEvent) {
    const r = lienzo.getBoundingClientRect()
    const f = Math.floor((evento.clientY - r.top - margenY) / (ALTO * e))
    const c = Math.floor((evento.clientX - r.left - margenX) / (ANCHO * e) - corrida(f))
    return f >= 0 && f < FILAS && c >= 0 && c < COLUMNAS ? f * COLUMNAS + c : -1
  }

  /** Pinta también las celdas que el puntero saltó entre dos movimientos. */
  function seguir(hasta: number) {
    if (!trazo || hasta < 0 || (herramienta === 'balde' && !trazo.borra)) return
    const a = trazo.ultima < 0 ? hasta : trazo.ultima
    const [f0, c0, f1, c1] = [Math.floor(a / COLUMNAS), a % COLUMNAS, Math.floor(hasta / COLUMNAS), hasta % COLUMNAS]
    const pasos = Math.max(Math.abs(f1 - f0), Math.abs(c1 - c0), 1)
    for (let p = 0; p <= pasos; p++) {
      const f = Math.round(f0 + ((f1 - f0) * p) / pasos)
      const c = Math.round(c0 + ((c1 - c0) * p) / pasos)
      usar(f * COLUMNAS + c, trazo.borra)
    }
    trazo.ultima = hasta
  }

  function apuntar(i: number) {
    if (i === apuntada) return
    apuntada = i
    dibujar()
  }

  lienzo.addEventListener('pointerdown', (evento) => {
    if (trazo || (evento.pointerType === 'mouse' && evento.button !== 0 && evento.button !== 2)) return
    const i = celdaEn(evento)
    conTeclado = false
    apuntar(i)
    if (i < 0) return
    lienzo.setPointerCapture(evento.pointerId)
    trazo = { antes: [...celdas], borra: herramienta === 'borrador' || evento.button === 2, ultima: i }
    usar(i, trazo.borra)
  })
  lienzo.addEventListener('pointermove', (evento) => {
    const i = celdaEn(evento)
    if (evento.pointerType === 'mouse' || trazo) apuntar(i)
    if (trazo) seguir(i)
  })
  const terminar = (evento: PointerEvent) => {
    if (!trazo) return
    const { antes } = trazo
    trazo = null
    // El dedo estaba bajando por la página, no pintando.
    if (evento.type === 'pointercancel') celdas = antes
    else guardar(antes)
    if (evento.pointerType !== 'mouse') apuntar(-1)
    dibujar()
  }
  lienzo.addEventListener('pointerup', terminar)
  lienzo.addEventListener('pointercancel', terminar)
  lienzo.addEventListener('pointerleave', () => {
    if (!trazo && !conTeclado) apuntar(-1)
  })
  lienzo.addEventListener('contextmenu', (evento) => evento.preventDefault())

  /* Teclado */

  lienzo.addEventListener('keydown', (evento) => {
    const paso = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[evento.key]
    if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === 'z') {
      evento.preventDefault()
      deshacer.click()
      return
    }
    if (evento.ctrlKey || evento.metaKey || evento.altKey) return
    const borra = evento.key === 'Delete' || evento.key === 'Backspace'
    const pinta = evento.key === ' ' || evento.key === 'Enter'
    if (!paso && !borra && !pinta) return
    evento.preventDefault()
    conTeclado = true
    if (paso) {
      const f = apuntada < 0 ? 11 : Math.min(FILAS - 1, Math.max(0, Math.floor(apuntada / COLUMNAS) + paso[0]!))
      const c = apuntada < 0 ? 11 : Math.min(COLUMNAS - 1, Math.max(0, (apuntada % COLUMNAS) + paso[1]!))
      apuntar(f * COLUMNAS + c)
    } else if (apuntada >= 0) {
      const antes = [...celdas]
      usar(apuntada, borra || herramienta === 'borrador')
      guardar(antes)
      if (completa) return
    }
    const v = celdas[apuntada]
    aviso.textContent = apuntada < 0 ? '' : `Fila ${Math.floor(apuntada / COLUMNAS) + 1}, columna ${(apuntada % COLUMNAS) + 1}: ${v ? COLORES[v - 1]![0] : 'vacía'}`
  })
  lienzo.addEventListener('blur', () => {
    conTeclado = false
    apuntar(-1)
  })

  /* Botones */

  for (const boton of herramientas) {
    boton.addEventListener('click', () => {
      herramienta = boton.dataset['herramienta']!
      actualizar()
    })
  }
  deshacer.addEventListener('click', () => {
    const antes = historia.pop()
    if (!antes) return
    celdas = antes
    actualizar()
  })
  reiniciar.addEventListener('click', () => {
    const antes = celdas
    celdas = [...INICIAL]
    guardar(antes)
  })

  hoja.querySelector('img')!.remove()
  pedir<HTMLElement>('.prueba').hidden = false
  new ResizeObserver(medir).observe(lienzo.parentElement!)
  medir()
  actualizar()
  void document.fonts?.ready.then(medir)
}
