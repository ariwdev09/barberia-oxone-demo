/* Panel del dueño: agenda, clientes, reporte y ajustes */
(function () {
  'use strict';
  const L = window.Logica, D = window.Datos;
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hoja = $('#hoja'), dlg = $('#dialogo');
  const PAGOS = ['Efectivo', 'Yape', 'Plin', 'Tarjeta'];
  let db, tab = '', fecha = L.hoy(), mes = L.hoy().slice(0, 7), busca = '', verTodos = false, costo = '';

  const silla = id => (db.negocio.sillas.find(s => s.id === id) || { nombre: id }).nombre;
  const textoGuia = g => !g ? '' : [g.lados !== '' && g.lados !== undefined && `lados ${g.lados}`, g.arriba && `arriba ${g.arriba}`, g.nota].filter(Boolean).join(' · ');
  const servicioDe = c => c.servicio.nombre + (c.extras.length ? ' + ' + c.extras.map(e => e.nombre).join(', ') : '');
  const areaDe = c => c.servicio ? c.servicio.area : ((db.negocio.sillas.find(s => s.id === c.silla) || {}).areas || ['barberia'])[0];
  const ICO = { barberia: 'navaja', salon: 'secador', spa: 'piedras' };
  const corto = n => n.split(' ')[0];
  const opciones = (l, v) => l.map(([a, b]) => `<option value="${esc(a)}" ${String(a) === String(v) ? 'selected' : ''}>${esc(b)}</option>`).join('');
  let reloj; function avisar(t) { const e = $('#tostada'); e.textContent = t; e.classList.add('va'); clearTimeout(reloj); reloj = setTimeout(() => e.classList.remove('va'), 3200); }
  const intentar = async (f, bien) => { try { await f(); if (bien) avisar(bien); return true; } catch (x) { avisar(x.codigo === 'OCUPADA' ? 'Esa hora ya está ocupada en ese puesto.' : 'No se pudo guardar.'); if (!x.codigo) console.error(x); return false; } };

  /* ---------- Reservas nuevas de la web ---------- */
  function pintarNuevas() {
    const n = db.citas.filter(c => c.origen === 'web' && c.vista === false && c.estado === 'pendiente');
    $('#nuevas').innerHTML = n.map(c => `<div class="nueva"><p><strong>Reserva nueva por la web</strong><br>${esc(c.cliente.nombre)}, ${L.cuando(c.fecha)} a las ${L.hora(c.inicio)}, ${esc(servicioDe(c))}, ${L.soles(c.total)}</p><button class="boton boton--claro" data-ver="${c.id}">Ver en la agenda</button></div>`).join('');
    $$('[data-ver]').forEach(b => b.onclick = async () => { const c = db.citas.find(x => x.id === b.dataset.ver); fecha = c.fecha; await D.cambiarCita(c.id, { vista: true }); if (tab !== 'agenda') location.hash = 'agenda'; else await pintar(); irA(c.id); });
  }

  /* ---------- Agenda ---------- */
  const abierta = {}; // sillas con "Ya cerradas" desplegado
  function tarjetaCita(c) {
    if (c.estado === 'bloqueo') return `<li class="cita cita--bloqueo" id="c-${c.id}"><b>${L.hora(c.inicio)}<small>${esc(silla(c.silla))}</small></b><div><p>${esc(c.motivo || 'Hora bloqueada')} (${c.dur} min)</p><div class="acc"><button data-desbloquear="${c.id}">Liberar</button></div></div></li>`;
    const futura = c.fecha > L.hoy();
    const estado = { atendida: `Atendida · ${L.soles(c.cobrado)}${c.pago ? ' ' + c.pago : ''}${c.premio ? ' · usó su regalo' : ''}`, ausente: 'No vino', cancelada: 'Cancelada' }[c.estado];
    const texto = L.llenar(db.negocio.msjRecordar, { nombre: corto(c.cliente.nombre), negocio: db.negocio.nombre, cuando: L.cuando(c.fecha), hora: L.hora(c.inicio), servicio: c.servicio.nombre });
    return `<li class="cita cita--${c.estado}" id="c-${c.id}"><b>${L.hora(c.inicio)}<small>${esc(silla(c.silla))}</small></b><div>
      <p class="cita__n"><strong>${esc(c.cliente.nombre)}</strong>${c.origen === 'web' ? '<span class="web">web</span>' : ''}</p>
      <p>${esc(servicioDe(c))}, ${L.soles(c.total)}</p>${textoGuia(c.guia) ? `<p class="gris">${esc(textoGuia(c.guia))}</p>` : ''}
      ${estado ? `<p class="estado">${esc(estado)}</p>` : ''}
      <div class="acc">${c.estado === 'pendiente' ? `${futura ? '' : `<button class="fuerte" data-atender="${c.id}">Atendida</button><button data-estado="ausente" data-id="${c.id}">No vino</button>`}${c.cliente.tel ? `<a target="_blank" rel="noopener" data-recordar="${c.id}" href="${L.enlaceWa(c.cliente.tel, texto)}">${c.recordada ? 'Recordado' : 'Recordar'}</a>` : ''}<button data-estado="cancelada" data-id="${c.id}">Cancelar</button>` : `<button data-estado="pendiente" data-id="${c.id}">Deshacer</button>`}</div></div></li>`;
  }
  function irA(id) {
    const el = document.getElementById('c-' + id); if (!el) return;
    const d = el.closest('details'); if (d) d.open = true;
    $$('.resalta').forEach(x => x.classList.remove('resalta')); el.classList.add('resalta'); el.scrollIntoView({ block: 'center' });
  }
  /* El día de un vistazo: una fila por puesto. Tocar una cita lleva a su ficha; tocar un hueco agrega una */
  function tablero(del, usadas) {
    const h = db.negocio.horario[L.diaSemana(fecha)]; if (!h) return '<p class="vacio">Este día el local no abre.</p>';
    const total = h.cierra - h.abre, pc = m => (m / total * 100).toFixed(3) + '%', ahora = L.ahoraMin(), marcas = [];
    for (let m = Math.ceil(h.abre / 60) * 60; m <= h.cierra; m += 60) marcas.push(m);
    return `<div class="tablero"><div class="tablero__in"><div class="fila horas-t" aria-hidden="true"><span></span><div>${marcas.map(m => `<b style="left:${pc(m - h.abre)}">${m / 60 > 12 ? m / 60 - 12 : m / 60}</b>`).join('')}</div></div>
      ${usadas.map(s => `<div class="fila" data-area="${(s.areas || ['barberia'])[0]}"><span>${esc(s.nombre)}</span><div class="pista" data-pista="${s.id}" ${fecha >= L.hoy() ? 'title="Toca un hueco para agregar"' : ''}>${del.filter(c => c.silla === s.id && c.estado !== 'cancelada').map(c => `<button type="button" class="tubo tubo--${c.estado}" data-ir="${c.id}" style="left:${pc(c.inicio - h.abre)};width:${pc(c.dur)}" title="${esc(`${L.hora(c.inicio)}, ${c.cliente ? c.cliente.nombre + ', ' + c.servicio.nombre : c.motivo || 'Bloqueado'}`)}">${esc(c.cliente ? corto(c.cliente.nombre) : c.motivo || 'Bloqueado')}</button>`).join('')}${fecha === L.hoy() && ahora > h.abre && ahora < h.cierra ? `<i class="ahora" style="left:${pc(ahora - h.abre)}"></i>` : ''}</div></div>`).join('')}</div></div>`;
  }
  function agenda() {
    const del = db.citas.filter(c => c.fecha === fecha).sort((a, b) => a.inicio - b.inicio);
    const con = del.filter(c => c.cliente), n = e => con.filter(c => c.estado === e).length, cobrado = l => l.reduce((s, c) => s + c.cobrado, 0);
    const pagos = PAGOS.map(p => [p, cobrado(con.filter(c => c.estado === 'atendida' && c.pago === p))]).filter(p => p[1]);
    const usadas = db.negocio.sillas.filter(s => s.activa || del.some(c => c.silla === s.id));
    const areas = L.AREAS.filter(([id]) => usadas.some(s => (s.areas || []).includes(id)) || del.some(c => areaDe(c) === id));
    const t = L.cuando(fecha), tit = t[0].toUpperCase() + t.slice(1);
    hoja.innerHTML = `<div class="noche"><div class="cabeza"><div class="paso"><button data-dia="-1" aria-label="Día anterior">‹</button><div><h1>${tit}</h1>${/^(Hoy|Mañana|Ayer)$/.test(tit) ? `<p>${L.fechaLarga(fecha)}</p>` : ''}</div><button data-dia="1" aria-label="Día siguiente">›</button>${fecha !== L.hoy() ? '<button class="hoy" data-dia="0">Ir a hoy</button>' : ''}</div><button class="boton" id="nuevaCita">Agregar cita</button></div>
      <dl class="cifras"><div class="cifras__m"><dt>Cobrado</dt><dd id="cobradoDia">${L.soles(cobrado(con))}</dd></div><div><dt>Por atender</dt><dd>${n('pendiente')}</dd></div><div><dt>Atendidas</dt><dd id="atendidasDia">${n('atendida')}</dd></div><div><dt>No vinieron</dt><dd>${n('ausente')}</dd></div><div><dt>Canceladas</dt><dd>${n('cancelada')}</dd></div></dl>
      ${pagos.length ? `<p class="caja">Cierre de caja: ${pagos.map(p => `${p[0]} <strong>${L.soles(p[1])}</strong>`).join(', ')}</p>` : ''}
      ${tablero(del, usadas)}</div>
      <div class="sillas" style="--n:${areas.length}">${areas.map(([id, nombre]) => {
        const s = { id, nombre }, l = del.filter(c => areaDe(c) === id), falta = l.filter(c => c.estado === 'pendiente' || c.estado === 'bloqueo'), hecho = l.filter(c => !falta.includes(c));
        return `<section data-area="${id}"><header><h2>${icono(ICO[id])}${esc(s.nombre)}</h2><span>${L.soles(cobrado(l))}</span></header>${falta.length ? `<ul>${falta.map(tarjetaCita).join('')}</ul>` : `<p class="vacio">${l.length ? 'Nada pendiente.' : 'Sin citas este día.'}</p>`}
          ${hecho.length ? `<details ${fecha < L.hoy() || abierta[s.id] ? 'open' : ''} data-hechas="${s.id}"><summary>Ya cerradas (${hecho.length})</summary><ul>${hecho.map(tarjetaCita).join('')}</ul></details>` : ''}</section>`; }).join('')}</div>`;
    $$('[data-dia]').forEach(b => b.onclick = () => { fecha = b.dataset.dia === '0' ? L.hoy() : L.sumarDias(fecha, Number(b.dataset.dia)); agenda(); });
    $('#nuevaCita').onclick = () => dialogoNueva();
    $$('[data-ir]').forEach(b => b.onclick = () => irA(b.dataset.ir));
    $$('[data-pista]').forEach(z => z.addEventListener('click', e => {
      if (e.target.closest('button') || fecha < L.hoy()) return;
      const h = db.negocio.horario[L.diaSemana(fecha)]; if (!h) return;
      const b = z.getBoundingClientRect(); dialogoNueva({ silla: z.dataset.pista, inicio: Math.floor((h.abre + (e.clientX - b.left) / b.width * (h.cierra - h.abre)) / 30) * 30 });
    }));
    $$('[data-hechas]').forEach(d => { d.ontoggle = () => { if (fecha >= L.hoy()) abierta[d.dataset.hechas] = d.open; }; });
    $$('[data-atender]').forEach(b => b.onclick = () => dialogoAtender(b.dataset.atender));
    $$('[data-estado]').forEach(b => b.onclick = () => intentar(() => D.cambiarCita(b.dataset.id, { estado: b.dataset.estado, cobrado: 0, pago: '', premio: false }), { ausente: 'Marcada como ausencia.', cancelada: 'Cancelada. La hora quedó libre.', pendiente: 'La cita volvió a pendiente.' }[b.dataset.estado]));
    $$('[data-recordar]').forEach(a => a.addEventListener('click', () => { D.cambiarCita(a.dataset.recordar, { recordada: true }); }));
    $$('[data-desbloquear]').forEach(b => b.onclick = () => intentar(() => D.quitarBloqueo(b.dataset.desbloquear), 'Hora liberada.'));
  }

  function abrir(html) { dlg.innerHTML = `<form method="dialog" novalidate>${html}</form>`; dlg.showModal(); $$('[data-cerrar]', dlg).forEach(b => b.onclick = () => dlg.close()); return $('form', dlg); }
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  function dialogoAtender(id) {
    const c = db.citas.find(x => x.id === id), cl = db.clientes.find(x => x.tel === c.cliente.tel);
    const f = cl && L.fichas([cl], db.citas, db.negocio)[0], barba = c.servicio.area === 'barberia', gratis = f && f.sellos.gratis;
    const antes = f && f.citas.filter(x => x.estado === 'atendida' && x.servicio.area === c.servicio.area && x.guia).pop(), g = c.guia || (antes && antes.guia) || {}, regalo = Math.min(db.negocio.regalo, c.total);
    const form = abrir(`<h2>${esc(c.cliente.nombre)}</h2><p>${esc(servicioDe(c))}</p>
      ${gratis ? `<label class="casilla"><input type="checkbox" id="aPremio"> Usar su regalo de ${L.soles(regalo)} (completó ${f.sellos.meta} visitas)</label>` : f ? `<p class="gris">Con esta visita tendrá ${Math.min(f.sellos.total + 1, f.sellos.meta)} de ${f.sellos.meta} luces en su tarjeta.</p>` : ''}
      <div class="dos"><label>Cobrado (S/)<input type="number" id="aTotal" min="0" step="0.5" value="${c.total}"></label><label>Pagó con<select id="aPago">${opciones(PAGOS.map(p => [p, p]), 'Efectivo')}</select></label></div>
      <h3>Anota lo que hiciste para la próxima</h3>
      ${barba ? `<div class="tres"><label>Lados<select id="aLados">${opciones([['', 'Sin anotar'], ['0', '0, piel'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']], g.lados || '')}</select></label><label>Arriba<select id="aArriba">${opciones([['', 'Sin anotar'], ['tijera', 'Tijera'], ['2', '2'], ['3', '3'], ['4', '4']], g.arriba || '')}</select></label><label>Nota<input id="aNota" maxlength="60" placeholder="nuca en V" value="${esc(g.nota)}"></label></div>` : `<label>${c.servicio.area === 'spa' ? 'Presión, zonas y cuidados' : 'Tono, fórmula o detalle'}<input id="aNota" maxlength="80" value="${esc(g.nota)}"></label>`}
      <div class="pies"><button type="button" class="boton boton--linea" data-cerrar>Volver</button><button class="boton" id="aGuardar">Guardar como atendida</button></div>`);
    if (gratis) $('#aPremio').onchange = e => { $('#aTotal').value = e.target.checked ? c.total - regalo : c.total; };
    form.onsubmit = e => {
      e.preventDefault(); const premio = gratis && $('#aPremio').checked, cobrado = Math.max(0, Number($('#aTotal').value) || 0);
      const guia = { lados: barba ? $('#aLados').value : '', arriba: barba ? $('#aArriba').value : '', nota: $('#aNota').value.trim() }, pago = $('#aPago').value;
      dlg.close(); intentar(() => D.cambiarCita(id, { estado: 'atendida', cobrado, pago: cobrado ? pago : '', premio: !!premio, guia }), `Listo. Se sumaron ${L.soles(cobrado)}.`);
    };
  }

  function dialogoNueva(pre = {}) {
    const act = db.servicios.filter(s => s.activo), dias = Array.from({ length: 15 }, (_, i) => L.sumarDias(L.hoy(), i));
    const puestoPre = db.negocio.sillas.find(s => s.id === pre.silla), servPre = puestoPre && act.find(s => s.tipo === 'servicio' && L.atiende(puestoPre, s.area) && L.seDa(s, fecha));
    const form = abrir(`<h2>Agregar a la agenda</h2>
      <label>Tipo<select id="nTipo"><option value="cita">Cliente sin reserva o por teléfono</option><option value="bloqueo">Bloquear una hora</option></select></label>
      <div class="dos"><label>Día<select id="nDia">${opciones(dias.map(d => [d, L.cuando(d)]), fecha >= L.hoy() && dias.includes(fecha) ? fecha : L.hoy())}</select></label><label>Puesto<select id="nSilla"></select></label></div>
      <div id="nCita"><label>Servicio<select id="nServ">${L.AREAS.map(([id, n]) => `<optgroup label="${n}">${opciones(act.filter(s => s.tipo === 'servicio' && s.area === id).map(s => [s.id, `${s.nombre}, ${L.soles(s.precio)}`]), servPre && servPre.id)}</optgroup>`).join('')}</select></label>
      <div class="dos"><label>Nombre<input id="nNombre" maxlength="40"></label><label>Celular (opcional)<input id="nTel" type="tel" inputmode="numeric" maxlength="11"></label></div></div>
      <div id="nBloq" hidden class="dos"><label>Cuánto tiempo<select id="nDur">${opciones([[30, '30 minutos'], [60, '1 hora'], [120, '2 horas'], [240, '4 horas']], 60)}</select></label><label>Motivo<input id="nMotivo" maxlength="40" placeholder="Almuerzo"></label></div>
      <label>Hora<select id="nHora"></select></label><p class="error" id="nError" role="alert"></p>
      <div class="pies"><button type="button" class="boton boton--linea" data-cerrar>Volver</button><button class="boton">Agregar</button></div>`);
    const v = i => $('#' + i).value, bloq = () => v('nTipo') === 'bloqueo';
    const dur = () => bloq() ? Number(v('nDur')) : act.find(s => s.id === v('nServ')).dur;
    const puestos = quiere => {
      const s = act.find(x => x.id === v('nServ')), l = db.negocio.sillas.filter(x => x.activa && (bloq() || !s || L.atiende(x, s.area)));
      $('#nSilla').innerHTML = opciones(l.map(x => [x.id, x.nombre]), l.some(x => x.id === quiere) ? quiere : (l[0] || {}).id);
    };
    const horas = quiere => {
      const s = act.find(x => x.id === v('nServ')), err = $('#nError');
      err.textContent = '';
      if (!bloq() && !L.seDa(s, v('nDia'))) { $('#nHora').innerHTML = '<option value="">Ese día no se da</option>'; err.textContent = `${s.nombre}: ${L.diasTexto(s).toLowerCase()}.`; return; }
      const oc = db.citas.filter(c => c.fecha === v('nDia') && L.ocupa(c));
      const l = L.horas({ negocio: db.negocio, ocupadas: oc, fecha: v('nDia'), silla: v('nSilla'), dur: dur(), minuto: L.ahoraMin() - L.ANTICIPO - L.PASO }).filter(h => h.libre);
      $('#nHora').innerHTML = l.length ? opciones(l.map(h => [h.inicio, L.hora(h.inicio)]), quiere) : '<option value="">No quedan horas</option>';
    };
    form.onchange = e => { $('#nCita').hidden = bloq(); $('#nBloq').hidden = !bloq(); if (['nTipo', 'nServ'].includes(e.target.id)) puestos(v('nSilla')); if (['nTipo', 'nDia', 'nSilla', 'nServ', 'nDur'].includes(e.target.id)) horas(); };
    puestos(pre.silla); horas(pre.inicio);
    form.onsubmit = async e => {
      e.preventDefault(); const tel = v('nTel').replace(/\D/g, ''), err = t => { $('#nError').textContent = t; };
      if (!v('nHora')) return $('#nError').textContent || err('No quedan horas ese día. Cambia de día o de puesto.');
      const base = { fecha: v('nDia'), silla: v('nSilla'), inicio: Number(v('nHora')) };
      if (!bloq()) { if (!v('nNombre').trim()) return err('Escribe el nombre.'); if (tel && !L.telValido(tel)) return err('El celular debe tener 9 dígitos y empezar con 9.'); }
      const f = bloq() ? () => D.bloquear({ ...base, dur: dur(), motivo: v('nMotivo').trim() }) : () => D.agregarCita({ ...base, servicio: v('nServ'), extras: [], nombre: v('nNombre').trim(), tel });
      fecha = base.fecha;
      if (await intentar(f, bloq() ? 'Hora bloqueada.' : 'Cita agregada.')) dlg.close();
    };
  }

  /* ---------- Clientes ---------- */
  function clientes() {
    const f = L.fichas(db.clientes, db.citas, db.negocio), sem = db.negocio.semanasSinVenir;
    const reciente = c => c.mensajes.length && L.diasEntre(c.mensajes[c.mensajes.length - 1], L.hoy()) < 14;
    const fuera = f.filter(c => c.inactivo).sort((a, b) => (reciente(a) ? 1 : 0) - (reciente(b) ? 1 : 0) || b.visitas - a.visitas);
    const ver = verTodos ? fuera : fuera.slice(0, 6);
    const lista = f.filter(c => c.visitas || c.proxima).filter(c => (c.nombre + c.tel).toLowerCase().includes(busca.toLowerCase())).sort((a, b) => (a.dias ?? -1) - (b.dias ?? -1));
    hoja.innerHTML = `<div class="noche"><div class="cabeza"><div><h1>Clientes que no volvieron</h1><p>${fuera.length ? `${fuera.length} clientes no vienen hace ${sem} semanas o más y no tienen cita. En su última visita dejaron ${L.soles(fuera.reduce((s, c) => s + c.ultima.cobrado, 0))} en total.` : `Todos vinieron en las últimas ${sem} semanas.`}</p></div></div></div>
      <ul class="fuera">${ver.map(c => { const semanas = Math.floor(c.dias / 7), ult = c.mensajes[c.mensajes.length - 1]; const texto = L.llenar(db.negocio.msjVolver, { nombre: corto(c.nombre), negocio: db.negocio.nombre, semanas }); return `<li data-area="${c.ultima.servicio.area}"><b>${semanas}<small>semanas</small></b><div><button class="nom" data-ficha="${c.tel}">${esc(c.nombre)}</button><p>${esc(c.ultima.servicio.nombre)}${textoGuia(c.ultima.guia) ? `, ${esc(textoGuia(c.ultima.guia))}` : ''}</p><p class="gris">${c.visitas} ${c.visitas === 1 ? 'visita' : 'visitas'}${ult ? `, le escribiste ${L.cuando(ult) === 'hoy' ? 'hoy' : 'el ' + L.fechaCorta(ult)}` : ''}</p></div><a class="boton ${reciente(c) ? 'boton--linea' : ''}" target="_blank" rel="noopener" data-volver="${c.tel}" href="${L.enlaceWa(c.tel, texto)}">Escribirle</a></li>`; }).join('')}</ul>
      ${fuera.length > 6 ? `<button class="texto" id="verTodos">${verTodos ? 'Ver menos' : `Ver los ${fuera.length}`}</button>` : ''}
      <div class="cabeza cabeza--2"><h2>Todos los clientes</h2><button class="boton boton--linea" id="csv">Descargar lista</button></div>
      <label class="busca">Buscar por nombre o celular<input id="busca" value="${esc(busca)}"></label><div id="tablaClientes"></div>`;
    const tabla = l => { $('#tablaClientes').innerHTML = l.length ? `<ul class="todos">${l.slice(0, 40).map(c => `<li><button class="nom" data-ficha="${c.tel}">${esc(c.nombre)}</button><span>${L.telBonito(c.tel)}</span><span>${c.ultima ? `Vino ${/^(hoy|ayer)$/.test(L.cuando(c.ultima.fecha)) ? L.cuando(c.ultima.fecha) : 'el ' + L.fechaCorta(c.ultima.fecha)}` : 'Aún no viene'}</span><span>${c.sellos.enTarjeta} de ${c.sellos.meta} luces</span></li>`).join('')}</ul>${l.length > 40 ? `<p class="gris">Se muestran 40 de ${l.length}. Usa el buscador para ver los demás.</p>` : ''}` : '<p class="vacio">Nadie coincide con esa búsqueda.</p>'; fichasClic(); };
    const fichasClic = () => $$('[data-ficha]').forEach(b => b.onclick = () => dialogoFicha(f.find(c => c.tel === b.dataset.ficha)));
    tabla(lista);
    $('#busca').oninput = e => { busca = e.target.value; tabla(f.filter(c => c.visitas || c.proxima).filter(c => (c.nombre + c.tel).toLowerCase().includes(busca.toLowerCase()))); };
    $$('[data-volver]').forEach(a => a.addEventListener('click', () => { D.anotarMensaje(a.dataset.volver); }));
    if ($('#verTodos')) $('#verTodos').onclick = () => { verTodos = !verTodos; clientes(); };
    $('#csv').onclick = () => {
      const celda = t => { t = String(t); if (/^[=+\-@]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
      const filas = [['Nombre', 'Celular', 'Visitas', 'Última visita', 'Luces en la tarjeta', 'Total gastado', 'Última nota'], ...f.map(c => [c.nombre, c.tel, c.visitas, c.ultima ? c.ultima.fecha : '', c.sellos.enTarjeta, c.gastado, c.ultima ? textoGuia(c.ultima.guia) : ''])];
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + filas.map(x => x.map(celda).join(';')).join('\r\n')], { type: 'text/csv' })); a.download = `clientes-oxone-${L.hoy()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
  }
  function dialogoFicha(c) {
    abrir(`<h2>${esc(c.nombre)}</h2><p class="gris">${L.telBonito(c.tel)}</p>
      <dl class="cifras cifras--c"><div><dt>Visitas</dt><dd>${c.visitas}</dd></div><div><dt>Ha dejado</dt><dd>${L.soles(c.gastado)}</dd></div><div><dt>Tarjeta</dt><dd>${c.sellos.enTarjeta}/${c.sellos.meta}</dd></div><div><dt>No vino</dt><dd>${c.ausencias}</dd></div></dl>
      <h3>Historial</h3><ul class="historial">${c.citas.slice().reverse().map(x => `<li><span>${L.fechaCorta(x.fecha)}</span><div><strong>${esc(servicioDe(x))}</strong><br><span class="gris">${esc(x.estado === 'atendida' ? textoGuia(x.guia) || 'Sin anotar' : { pendiente: 'Pendiente', ausente: 'No vino', cancelada: 'Cancelada' }[x.estado])}</span></div><b>${x.cobrado ? L.soles(x.cobrado) : ''}</b></li>`).join('')}</ul>
      <div class="pies"><button type="button" class="boton" data-cerrar>Cerrar</button></div>`);
  }

  /* ---------- Reporte ---------- */
  function reporte() {
    const meses = [...new Set(db.citas.map(c => c.fecha.slice(0, 7)))].filter(m => m <= L.hoy().slice(0, 7)).sort().reverse();
    if (!meses.includes(mes)) mes = meses[0] || L.hoy().slice(0, 7);
    const r = L.reporte(mes, db.citas, db.clientes, db.negocio), max = Math.max(50, ...r.dias.map(d => d.web + d.local)), tope = Math.ceil(max / 100) * 100;
    const fila = (t, a, b, d) => `<div><dt>${t}<small>${d}</small></dt><dd>${a}</dd><dd>${b}</dd></div>`;
    const citas = n => `${n} ${n === 1 ? 'cita' : 'citas'}`;
    hoja.innerHTML = `<div class="noche"><div class="cabeza"><h1>Reporte del mes</h1><label class="mes">Mes<select id="mes">${opciones(meses.map(m => [m, L.nombreMes(m)]), mes)}</select></label></div>
      <div class="titular"><p>Por la web entraron</p><strong id="solesWeb">${L.soles(r.web.soles)}</strong><p>en ${citas(r.web.citas)} atendidas, de ${L.soles(r.ingresos)} que cobró el local en ${L.nombreMes(mes)}.</p></div></div>
      <dl class="detalle">
        ${fila('Con el local cerrado', citas(r.cerrado.citas), L.soles(r.cerrado.soles), 'Reservaron cuando nadie podía contestar')}
        ${fila('Clientes recuperados', r.recuperados.clientes, L.soles(r.recuperados.soles), 'Volvieron hasta 30 días después de tu mensaje')}
        ${fila('Adicionales elegidos al reservar', citas(r.extras.citas), L.soles(r.extras.soles), 'Cejas, hidratación, piedras calientes y otros')}
        ${fila('Clientes nuevos por la web', r.nuevosWeb, '', 'Su primera visita registrada fue con reserva')}
        ${fila('Ausencias', `${r.ausencias} (${r.porcAusencia} %)`, `− ${L.soles(r.perdido)}`, 'Lo que se dejó de cobrar')}
      </dl><p class="gris nota">Una misma cita puede contar en más de una línea, por eso no se suman entre sí.</p>
      <section class="graf"><h2>Ingresos por día</h2><p class="clave"><span><i class="g-web"></i>Por la web, ${L.soles(r.web.soles)}</span><span><i class="g-loc"></i>En el local, ${L.soles(r.local.soles)}</span></p>
        <div class="graf__caja"><div class="graf__eje" aria-hidden="true"><span>${L.soles(tope)}</span><span>${L.soles(tope / 2)}</span><span>0</span></div><div class="barras" id="barras">${r.dias.map((d, i) => `<button type="button" data-i="${i}" aria-label="${L.fechaLarga(d.fecha)}: web ${L.soles(d.web)}, local ${L.soles(d.local)}"><i class="g-web" style="height:${d.web / tope * 100}%"></i><i class="g-loc" style="height:${d.local / tope * 100}%"></i><span>${(i + 1) % 5 === 0 || i === 0 ? i + 1 : ''}</span></button>`).join('')}</div><p class="globo" id="globo" hidden></p></div>
        <details><summary>Ver en tabla</summary><table><thead><tr><th>Día</th><th>Web</th><th>Local</th><th>Total</th></tr></thead><tbody>${r.dias.filter(d => d.web + d.local).map(d => `<tr><td>${L.fechaCorta(d.fecha)}</td><td>${L.soles(d.web)}</td><td>${L.soles(d.local)}</td><td>${L.soles(d.web + d.local)}</td></tr>`).join('')}</tbody></table></details></section>
      <section><h2>Qué área trae más</h2><ul class="porarea">${r.areas.map(x => `<li data-area="${x.id}"><h3>${icono(ICO[x.id])}${x.nombre}</h3><div><i style="width:${r.ingresos ? x.soles / Math.max(...r.areas.map(y => y.soles)) * 100 : 0}%"></i></div><p><strong>${L.soles(x.soles)}</strong> en ${citas(x.citas)}${x.citas ? `, ${L.soles(Math.round(x.soles / x.citas))} por visita` : ''}</p></li>`).join('')}</ul>
        <details><summary>Ver por puesto</summary><table class="porsilla"><thead><tr><th>Puesto</th><th>Atendidas</th><th>Cobrado</th></tr></thead><tbody>${r.sillas.map(s => `<tr><td>${esc(s.nombre)}</td><td>${s.citas}</td><td>${L.soles(s.soles)}</td></tr>`).join('')}</tbody></table></details></section>
      <section class="paga"><h2>¿La herramienta se paga sola?</h2><label>Lo que cuesta al mes (S/)<input type="number" min="0" id="costo" value="${esc(costo)}" placeholder="Escribe el monto"></label><p id="respuesta" aria-live="polite"></p></section>
      <a class="boton" target="_blank" rel="noopener" href="${L.enlaceWa('', `Reporte de ${db.negocio.nombre}, ${L.nombreMes(mes)}\n\nPor la web: ${L.soles(r.web.soles)} en ${r.web.citas} citas\nReservadas con el local cerrado: ${r.cerrado.citas} (${L.soles(r.cerrado.soles)})\nClientes recuperados: ${r.recuperados.clientes} (${L.soles(r.recuperados.soles)})\nPor área: ${r.areas.map(x => `${x.nombre} ${L.soles(x.soles)}`).join(', ')}\nAusencias: ${r.ausencias}\nTotal del mes: ${L.soles(r.ingresos)}`)}">Enviar el resumen por WhatsApp</a>`;
    $('#mes').onchange = e => { mes = e.target.value; reporte(); };
    const calc = () => { const n = Number(costo); $('#respuesta').textContent = !costo || n <= 0 || !r.ticket ? '' : `Se cubre con ${Math.ceil(n / r.ticket)} citas al precio promedio de este mes (${L.soles(Math.round(r.ticket * 10) / 10)}). Con el local cerrado se reservaron ${r.cerrado.citas}.`; };
    $('#costo').oninput = e => { costo = e.target.value; calc(); }; calc();
    const globo = $('#globo'), muestra = b => { const d = r.dias[b.dataset.i]; globo.hidden = false; globo.innerHTML = `<strong>${L.fechaLarga(d.fecha)}</strong><br>Web ${L.soles(d.web)}<br>Local ${L.soles(d.local)}`; const p = b.offsetLeft + b.offsetWidth / 2 + $('#barras').offsetLeft, w = globo.offsetWidth, caja = globo.parentElement.offsetWidth; globo.style.left = Math.max(0, Math.min(caja - w, p - w / 2)) + 'px'; };
    $$('#barras button').forEach(b => { b.onmouseenter = b.onfocus = b.onclick = () => muestra(b); b.onmouseleave = b.onblur = () => { globo.hidden = true; }; });
  }

  /* ---------- Ajustes ---------- */
  function ajustes() {
    const n = db.negocio;
    const DUR = [30, 45, 60, 90, 120, 150, 180, 240];
    const filaS = s => `<li data-s="${esc(s.id)}" data-tipo="${s.tipo}" data-ar="${s.area || ''}"><label>Nombre<input class="f-n" value="${esc(s.nombre)}" maxlength="40"></label><label>Precio<input class="f-p" type="number" min="0" step="0.5" value="${s.precio}"></label>${s.tipo === 'servicio' ? `<label>Duración<select class="f-d">${opciones((DUR.includes(s.dur) ? DUR : [...DUR, s.dur].sort((a, b) => a - b)).map(d => [d, L.durTexto(d)]), s.dur)}</select></label><label>Días<select class="f-w">${opciones([['', 'Todos'], ...[1, 2, 3, 4, 5, 6, 0].map(d => [d, `Solo ${L.DIAS[d]}`]), ...(s.dias && s.dias.length > 1 ? [['varios', L.diasTexto(s)]] : [])], s.dias && s.dias.length ? (s.dias.length > 1 ? 'varios' : s.dias[0]) : '')}</select></label>` : ''}<label class="casilla"><input type="checkbox" class="f-a" ${s.activo ? 'checked' : ''}> Visible</label></li>`;
    hoja.innerHTML = `<div class="noche"><div class="cabeza"><div><h1>Ajustes</h1><p>Lo que guardes aquí cambia al instante en la página de reservas.</p></div></div></div>
      <form id="fServ" novalidate><h2>Servicios y precios</h2>${L.AREAS.map(([id, nom]) => `<details class="grupo" data-area="${id}" ${id === 'barberia' ? 'open' : ''}><summary>${icono(ICO[id])}${nom}</summary><ul class="edit" id="lS-${id}">${db.servicios.filter(s => s.tipo === 'servicio' && s.area === id).map(filaS).join('')}</ul><button type="button" class="texto" data-mas="servicio" data-ar="${id}">Agregar servicio</button></details>`).join('')}
        <h3>Adicionales y productos</h3><ul class="edit" id="lE">${db.servicios.filter(s => s.tipo === 'extra').map(filaS).join('')}</ul><button type="button" class="texto" data-mas="extra">Agregar adicional</button><div class="pies"><button class="boton">Guardar servicios</button></div></form>
      <form id="fHor" novalidate><h2>Horario</h2><ul class="edit edit--h">${[1, 2, 3, 4, 5, 6, 0].map(d => { const h = n.horario[d]; return `<li data-d="${d}"><label class="casilla"><input type="checkbox" class="h-a" ${h ? 'checked' : ''}> ${L.DIAS[d]}</label><label>Abre<input type="time" step="1800" class="h-i" value="${L.aHHMM(h ? h.abre : 600)}"></label><label>Cierra<input type="time" step="1800" class="h-f" value="${L.aHHMM(h ? h.cierra : 1200)}"></label></li>`; }).join('')}</ul><p class="error" id="eHor" role="alert"></p><div class="pies"><button class="boton">Guardar horario</button></div></form>
      <form id="fGen" novalidate><h2>Puestos</h2><ul class="edit edit--h">${n.sillas.map(s => `<li data-silla="${s.id}"><label>${(s.areas || []).map(L.nombreArea).join(', ') || 'Nombre'}<input class="s-n" value="${esc(s.nombre)}" maxlength="24"></label><label class="casilla"><input type="checkbox" class="s-a" ${s.activa ? 'checked' : ''}> Atiende</label></li>`).join('')}</ul>
        <h2>Clientes y mensajes</h2><div class="cuatro"><label>Visitas para completar la tarjeta<input type="number" id="gMeta" min="2" max="20" value="${n.meta}"></label><label>Regalo al completarla (S/)<input type="number" id="gReg" min="1" max="500" value="${n.regalo}"></label><label>Avisar si no viene en (semanas)<input type="number" id="gSem" min="1" max="26" value="${n.semanasSinVenir}"></label><label>WhatsApp del local<input type="tel" id="gWa" inputmode="numeric" maxlength="11" placeholder="9 dígitos" value="${esc(n.whatsapp)}"></label></div>
        <label>Mensaje para quien no volvió<textarea id="gVol" rows="3">${esc(n.msjVolver)}</textarea></label><label>Recordatorio de cita<textarea id="gRec" rows="3">${esc(n.msjRecordar)}</textarea></label><p class="gris">Las palabras entre llaves se llenan solas: {nombre}, {negocio}, {semanas}, {cuando}, {hora} y {servicio}.</p><p class="error" id="eGen" role="alert"></p><div class="pies"><button class="boton">Guardar puestos y mensajes</button></div></form>
      <section><h2>Empezar de nuevo</h2><p>Borra lo que se probó en este navegador y vuelve a los datos referenciales.</p><button class="boton boton--linea" id="reiniciar">Restaurar datos</button></section>`;
    $$('[data-mas]').forEach(b => b.onclick = () => { const t = b.dataset.mas, ul = $(t === 'servicio' ? '#lS-' + b.dataset.ar : '#lE'); ul.insertAdjacentHTML('beforeend', filaS({ id: 'n' + Date.now().toString(36), tipo: t, nombre: '', area: b.dataset.ar || '', dias: null, precio: 0, dur: 30, activo: true })); ul.lastElementChild.querySelector('input').focus(); });
    $('#fServ').onsubmit = e => {
      e.preventDefault();
      const l = $$('#fServ li').map(li => { const v = db.servicios.find(s => s.id === li.dataset.s) || { id: li.dataset.s, tipo: li.dataset.tipo, detalle: '', dur: 0, dias: null, ...(li.dataset.tipo === 'servicio' ? { area: li.dataset.ar } : { areas: ['barberia', 'salon', 'spa'] }) }, w = $('.f-w', li) ? $('.f-w', li).value : ''; return { ...v, ...(li.dataset.tipo === 'servicio' && w !== 'varios' ? { dias: w === '' ? null : [Number(w)] } : {}), nombre: $('.f-n', li).value.trim(), precio: Math.max(0, Number($('.f-p', li).value) || 0), dur: li.dataset.tipo === 'servicio' ? Number($('.f-d', li).value) : 0, activo: $('.f-a', li).checked }; }).filter(s => s.nombre);
      intentar(() => D.guardarServicios(l), 'Servicios guardados.');
    };
    $('#fHor').onsubmit = e => {
      e.preventDefault(); const h = [...n.horario]; let mal = '';
      $$('#fHor li').forEach(li => { const d = Number(li.dataset.d); if (!$('.h-a', li).checked) { h[d] = null; return; } const i = $('.h-i', li).value, f = $('.h-f', li).value; if (!i || !f || L.aMin(f) <= L.aMin(i)) mal = L.DIAS[d]; else h[d] = { abre: L.aMin(i), cierra: L.aMin(f) }; });
      $('#eHor').textContent = mal ? `Revisa el ${mal}: la hora de cierre debe ser después de abrir.` : ''; if (!mal) intentar(() => D.guardarNegocio({ horario: h }), 'Horario guardado.');
    };
    $('#fGen').onsubmit = e => {
      e.preventDefault(); const wa = $('#gWa').value.replace(/\D/g, ''), err = t => { $('#eGen').textContent = t; };
      const sillas = $$('[data-silla]').map(li => ({ ...n.sillas.find(s => s.id === li.dataset.silla), nombre: $('.s-n', li).value.trim() || li.dataset.silla, activa: $('.s-a', li).checked }));
      if (wa && !/^9\d{8}$/.test(wa)) return err('El WhatsApp debe tener 9 dígitos y empezar con 9.'); if (!sillas.some(s => s.activa)) return err('Deja al menos un puesto atendiendo.'); err('');
      const ent = (id, a, b, x) => Math.min(b, Math.max(a, Math.round(Number($(id).value)) || x));
      intentar(() => D.guardarNegocio({ sillas, whatsapp: wa, meta: ent('#gMeta', 2, 20, 8), regalo: ent('#gReg', 1, 500, 20), semanasSinVenir: ent('#gSem', 1, 26, 4), msjVolver: $('#gVol').value.trim() || n.msjVolver, msjRecordar: $('#gRec').value.trim() || n.msjRecordar }), 'Guardado.');
    };
    $('#reiniciar').onclick = async e => { if (!e.target.dataset.seguro) { e.target.dataset.seguro = 1; e.target.textContent = 'Sí, borrar y restaurar'; return; } await D.reiniciar(); await pintar(); avisar('Datos restaurados.'); };
  }

  /* ---------- Marco ---------- */
  const TABS = { agenda, clientes, reporte, ajustes };
  async function pintar() { db = await D.todo(); pintarNuevas(); TABS[tab](); }
  function ruta() { const t = location.hash.slice(1); tab = TABS[t] ? t : 'agenda'; $$('#tabs a').forEach(a => { const s = a.hash === '#' + tab; a.classList.toggle('activa', s); s ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }); scrollTo(0, 0); return pintar(); }
  D.alCambiar(async () => { db = await D.todo(); pintarNuevas(); if (tab !== 'ajustes') { const y = scrollY; TABS[tab](); scrollTo(0, y); } });
  addEventListener('hashchange', ruta); ruta();
})();
