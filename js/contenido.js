/* Textos y fotos de la página. Los servicios, precios y horarios NO van aquí: salen de datos.js y se editan en el panel. */
window.Contenido = {
  areas: {
    barberia: { nombre: 'Barbería', ico: 'navaja', foto: 'degradado', lado: 'contorno', video: '357', solo360: true, sub: 'Barbería, salón y spa bajo el mismo techo, en Marcavalle.', titulo: 'Barbería', texto: 'Degradados que suben sin salto, barbas con línea y cortes que se peinan solos al día siguiente.', panel: 'Corte, barba y perfilado', corto: 'corte' },
    salon: { nombre: 'Salón', ico: 'secador', foto: 'castano', lado: 'brushing', video: '49556', sub: 'Color, corte y peinado para el lunes de trabajo o para la fiesta del año.', titulo: 'Salón', texto: 'Tintes, rayitos, peinados y maquillaje. Los jueves se suman uñas y pestañas.', panel: 'Color, corte, peinado y uñas', corto: 'dama' },
    spa: { nombre: 'Spa', ico: 'piedras', foto: 'masaje', lado: 'mascarilla', video: '52145', solo360: true, sub: 'Una hora para soltar la espalda después del turno. Teléfono en silencio.', titulo: 'Spa', texto: 'Masajes, maderoterapia, reflexología y faciales con aparatología, en cabina.', panel: 'Masajes, faciales y reflexología', corto: 'antiestres' }
  },
  /* Qué incluye cada servicio */
  incluye: {
    corte: 'Consulta corta, corte, contornos y peinado final.', degradado: 'Degradado a la altura que elijas, corte arriba y línea de contorno.',
    'corte-barba': 'Corte, recorte de barba, línea con navaja y toalla tibia.', barba: 'Recorte parejo, línea de mejilla y cuello, y toalla tibia.', nino: 'Corte, contornos y tiempo extra si no se queda quieto.',
    dama: 'Lavado, corte, secado y forma con cepillo.', tinte: 'Prueba de tono, aplicación, lavado y secado. En cabello muy largo puede hacer falta más producto.', rayitos: 'Separado de mechas, aclarado, matiz, lavado y secado.',
    peinado: 'Secado de base, peinado y fijación para que aguante la noche.', evento: 'Preparación de piel, maquillaje, peinado y colocación de tocado.', 'cejas-planchado': 'Limpieza, fijado, tinte suave si lo pides y depilación de borde.',
    unas: 'Limado, cutícula, esmalte en gel y diseño en las uñas que elijas.', pestanas: 'Limpieza de párpado, colocación o rizado y cepillo para llevar.',
    antiestres: 'Aceite tibio, trabajo en espalda, cuello y hombros, y unos minutos para levantarte sin prisa.', esferas: 'Aceite, esferas de distinto tamaño y cierre con las manos.', madero: 'Aceite, rodillos y copas de madera en la zona que elijas.',
    reflexologia: 'Agua tibia para los pies, presión por puntos y crema.', facial: 'Limpieza, espátula ultrasónica, extracción suave, mascarilla e hidratación.', yeso: 'Limpieza, sérum, gasa, yeso y retiro de la máscara en una pieza.', depilacion: 'Limpieza, cera y gel calmante.',
    'p-padre': 'Dos cortes, uno detrás del otro. El otro espera al lado.', 'p-pausa': 'Una hora de masaje y una hora de facial en la misma cabina.', 'p-promo': 'Planchado de cejas, maquillaje y peinado. Trae el vestido en foto.', 'p-novia': 'La prueba se coordina aparte. El día de la boda ocupa tres horas.'
  },
  fotoPaquete: { 'p-padre': 'nino', 'p-pausa': 'piedras', 'p-promo': 'trenza', 'p-novia': 'tocado' },
  previos: [
    ['barberia', 'Antes de la barbería', ['Ven sin cera ni gel: la máquina corre mejor.', 'Trae una foto de cómo quedó tu mejor corte.', 'Si te vas a afeitar la barba, no la repases en casa ese día.']],
    ['salon', 'Antes del color', ['No laves el cabello el mismo día: la grasa natural protege.', 'Cuenta si usaste tinte, henna o alisado en el último año.', 'La prueba de alergia se hace detrás de la oreja, dos días antes.']],
    ['spa', 'Antes de la cabina', ['Come ligero una hora antes del masaje.', 'Llega sin maquillaje al facial.', 'Avisa si estás embarazada, si tomas medicación o si tienes una lesión.']]
  ],
  /* foto, área, título, detalle, servicio */
  galeria: [
    ['barba-azul', 'barberia', 'Degradado alto con barba llena', 'Piel a los lados, volumen arriba y barba que baja en cuadrado. Repasa cada 2 o 3 semanas.', 'corte-barba'],
    ['tono-cobrizo', 'color', 'Cobrizo intenso', 'Pide bastante luz en la base. Se mantiene con champú sin sulfatos.', 'tinte'],
    ['unas-rojas', 'manos', 'Rojo clásico', 'Ovalada corta, práctica para trabajar.', 'unas'],
    ['novia', 'peinado', 'Semirrecogido con ramas', 'Ondas sueltas y tocado fino. Va con escote en la espalda.', 'evento'],
    ['textura', 'barberia', 'Texturizado con lados bajos', 'Se peina con los dedos y un poco de cera mate.', 'degradado'],
    ['rubio', 'color', 'Rubio con raíz natural', 'Balayage que crece sin que se note la línea.', 'rayitos'],
    ['mascarilla', 'spa', 'Mascarilla hidratante', 'Cierra el facial y calma la piel reseca por la altura.', 'facial'],
    ['diseno', 'barberia', 'Diseño a navaja', 'Líneas sobre el degradado. Nítido por una semana.', 'degradado'],
    ['trenza', 'peinado', 'Trenza en corona', 'Aguanta toda la fiesta y deja la cara libre.', 'peinado'],
    ['unas-arte', 'manos', 'Almendra con letras', 'Diseño a mano en dos uñas, el resto liso.', 'unas'],
    ['bob', 'color', 'Bob en dos tonos', 'Castaño arriba y puntas claras. Cambia mucho con poco corte.', 'dama'],
    ['clasico', 'barberia', 'Clásico peinado atrás', 'Más largo y con cuerpo. Cada 4 semanas.', 'corte'],
    ['volumen', 'manos', 'Pestañas con volumen', 'Curva marcada. Se retoca a las 3 semanas.', 'pestanas'],
    ['masaje', 'spa', 'Hombros y cuello', 'Donde se junta la tensión de manejar o de la computadora.', 'antiestres'],
    ['tocado', 'peinado', 'Recogido con flores', 'Rulos sujetos y flores repartidas. Para novia o madrina.', 'evento'],
    ['frente', 'barberia', 'Corto con frente recta', 'Cómodo con casco o gorra. Cada 3 semanas.', 'corte'],
    ['castano', 'color', 'Castaño con luces miel', 'Suave, para quien se tiñe por primera vez.', 'rayitos'],
    ['pies', 'spa', 'Reflexología', 'Presión por puntos en la planta. Ideal si trabajas de pie.', 'reflexologia']
  ],
  filtros: [['', 'Todo'], ['barberia', 'Barbería'], ['color', 'Color'], ['peinado', 'Peinados'], ['manos', 'Uñas y pestañas'], ['spa', 'Spa']],
  tonos: [
    ['cobrizo', 'Cobrizo', '#b4561f', 'Cálido y con brillo. En cabello negro primero se aclara la base.'], ['vino', 'Vino', '#8a1430', 'Se ve oscuro bajo techo y rojo al sol. No siempre pide aclarar.'],
    ['chocolate', 'Chocolate', '#6b3d27', 'El cambio más fácil de llevar. Cubre canas y crece parejo.'], ['miel', 'Miel', '#c08c4a', 'Necesita aclarar bien. Queda mejor repartido en rayitos.'],
    ['ceniza', 'Ceniza', '#a4948f', 'Tono frío. Se cuida con champú matizador una vez por semana.'], ['azul', 'Azul noche', '#26437f', 'Se nota de cerca. Se va aclarando con cada lavado.']
  ],
  rostros: [
    ['ovalado', 'Ovalado', 'M60 8c26 0 40 24 40 58 0 38-18 76-40 76S20 104 20 66C20 32 34 8 60 8z', 'Casi todo te va. Elige por lo que haces cada mañana y no por la forma.', 'Degradado medio con textura arriba', 'Barba corta y pareja', 'Largo a la clavícula o bob recto', 'corte', 'dama'],
    ['redondo', 'Redondo', 'M60 14c32 0 48 27 48 60s-18 60-48 60-48-27-48-60 16-60 48-60z', 'Buscamos altura arriba y lados cortos para alargar.', 'Degradado alto con volumen', 'Barba más larga en el mentón', 'Capas por debajo del mentón y raya al costado', 'degradado', 'dama'],
    ['cuadrado', 'Cuadrado', 'M22 18h76c8 0 12 6 12 16v52c0 26-24 54-50 54S10 112 10 86V34c0-10 4-16 12-16z', 'La mandíbula ya marca. Se puede acompañar o suavizar.', 'Clásico al costado, lados medios', 'Barba de pocos días con línea baja', 'Ondas a la altura del hombro', 'corte', 'peinado'],
    ['alargado', 'Alargado', 'M60 4c22 0 34 20 34 52 0 44-12 92-34 92S26 100 26 56C26 24 38 4 60 4z', 'Conviene sumar ancho a los lados y no subir más arriba.', 'Lados con guía 2 o 3 y poco volumen', 'Barba llena en las mejillas', 'Flequillo abierto y largo medio con cuerpo', 'corte', 'dama'],
    ['corazon', 'Corazón', 'M14 26c10-16 32-18 46-8 14-10 36-8 46 8 8 14 2 48-10 72-10 22-24 42-36 42S34 120 24 98C12 74 6 40 14 26z', 'Frente ancha y mentón fino: se reparte el peso hacia abajo.', 'Tijera a los lados y caída al frente', 'Barba que ensanche el mentón', 'Capas desde el mentón y raya al medio', 'corte', 'dama']
  ],
  guias: [
    ['A piel', 'Sin guía. La máquina va directo y deja la piel limpia. Es el punto de partida de un degradado alto y lo primero que crece.', 'diseno'],
    ['3 mm', 'Muy corto, con sombra de pelo. Sirve para los lados cuando no quieres llegar a piel.', 'degradado'],
    ['6 mm', 'Corto y parejo. Aguanta más días sin perder la forma.', 'tijera'],
    ['10 mm', 'Ya se peina con la mano. Buena para unir los lados con un largo arriba.', 'textura'],
    ['13 mm', 'Deja cuerpo. Se usa arriba, o a los lados en un corte clásico.', 'clasico']
  ],
  cuidados: [
    ['Degradado', 'Repasa el contorno a los 10 días y el corte completo entre 2 y 3 semanas. Usa poca cera, del tamaño de una lenteja.'],
    ['Color', 'Espera 48 horas para lavar. Después, agua tibia y champú sin sulfatos. Una hidratación al mes evita que se vea opaco.'],
    ['Barba', 'Aceite al salir de la ducha y cepillo hacia abajo. El frío seco la pone áspera.'],
    ['Uñas y pestañas', 'Guantes para lavar. En las pestañas, nada de aceites ni desmaquillante graso.'],
    ['Piel', 'Protector solar todos los días, también nublado. Después de un facial, evita sol directo por dos días.'],
    ['Después del masaje', 'Toma agua, abrígate la espalda y deja el ejercicio fuerte para mañana.']
  ]
};
