/* Qué botones se ven en cada equipo lo decide `data-equipo`, al comienzo de la página. */

// En Windows la descarga empieza y la página baja a los pasos para instalar.
for (const enlace of document.querySelectorAll('[data-instalador]'))
  enlace.addEventListener('click', () => document.querySelector('#descarga')!.scrollIntoView())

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
