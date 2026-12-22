/* ÚNICO archivo que guarda y lee datos. Hoy usa localStorage (solo este navegador).
   Para producción se reescribe por dentro con Supabase y se mantienen los mismos nombres:
   todas las funciones ya devuelven promesas, así que las páginas no cambian.
   Ver recursos/produccion.md. */
(function (raiz) {
  'use strict';
  const L = raiz.Logica;
  const CLAVE = 'oxone-demo-v1';
  const escuchas = [];

  const TODO_EL_DIA = { abre: 600, cierra: 1260 };
  const NEGOCIO = {
    nombre: 'Oxone', lugar: 'Pilar Nores de García 1378, Marcavalle, La Oroya', whatsapp: '930270263',
    // 0 = domingo
    horario: Array.from({ length: 7 }, () => ({ ...TODO_EL_DIA })),
    // Cada puesto atiende una o más áreas
    sillas: [
      { id: 's1', nombre: 'Sillón 1', areas: ['barberia'], activa: true }, { id: 's2', nombre: 'Sillón 2', areas: ['barberia'], activa: true },
      { id: 's3', nombre: 'Tocador 1', areas: ['salon'], activa: true }, { id: 's4', nombre: 'Tocador 2', areas: ['salon'], activa: true },
      { id: 's5', nombre: 'Cabina', areas: ['spa'], activa: true }
    ],
    meta: 8, regalo: 20, semanasSinVenir: 4,
    msjVolver: 'Hola {nombre}, te escribimos de {negocio}. Ya van {semanas} semanas desde tu última visita. ¿Te guardamos una hora esta semana?',
    msjRecordar: 'Hola {nombre}, te recordamos tu cita en {negocio}: {cuando} a las {hora}, {servicio}. Si no puedes venir, avísanos y le damos la hora a otra persona.'
  };
  const S = (id, area, nombre, precio, dur, detalle, mas) => ({ id, tipo: 'servicio', area, nombre, detalle, precio, dur, dias: null, activo: true, ...mas });
  const E = (id, areas, nombre, precio, detalle) => ({ id, tipo: 'extra', areas, nombre, detalle, precio, dur: 0, activo: true });
  const SERVICIOS = [
    S('corte', 'barberia', 'Corte', 20, 30, 'Máquina y tijera, con contornos y nuca limpios.'),
    S('degradado', 'barberia', 'Degradado', 25, 60, 'De la piel al volumen sin que se note el salto entre guías.'),
    S('corte-barba', 'barberia', 'Corte y barba', 35, 60, 'Corte completo y barba perfilada, unidos en la patilla.'),
    S('barba', 'barberia', 'Barba y perfilado', 15, 30, 'Recorte, línea de mejilla y cuello con navaja.'),
    S('nino', 'barberia', 'Corte de niño', 15, 30, 'Hasta 12 años, con calma y sin apuro.'),
    S('dama', 'salon', 'Corte de dama', 30, 60, 'Lavado, corte y secado con forma.'),
    S('tinte', 'salon', 'Tinte completo', 90, 120, 'Color parejo de raíz a puntas o cobertura de canas.'),
    S('rayitos', 'salon', 'Rayitos y balayage', 160, 180, 'Mechas difuminadas que dan luz y movimiento.'),
    S('peinado', 'salon', 'Peinado', 45, 60, 'Ondas, recogidos o semirrecogidos para tu evento.'),
    S('evento', 'salon', 'Peinado y maquillaje', 90, 120, 'Para quinceañeras, novias, promociones y madrinas.'),
    S('cejas-planchado', 'salon', 'Planchado de cejas', 35, 60, 'Cejas peinadas hacia arriba, fijas por semanas.'),
    S('unas', 'salon', 'Manicure y diseño', 40, 90, 'Limado, cutícula, esmalte y diseño a tu gusto.', { dias: [4] }),
    S('pestanas', 'salon', 'Pestañas', 60, 90, 'Rizado permanente o volumen, según tu ojo.', { dias: [4] }),
    S('antiestres', 'spa', 'Masaje antiestrés', 60, 60, 'Espalda, cuello y hombros, con aromaterapia.'),
    S('esferas', 'spa', 'Masaje con esferas chinas', 65, 60, 'Presión rodante para soltar la espalda cargada.'),
    S('madero', 'spa', 'Maderoterapia', 70, 60, 'Rodillos y copas de madera sobre piernas, abdomen o espalda.'),
    S('reflexologia', 'spa', 'Reflexología', 45, 60, 'Presión en puntos de la planta del pie.'),
    S('facial', 'spa', 'Facial con aparatología', 70, 60, 'Limpieza profunda con espátula ultrasónica y mascarilla.'),
    S('yeso', 'spa', 'Yesoterapia facial', 80, 90, 'Mascarilla de yeso que calienta y luego refresca la piel.'),
    S('depilacion', 'spa', 'Depilación corporal', 30, 30, 'Cera por zona. El precio es por zona pequeña.'),
    S('p-padre', 'barberia', 'Papá e hijo', 32, 60, 'Dos cortes seguidos en el mismo sillón.', { paquete: true }),
    S('p-pausa', 'spa', 'Pausa larga', 115, 120, 'Masaje antiestrés y facial, uno detrás del otro.', { paquete: true }),
    S('p-promo', 'salon', 'Lista para la promoción', 105, 150, 'Peinado, maquillaje y planchado de cejas.', { paquete: true }),
    S('p-novia', 'salon', 'Día de novia', 190, 180, 'Prueba previa, peinado y maquillaje el día de la boda.', { paquete: true }),
    E('cejas', ['barberia'], 'Cejas a navaja', 5, 'Perfilado limpio, sin afinar de más.'),
    E('mascarilla', ['barberia'], 'Mascarilla negra', 10, 'Limpieza de nariz y frente.'),
    E('lavado', ['barberia', 'salon'], 'Lavado', 5, 'Antes o después del servicio.'),
    E('hidratacion', ['salon'], 'Hidratación', 30, 'Tratamiento para cabello seco o teñido.'),
    E('aroma', ['spa'], 'Aromaterapia', 0, 'Va de regalo con tu masaje, si la quieres.'),
    E('piedras', ['spa'], 'Piedras calientes', 20, 'Para la espalda, durante el masaje.'),
    E('cera', ['barberia', 'salon'], 'Cera para peinar', 25, 'Te la llevas al salir.')
  ];

  /* ---------- Datos de muestra: siempre alrededor del día de hoy ---------- */
  function azar(n) { return function () { n |= 0; n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const NOMBRES = ['Renzo', 'Luis', 'Kevin', 'Jhon', 'Marco', 'Diego', 'Percy', 'Edson', 'Brayan', 'Óscar', 'Iván', 'Rubén', 'César', 'Joel', 'Franco', 'Hugo', 'Alex', 'Wilmer', 'Raúl', 'Piero', 'Jorge', 'Anthony', 'Saúl', 'Miguel', 'Dennis'];
  const NOMBRAS = ['Yadira', 'Milagros', 'Karina', 'Flor', 'Jhoselyn', 'Rosa', 'Maribel', 'Luz', 'Katherine', 'Nataly', 'Sonia', 'Diana', 'Elena', 'Ruth', 'Paola', 'Gladys', 'Carmen', 'Lizbeth', 'Vanessa', 'Edith', 'Yesenia', 'Brenda', 'Judith', 'Noemí', 'Estefany'];
  const INICIALES = 'ACDEFGHLMOPQRSTV';
  const NOTAS = { salon: ['tono 7.4 cobrizo, oxidante de 20', 'tono 6.0 en raíz', 'ondas sueltas, raya al medio', 'capas largas', 'recogido bajo'], spa: ['presión suave', 'presión media, más en hombros', 'piel sensible, sin ácido', 'evitar rodilla derecha'] };

  function muestra(db) {
    const r = azar(164), hoy = L.hoy(), min = L.ahoraMin(), neg = db.negocio;
    const serv = id => SERVICIOS.find(s => s.id === id);
    const clientes = [], citas = db.citas.slice(); // las reales ya ocupan su hora
    let n = 0;
    const elegir = l => l[Math.floor(r() * l.length)];

    function poner(cl, fecha, op = {}) {
      const s = serv(op.servicio || cl.servicio);
      for (let v = 0; v < 7 && !L.seDa(s, fecha); v++) fecha = L.sumarDias(fecha, -1);
      const h = neg.horario[L.diaSemana(fecha)];
      if (!h) return null;
      const suyas = neg.sillas.filter(x => L.atiende(x, s.area)).map(x => x.id), sillas = [...suyas.filter(x => x === cl.silla), ...suyas.filter(x => x !== cl.silla)];
      const pref = op.inicio || Math.round((h.abre + (h.cierra - h.abre) * (.25 + r() * .7)) / 30) * 30;
      let lugar = null;
      for (const salto of [0, 30, -30, 60, -60, 90, -90, 120, -120]) {
        const inicio = pref + salto;
        if (inicio < h.abre || inicio + s.dur > h.cierra) continue;
        const silla = sillas.find(x => !citas.some(c => c.fecha === fecha && c.silla === x && L.ocupa(c) && L.chocan(c, { inicio, dur: s.dur })));
        if (silla) { lugar = { inicio, silla }; break; }
      }
      if (!lugar) return null;
      const pasada = fecha < hoy || (fecha === hoy && lugar.inicio + s.dur <= min);
      const web = op.origen ? op.origen === 'web' : (!pasada || r() < .55);
      const extras = web && r() < .32 ? [serv(elegir({ barberia: ['cejas', 'lavado', 'cejas', 'mascarilla', 'cera'], salon: ['hidratacion', 'lavado', 'cera'], spa: ['aroma', 'piedras'] }[s.area]))].map(({ id, nombre, precio }) => ({ id, nombre, precio })) : [];
      const total = s.precio + extras.reduce((a, e) => a + e.precio, 0);
      const x = r();
      const estado = !pasada ? 'pendiente' : op.estado || (x < .87 ? 'atendida' : x < .95 ? 'ausente' : 'cancelada');
      const reservada = web ? L.sumarDias(fecha, fecha > hoy ? -L.diasEntre(hoy, fecha) - 1 : -(r() < .5 ? 1 : 2)) : fecha;
      const horaRes = web ? (r() < .42 ? 1290 + Math.floor(r() * 100) : 620 + Math.floor(r() * 500)) : lugar.inicio;
      const creada = `${op.creada || reservada}T${L.aHHMM(horaRes)}:00`;
      const c = {
        id: `m${++n}`, codigo: `M${String(n).padStart(4, '0')}`, fecha, inicio: lugar.inicio, dur: s.dur, silla: lugar.silla,
        servicio: { id: s.id, nombre: s.nombre, precio: s.precio, area: s.area }, extras, total, cobrado: estado === 'atendida' ? total : 0,
        cliente: { tel: cl.tel, nombre: cl.nombre }, origen: web ? 'web' : 'local', estado, guia: s.area === cl.area ? cl.guia : null, premio: false,
        pago: estado === 'atendida' ? (r() < .55 ? 'Yape' : 'Efectivo') : '', creada,
        localCerrado: web && !L.estaAbierto(neg, new Date(creada)), recordada: false, vista: true, muestra: true
      };
      citas.push(c);
      return c;
    }

    for (let i = 0; i < 118; i++) {
      const x = r(), area = i < 1 || x < .5 ? 'barberia' : x < .8 ? 'salon' : 'spa', mujer = area === 'salon' || (area === 'spa' && r() < .6);
      const servicio = area === 'barberia' ? (r() < .15 ? 'nino' : elegir(['corte', 'corte', 'degradado', 'degradado', 'corte-barba', 'barba'])) : area === 'salon' ? elegir(['dama', 'dama', 'tinte', 'rayitos', 'peinado', 'cejas-planchado', 'unas', 'unas', 'pestanas']) : elegir(['antiestres', 'antiestres', 'facial', 'facial', 'reflexologia', 'madero', 'esferas', 'depilacion']);
      clientes.push({
        tel: `000000${String(i + 1).padStart(3, '0')}`, nombre: `${(mujer ? NOMBRAS : NOMBRES)[i % 25]} ${INICIALES[(i % 25 * 7 + Math.floor(i / 25) * 3) % 16]}.`, mensajes: [], muestra: true,
        silla: elegir(neg.sillas.filter(s => L.atiende(s, area)).map(s => s.id).concat('')), servicio, area,
        guia: area === 'barberia' ? { lados: elegir(['0', '1', '1', '2', '3']), arriba: elegir(['tijera', 'tijera', '4']), nota: elegir(['', '', 'nuca en V', 'nuca redonda', 'raya a la izquierda']) } : { lados: '', arriba: '', nota: elegir(NOTAS[area]) }
      });
    }
    // Renzo: 7 de 8 sellos; su próxima visita completa la tarjeta.
    const fiel = clientes[0]; fiel.servicio = 'degradado'; fiel.silla = 's1'; fiel.guia = { lados: '1', arriba: 'tijera', nota: 'nuca en V' };
    for (let k = 7; k >= 1; k--) {
      let f = L.sumarDias(hoy, -14 * k); let t = 0;
      while (!poner(fiel, f, { estado: 'atendida' }) && t++ < 7) f = L.sumarDias(f, -1);
    }
    // Clientes que volvieron después de un mensaje
    [[6, 41], [11, 38], [17, 45], [36, 40], [44, 52], [50, 39]].forEach(([atras, pausa], k) => {
      const cl = clientes[k + 1], aviso = L.sumarDias(hoy, -atras);
      poner(cl, L.sumarDias(aviso, -pausa - 20), { estado: 'atendida' }); poner(cl, L.sumarDias(aviso, -pausa), { estado: 'atendida' });
      cl.mensajes.push(aviso);
      poner(cl, L.sumarDias(aviso, 2), { estado: 'atendida', origen: 'web', creada: L.sumarDias(aviso, 1) });
    });
    // El resto viene cada cierto tiempo; algunos dejaron de venir
    for (let i = 7; i < clientes.length; i++) {
      const cl = clientes[i], ciclo = 13 + Math.floor(r() * 15);
      const corte = i % 9 === 0 ? -(30 + Math.floor(r() * 40)) : 7;
      for (let d = i % 8 === 3 ? -28 + Math.floor(r() * 26) : -115 + Math.floor(r() * 45); d <= corte; d += ciclo + Math.floor(r() * 5) - 2) poner(cl, L.sumarDias(hoy, d));
    }
    // Hoy siempre con movimiento
[[630, 'corte'], [690, 'antiestres'], [750, 'degradado'], [840, 'dama'], [900, 'corte-barba'], [960, 'facial'], [1020, 'peinado'], [1080, 'corte'], [1140, 'degradado']].forEach(([m, sv], k) => {
      const area = serv(sv).area, cl = clientes.filter((c, j) => j > 20 && c.area === area)[k * 2]; if (cl) poner(cl, hoy, { inicio: m, servicio: sv });
    });

    // Los días que vienen también tienen reservas
    [[660, 'dama'], [630, 'antiestres'], [720, 'tinte'], [810, 'madero'], [900, 'peinado'], [990, 'facial'], [1050, 'cejas-planchado'], [1110, 'antiestres'], [690, 'corte'], [1080, 'corte-barba']].forEach(([m, sv], k) => {
      const s = serv(sv); [1, 2, 3].forEach(d => {
        const cl = r() < .72 && clientes.find((c, j) => j > 20 && c.area === s.area && !citas.some(x => x.cliente.tel === c.tel && x.fecha >= hoy));
        if (cl) poner(cl, L.sumarDias(hoy, d), { inicio: m + d * 30 - 30, servicio: sv });
      });
    });

    clientes.forEach(c => { delete c.silla; delete c.servicio; delete c.guia; delete c.area; });
    return { clientes, citas: citas.filter(c => c.muestra) };
  }

  /* ---------- Almacén ---------- */
  function leer() {
    let db = null;
    try { db = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { db = null; }
    if (!db || !db.negocio) db = { dia: '', negocio: JSON.parse(JSON.stringify(NEGOCIO)), servicios: JSON.parse(JSON.stringify(SERVICIOS)), clientes: [], citas: [] };
    if (db.dia !== L.hoy()) {
      db.citas = db.citas.filter(c => !c.muestra);
      const propios = db.clientes.filter(c => !c.muestra), m = muestra(db);
      db.clientes = [...propios, ...m.clientes]; db.citas = [...db.citas, ...m.citas]; db.dia = L.hoy();
      localStorage.setItem(CLAVE, JSON.stringify(db));
    }
    return db;
  }
  function guardar(db) { localStorage.setItem(CLAVE, JSON.stringify(db)); escuchas.forEach(f => f()); }
  const cambiar = f => { const db = leer(), res = f(db); guardar(db); return JSON.parse(JSON.stringify(res === undefined ? null : res)); };
  const fallo = codigo => { const e = new Error(codigo); e.codigo = codigo; return e; };
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const codigo = () => 'X' + Array.from({ length: 4 }, () => '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 32)] || '7').join('');

  function libre(db, fecha, silla, inicio, dur, menos) {
    return !db.citas.some(c => c.id !== menos && c.fecha === fecha && c.silla === silla && L.ocupa(c) && L.chocan(c, { inicio, dur }));
  }
  function alta(db, tel, nombre) {
    const c = db.clientes.find(x => x.tel === tel);
    if (!c) db.clientes.push({ tel, nombre, mensajes: [], muestra: false });
    else if (!c.muestra && nombre) c.nombre = nombre;
  }
  function armar(db, r, origen) {
    const s = db.servicios.find(x => x.id === r.servicio && x.tipo === 'servicio');
    if (!s) throw fallo('SERVICIO');
    const puesto = db.negocio.sillas.find(x => x.id === r.silla);
    if (!L.seDa(s, r.fecha) || !puesto || !L.atiende(puesto, s.area)) throw fallo('DIA');
    const extras = db.servicios.filter(x => x.tipo === 'extra' && (r.extras || []).includes(x.id) && (!x.areas || x.areas.includes(s.area))).map(({ id, nombre, precio }) => ({ id, nombre, precio }));
    return {
      id: id(), codigo: codigo(), fecha: r.fecha, inicio: r.inicio, dur: s.dur, silla: r.silla,
      servicio: { id: s.id, nombre: s.nombre, precio: s.precio, area: s.area }, extras, total: s.precio + extras.reduce((a, e) => a + e.precio, 0), cobrado: 0,
      cliente: { tel: r.tel, nombre: r.nombre }, origen, estado: 'pendiente', guia: r.guia || null, premio: false, pago: '',
      creada: `${L.hoy()}T${L.aHHMM(L.ahoraMin())}:00`, localCerrado: !L.estaAbierto(db.negocio), recordada: false, vista: origen !== 'web', muestra: false
    };
  }

  const Datos = {
    /* ----- Página pública ----- */
    async negocio() { return leer().negocio; },
    async servicios() { return leer().servicios; },
    /* Solo horas ocupadas, nunca nombres ni teléfonos */
    async ocupadas(fecha) { return leer().citas.filter(c => c.fecha === fecha && L.ocupa(c)).map(({ silla, inicio, dur }) => ({ silla, inicio, dur })); },
    async reservar(r) {
      return cambiar(db => {
        if (!L.telValido(r.tel) || !r.nombre.trim()) throw fallo('DATOS');
        if (db.citas.filter(c => c.cliente && c.cliente.tel === r.tel && c.estado === 'pendiente' && c.fecha >= L.hoy()).length >= 2) throw fallo('LIMITE');
        const c = armar(db, r, 'web');
        if (!libre(db, c.fecha, c.silla, c.inicio, c.dur)) throw fallo('OCUPADA');
        alta(db, r.tel, r.nombre); db.citas.push(c); return c;
      });
    },
    async tarjeta(tel) {
      const db = leer(), cl = db.clientes.find(c => c.tel === tel);
      if (!cl) return null;
      return L.fichas([cl], db.citas, db.negocio)[0];
    },
    async cancelar(idCita, tel) {
      return cambiar(db => { const c = db.citas.find(x => x.id === idCita && x.cliente && x.cliente.tel === tel && x.estado === 'pendiente'); if (!c) throw fallo('NO'); c.estado = 'cancelada'; return c; });
    },

    /* ----- Panel del dueño (en producción, solo con sesión iniciada) ----- */
    async todo() { return leer(); },
    async agregarCita(r) {
      return cambiar(db => {
        const c = armar(db, r, 'local');
        if (!libre(db, c.fecha, c.silla, c.inicio, c.dur)) throw fallo('OCUPADA');
        if (r.tel) alta(db, r.tel, r.nombre); db.citas.push(c); return c;
      });
    },
    async bloquear({ fecha, silla, inicio, dur, motivo }) {
      return cambiar(db => {
        if (!libre(db, fecha, silla, inicio, dur)) throw fallo('OCUPADA');
        db.citas.push({ id: id(), fecha, silla, inicio, dur, estado: 'bloqueo', motivo, extras: [], cobrado: 0, total: 0, creada: `${L.hoy()}T00:00:00`, muestra: false });
      });
    },
    async cambiarCita(idCita, cambios) {
      return cambiar(db => {
        const c = db.citas.find(x => x.id === idCita); if (!c) throw fallo('NO');
        const antes = L.ocupa(c); Object.assign(c, cambios);
        if (!antes && L.ocupa(c) && !libre(db, c.fecha, c.silla, c.inicio, c.dur, c.id)) throw fallo('OCUPADA');
        return c;
      });
    },
    async quitarBloqueo(idCita) { return cambiar(db => { db.citas = db.citas.filter(c => !(c.id === idCita && c.estado === 'bloqueo')); }); },
    async anotarMensaje(tel) { return cambiar(db => { const c = db.clientes.find(x => x.tel === tel); if (c && !c.mensajes.includes(L.hoy())) c.mensajes.push(L.hoy()); }); },
    async guardarNegocio(cambios) { return cambiar(db => { Object.assign(db.negocio, cambios); }); },
    async guardarServicios(lista) { return cambiar(db => { db.servicios = lista; }); },
    async reiniciar() { localStorage.removeItem(CLAVE); leer(); escuchas.forEach(f => f()); },
    /* Avisa cuando algo cambia, también desde otra pestaña */
    alCambiar(f) { escuchas.push(f); raiz.addEventListener('storage', e => { if (e.key === CLAVE) f(); }); }
  };
  raiz.Datos = Datos;
})(typeof window !== 'undefined' ? window : globalThis);
