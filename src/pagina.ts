import '@fontsource-variable/inter/opsz.css'
import './estilos.css'
import { animarColibri } from './colibri'
import { quieto } from './cuentas'
import './descarga'
import { montarPrueba } from './prueba'
import './videos'

montarPrueba(document.querySelector('#prueba')!)
if (!quieto.matches) {
  animarColibri(document.querySelector('#colibri')!)

  // Las ventanas suben y los bordes se llenan de cuentas la primera vez que se ven.
  const observador = new IntersectionObserver(
    (entradas) => {
      for (const { target, isIntersecting } of entradas) {
        if (!isIntersecting) continue
        target.classList.remove('espera')
        observador.unobserve(target)
      }
    },
    { rootMargin: '0px 0px -12% 0px' }
  )
  for (const parte of document.querySelectorAll('.franja, .franja .ventana')) {
    // Lo que ya está a la vista, o quedó arriba, no se esconde.
    if (parte.getBoundingClientRect().top < innerHeight) continue
    parte.classList.add('espera')
    observador.observe(parte)
  }
}
