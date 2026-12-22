/* Cálculos puros: fechas, horas libres, sellos, clientes que no vuelven y reporte.
   No lee ni guarda nada; por eso sirve igual con localStorage o con Supabase. */
(function (raiz) {
  'use strict';
  const PASO = 30;          // cada cuánto empieza un turno (minutos)
  const ANTICIPO = 20;      // minutos mínimos entre reservar y sentarse
  const DIAS_RESERVA = 14;  // hasta cuántos días adelante se puede reservar
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];

  const dos = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
  const aFecha = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
  const hoy = () => iso(new Date());
  const ahoraMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const sumarDias = (s, n) => { const d = aFecha(s); d.setDate(d.getDate() + n); return iso(d); };
  const diasEntre = (a, b) => Math.round((aFecha(b) - aFecha(a)) / 864e5);
  const diaSemana = s => aFecha(s).getDay();
  const nombreDia = s => DIAS[diaSemana(s)];
  const nombreMes = ym => { const [a, m] = ym.split('-').map(Number); return `${MESES[m - 1]} de ${a}`; };
  const fechaLarga = s => `${nombreDia(s)} ${aFecha(s).getDate()} de ${MESES[aFecha(s).getMonth()]}`;
  const fechaCorta = s => `${aFecha(s).getDate()} ${MESES[aFecha(s).getMonth()].slice(0, 3)}`;
  const cuando = (s, base = hoy()) => { const n = diasEntre(base, s); return n === 0 ? 'hoy' : n === 1 ? 'mañana' : n === -1 ? 'ayer' : fechaLarga(s); };
  const hora = m => { const h = Math.floor(m / 60); return `${h % 12 || 12}:${dos(m % 60)} ${h < 12 ? 'a. m.' : 'p. m.'}`; };
  const aMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const aHHMM = m => `${dos(Math.floor(m / 60))}:${dos(m % 60)}`;
  const soles = n => 'S/\u00a0' + n.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });

  const durTexto = d => d < 60 ? `${d} min` : `${Math.floor(d / 60)} h${d % 60 ? ` ${d % 60}` : ''}`;
  const AREAS = [['barberia', 'Barbería'], ['salon', 'Salón'], ['spa', 'Spa']];
  const nombreArea = a => (AREAS.find(x => x[0] === a) || ['', ''])[1];
  /* Hay servicios que solo se dan ciertos días (dias: [4] = jueves). Sin dias = todos. */
  const seDa = (s, fecha) => !s || !s.dias || !s.dias.length || s.dias.includes(diaSemana(fecha));
  const diasTexto = s => !s.dias || !s.dias.length ? '' : s.dias.length === 1 ? `Solo ${DIAS[s.dias[0]]}${/s$/.test(DIAS[s.dias[0]]) ? '' : 's'}` : s.dias.map(d => DIAS[d].slice(0, 3)).join(', ');
  const atiende = (puesto, area) => !area || !puesto.areas || puesto.areas.includes(area);

  const chocan = (a, b) => a.inicio < b.inicio + b.dur && b.inicio < a.inicio + a.dur;
  const ocupa = c => c.estado === 'pendiente' || c.estado === 'atendida' || c.estado === 'bloqueo';

  /* Horas de un día. ocupadas: [{silla, inicio, dur}]. silla vacía = la que esté libre.
     servicio (opcional) limita a los puestos de su área y a los días en que se da. */
  function horas({ negocio, ocupadas, fecha, silla, dur, servicio, base = hoy(), minuto = ahoraMin() }) {
    const h = negocio.horario[diaSemana(fecha)];
    if (!h || fecha < base || !seDa(servicio, fecha)) return [];
    const sillas = negocio.sillas.filter(s => s.activa && (!silla || s.id === silla) && atiende(s, servicio && servicio.area));
    const carga = id => ocupadas.filter(o => o.silla === id).length;
    const lista = [];
    for (let i = h.abre; i + dur <= h.cierra; i += PASO) {
      if (fecha === base && i < minuto + ANTICIPO) continue;
      const libres = sillas.filter(s => !ocupadas.some(o => o.silla === s.id && chocan(o, { inicio: i, dur })));
      libres.sort((a, b) => carga(a.id) - carga(b.id));
      lista.push({ inicio: i, libre: libres.length > 0, silla: libres[0] ? libres[0].id : null });
    }
    return lista;
  }

  const estaAbierto = (negocio, d = new Date()) => {
    const h = negocio.horario[d.getDay()], m = d.getHours() * 60 + d.getMinutes();
    return !!h && m >= h.abre && m < h.cierra;
  };

  /* Sellos: uno por visita atendida; la visita con regalo descuenta la meta y no suma sello. */
  function sellos(citas, meta) {
    const at = citas.filter(c => c.estado === 'atendida');
    const premios = at.filter(c => c.premio).length;
    const total = Math.max(0, at.length - premios - premios * meta);
    return { total, enTarjeta: Math.min(total, meta), meta, gratis: total >= meta };
  }

  function porCliente(citas) {
    const m = new Map();
    for (const c of citas) { if (!c.cliente) continue; if (!m.has(c.cliente.tel)) m.set(c.cliente.tel, []); m.get(c.cliente.tel).push(c); }
    return m;
  }

  function fichas(clientes, citas, negocio, base = hoy()) {
    const m = porCliente(citas);
    return clientes.map(cl => {
      const suyas = (m.get(cl.tel) || []).slice().sort((a, b) => (a.fecha + aHHMM(a.inicio)).localeCompare(b.fecha + aHHMM(b.inicio)));
      const at = suyas.filter(c => c.estado === 'atendida');
      const ultima = at[at.length - 1] || null;
      const proxima = suyas.find(c => c.estado === 'pendiente' && c.fecha >= base) || null;
      const dias = ultima ? diasEntre(ultima.fecha, base) : null;
      return {
        ...cl, citas: suyas, visitas: at.length, ultima, proxima, dias,
        ausencias: suyas.filter(c => c.estado === 'ausente').length,
        gastado: at.reduce((s, c) => s + c.cobrado, 0),
        sellos: sellos(suyas, negocio.meta),
        inactivo: dias !== null && dias >= negocio.semanasSinVenir * 7 && !proxima
      };
    });
  }

  const suma = (l, f) => l.reduce((s, x) => s + f(x), 0);

  /* Reporte del mes (ym = "2026-12") */
  function reporte(ym, citas, clientes, negocio) {
    const mes = citas.filter(c => c.cliente && c.fecha.startsWith(ym));
    const at = mes.filter(c => c.estado === 'atendida');
    const web = at.filter(c => c.origen === 'web'), local = at.filter(c => c.origen !== 'web');
    const cobrado = l => suma(l, c => c.cobrado);
    const primera = new Map();
    for (const c of citas) if (c.cliente && c.estado === 'atendida') { const p = primera.get(c.cliente.tel); if (!p || c.fecha < p.fecha) primera.set(c.cliente.tel, c); }
    const nuevosWeb = [...primera.values()].filter(c => c.origen === 'web' && c.fecha.startsWith(ym));
    const cerrado = web.filter(c => c.localCerrado);
    // Recuperado: se le escribió y su primera visita posterior cayó dentro de los 30 días siguientes.
    const vuelta = [];
    const m = porCliente(citas);
    for (const cl of clientes) {
      const suyas = (m.get(cl.tel) || []).filter(c => c.estado === 'atendida').sort((a, b) => a.fecha.localeCompare(b.fecha));
      const usadas = new Set();
      for (const dia of cl.mensajes || []) {
        const v = suyas.find(c => c.fecha >= dia && diasEntre(dia, c.fecha) <= 30 && c.creada.slice(0, 10) >= dia);
        if (v && !usadas.has(v.id)) { usadas.add(v.id); if (v.fecha.startsWith(ym)) vuelta.push(v); }
      }
    }
    const ausentes = mes.filter(c => c.estado === 'ausente');
    const cerradas = at.length + ausentes.length;
    const [a, me] = ym.split('-').map(Number);
    const dias = Array.from({ length: new Date(a, me, 0).getDate() }, (_, i) => {
      const f = `${ym}-${dos(i + 1)}`;
      return { fecha: f, web: cobrado(web.filter(c => c.fecha === f)), local: cobrado(local.filter(c => c.fecha === f)) };
    });
    return {
      ym, atendidas: at.length, ingresos: cobrado(at),
      web: { citas: web.length, soles: cobrado(web) }, local: { citas: local.length, soles: cobrado(local) },
      cerrado: { citas: cerrado.length, soles: cobrado(cerrado) },
      extras: { citas: web.filter(c => c.extras.length).length, soles: suma(web, c => suma(c.extras, e => e.precio)) },
      nuevosWeb: nuevosWeb.length, recuperados: { clientes: vuelta.length, soles: cobrado(vuelta) },
      ausencias: ausentes.length, perdido: suma(ausentes, c => c.total),
      porcAusencia: cerradas ? Math.round(ausentes.length * 100 / cerradas) : 0,
      canceladas: mes.filter(c => c.estado === 'cancelada').length,
      ticket: at.length ? cobrado(at) / at.length : 0,
      areas: AREAS.map(([id, nombre]) => { const l = at.filter(c => (c.servicio.area || 'barberia') === id); return { id, nombre, citas: l.length, soles: cobrado(l) }; }),
      sillas: negocio.sillas.map(s => { const l = at.filter(c => c.silla === s.id); return { id: s.id, nombre: s.nombre, citas: l.length, soles: cobrado(l) }; }),
      dias
    };
  }

  const llenar = (plantilla, v) => plantilla.replace(/\{(\w+)\}/g, (t, k) => v[k] !== undefined ? v[k] : t);
  const telValido = t => /^(9\d{8}|000000\d{3})$/.test(t);
  const esMuestra = t => /^000000/.test(t);
  /* A un cliente de muestra nunca se le abre un chat directo: WhatsApp pregunta a quién enviarlo. */
  const enlaceWa = (tel, texto) => `https://wa.me/${tel && !esMuestra(tel) ? '51' + tel : ''}?text=${encodeURIComponent(texto)}`;
  const telBonito = t => t.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');

  const L = {
    PASO, ANTICIPO, DIAS_RESERVA, DIAS, iso, hoy, ahoraMin, sumarDias, diasEntre, diaSemana, nombreDia, nombreMes, fechaLarga, fechaCorta, cuando,
    AREAS, nombreArea, durTexto, seDa, diasTexto, atiende,
    hora, aMin, aHHMM, soles, chocan, ocupa, horas, estaAbierto, sellos, fichas, reporte, llenar, telValido, esMuestra, enlaceWa, telBonito
  };
  raiz.Logica = L;
  if (typeof module !== 'undefined') module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
