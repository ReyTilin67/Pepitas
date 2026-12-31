/** Medida de la Miyuki Delica 11/0, en milímetros. */
export const ANCHO = 1.6
export const ALTO = 1.3

export const quieto = matchMedia('(prefers-reduced-motion: reduce)')

export function dibujarCuenta(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  const forma = (fx: number, fy: number, fw: number, fh: number, r: number) => {
    g.beginPath()
    g.roundRect(fx, fy, fw, fh, r)
    g.fill()
  }
  g.fillStyle = color
  forma(x + w * 0.02, y + h * 0.03, w * 0.96, h * 0.94, h * 0.2)
  g.fillStyle = 'rgb(255 255 255 / 0.2)'
  forma(x + w * 0.14, y + h * 0.13, w * 0.72, h * 0.2, h * 0.1)
  g.fillStyle = 'rgb(0 0 0 / 0.1)'
  g.fillRect(x + w * 0.1, y + h * 0.8, w * 0.8, h * 0.12)
}

/** Ajusta el lienzo a su tamaño en pantalla y devuelve el dibujo listo en píxeles de la página. */
export function preparar(lienzo: HTMLCanvasElement, ancho: number, alto: number) {
  const escala = Math.min(devicePixelRatio || 1, 3)
  lienzo.width = Math.round(ancho * escala)
  lienzo.height = Math.round(alto * escala)
  const g = lienzo.getContext('2d')!
  g.setTransform(escala, 0, 0, escala, 0, 0)
  return g
}
