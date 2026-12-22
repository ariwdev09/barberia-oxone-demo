# Oxone Barbería, Salón & Spa: página web y panel del dueño (demo)

Sitio estático (HTML, CSS y JS), sin nada que instalar.

- `index.html`: página pública (Inicio, Servicios, Estilos, Reservar, Mi tarjeta, El local).
- `panel.html`: panel del dueño (Agenda, Clientes, Reporte, Ajustes). En la demo no pide clave.
- `js/datos.js`: único archivo que lee y guarda datos. Hoy usa `localStorage`.
- `js/logica.js`: cálculos (horas libres por área y día, tarjeta, clientes que no vuelven, reporte).
- `js/contenido.js`: textos y fotos de la página. Precios, servicios y horario se cambian en el panel.
- `js/techo.js`: el techo de luces y la cortina entre secciones.
- `js/sitio.js`, `js/panel.js`: pantallas. `js/iconos.js`: íconos propios.

Los datos viven solo en el navegador donde se usan: una reserva hecha en un celular no aparece en otro.
Los datos de muestra se renuevan cada día alrededor de la fecha actual; lo que se registre a mano y los ajustes se conservan.
Cliente de muestra: celular `000000001` (Renzo A., 7 de 8 luces).

Al cambiar CSS o JS, sube el número de `?v=N` en `index.html` y `panel.html`.

## Diseño
- Idea: "se prende la luz". El local de Oxone tiene un techo de tubos de luz en hexágonos. Ese techo abre la página, cambia de color según el área y pasa de una sección a otra. La tarjeta de visitas es un panal que se va prendiendo.
- Letra: Rokkitt (de patín, como el logo) y Hanken Grotesk.
- Colores: rojo y azul petróleo de su logo. Violeta para barbería, rojo rosado para salón, ámbar para spa.
- Con "reducir movimiento" activado en el equipo quedan los videos, los brillos y los fundidos; se quitan los desplazamientos. Para ver la versión completa en un equipo así: `index.html?movimiento=1`.

## Datos
- De fuentes públicas: nombre, lema, logo, foto del techo, dirección, un celular, horario, redes, uñas y pestañas los jueves, y buena parte de los servicios.
- Referencial: precios, duraciones, puestos, paquetes, adicionales, regalo de la tarjeta, clientes y agenda.

Fotos: Unsplash, salvo el logo y el techo. Videos: Mixkit.
