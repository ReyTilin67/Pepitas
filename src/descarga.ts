/* El instalador solo sirve en Windows. En un celular o en un Mac se ofrece pasar el enlace. */

const instaladores = document.querySelectorAll<HTMLAnchorElement>('[data-instalador]')
const seccion = document.querySelector('#descarga')!

if (/Windows/.test(navigator.userAgent)) {
  // La descarga empieza y la página baja a los pasos para instalar.
  for (const enlace of instaladores) enlace.addEventListener('click', () => seccion.scrollIntoView())
} else {
  for (const parte of document.querySelectorAll<HTMLElement>('[data-si-windows]')) parte.hidden = true
  for (const parte of document.querySelectorAll<HTMLElement>('[data-si-otro]')) parte.hidden = false
  document.querySelector('.inicio [data-instalador]')!.setAttribute('href', '#descarga')
}

const compartir = document.querySelector<HTMLButtonElement>('#compartir')!
compartir.addEventListener('click', async () => {
  const url = document.querySelector<HTMLLinkElement>('link[rel=canonical]')!.href
  try {
    if (navigator.share) await navigator.share({ title: 'Pepitas', url })
    else {
      await navigator.clipboard.writeText(url)
      compartir.textContent = 'Enlace copiado'
    }
  } catch (error) {
    // Cerrar el menú de compartir no es un error.
    if ((error as Error).name !== 'AbortError') compartir.textContent = 'No se pudo compartir'
  }
})
