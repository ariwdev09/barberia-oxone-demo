/* Página pública: entrada, secciones, efectos, reserva y tarjeta */
(function () {
  'use strict';
  const L = window.Logica, D = window.Datos, C = window.Contenido, Luz = window.Luz;
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* "calma": la persona pidió menos movimiento. Se quitan desplazamientos grandes; quedan videos, brillos y fundidos.
     ?movimiento=1 en la dirección muestra la versión completa. */
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches && !/movimiento=1/.test(location.search);
  document.documentElement.classList.toggle('calma', calma);
  const movil = matchMedia('(max-width: 760px)').matches;
  let negocio, servicios, areaPortada = 'barberia', areaServ = 'barberia';
  const vacio = () => ({ area: 'barberia', servicio: null, extras: [], silla: '', fecha: null, inicio: null, sillaHora: null, guia: null, diaTocado: false });
  const r = vacio();
  const serv = id => servicios.find(s => s.id === id);
  const activos = f => servicios.filter(s => s.activo && f(s));

  /* ---------- Videos: solo se cargan y corren los que se ven ---------- */
  const ojo = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: si }) => { v.dataset.vista = si ? '1' : ''; si && !v.dataset.pausa ? tocar(v) : v.pause(); }), { rootMargin: '80px' });
  const solo360 = ['357', '52145'];
  function tocar(v) {
    const id = v.dataset.v; if (!id) return;
    const url = `video/${id}-${movil || solo360.includes(id) ? 360 : 720}.mp4`;
    if (v.getAttribute('src') !== url) { v.preload = 'auto'; v.src = url; }
    v.muted = true; v.play().catch(() => {});
  }

  /* ---------- Entrada ---------- */
  const techo = new Luz.Techo($('#techo'), { calma });
  function entrada() {
    const caja = $('#entrada'); let visto = false, listo = false;
    try { visto = sessionStorage.getItem('oxone-entrada') === '1'; sessionStorage.setItem('oxone-entrada', '1'); } catch (e) { /* sin memoria */ }
    const t = new Luz.Techo($('#entradaTecho'), { calma, encendido: 0, horizonte: .86 });
    t.area('salon'); t.iniciar(); t.prender(visto ? 350 : 1500);
    const salir = () => { if (listo) return; listo = true; caja.classList.add('sale'); document.body.classList.remove('entrando'); setTimeout(() => { t.parar(); caja.remove(); }, 750); };
    setTimeout(() => caja.classList.add('logo-on'), visto ? 150 : 1000);
    setTimeout(salir, visto ? 750 : 2500);
    $('#saltar').onclick = salir; caja.addEventListener('click', salir);
  }

  /* ---------- Secciones ---------- */
  const vistas = $$('.vista').map(v => v.id), NOMBRE = { inicio: 'Inicio', servicios: 'Servicios', estilos: 'Estilos', reservar: 'Reservar', tarjeta: 'Mi tarjeta', local: 'El local' };
  let actual = null, corriendo = false, toque = { x: innerWidth / 2, y: innerHeight / 2 };
  addEventListener('pointerdown', e => { toque = { x: e.clientX, y: e.clientY }; }, { passive: true });
  const leerRuta = () => { const [id, sub] = location.hash.slice(1).split('/'); return { id: vistas.includes(id) ? id : 'inicio', sub }; };
  function mostrar({ id, sub }) {
    actual = id; document.body.dataset.vista = id;
    $$('.vista').forEach(v => v.classList.toggle('activa', v.id === id));
    $$('#menu a').forEach(a => { const s = a.hash === '#' + id; a.classList.toggle('activa', s); s ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    scrollTo({ top: 0, behavior: 'instant' });
    if (id === 'inicio') { document.body.dataset.area = areaPortada; techo.medir(); techo.iniciar(); pintarDia(); } else techo.parar();
    if (id === 'servicios') pintarArea(C.areas[sub] ? sub : areaServ);
    if (id === 'local') { const f = $('.mapa'); if (!f.src) f.src = f.dataset.src; }
    if (id === 'reservar') { $('#zonaReserva').hidden = false; $('#zonaListo').hidden = true; pintarOpciones(); pintarHoras(); }
    pintarElegido(); barraEstado(); revelar();
  }
  function ruta() {
    const d = leerRuta();
    if (corriendo) return;
    if (d.id === actual) { if (d.id === 'servicios' && C.areas[d.sub]) pintarArea(d.sub); return; }
    if (!actual || document.hidden) return mostrar(d);
    corriendo = true; $('#cortinaNombre').textContent = NOMBRE[d.id];
    Luz.cortina($('#cortina canvas'), { ...toque, area: document.body.dataset.area, calma, alTapar: () => mostrar(leerRuta()), alFinal: () => { corriendo = false; if (leerRuta().id !== actual) ruta(); } });
  }
  function barraEstado() { document.body.classList.toggle('bajo', scrollY > 40); }
  addEventListener('scroll', barraEstado, { passive: true });

  /* ---------- Aparecer al bajar ---------- */
  const ve = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); ve.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  const revelar = () => $$('.vista.activa .rv:not(.on)').forEach(e => ve.observe(e));

  /* ---------- Brillo que sigue al dedo o al ratón ---------- */
  document.addEventListener('pointermove', e => {
    const t = e.target.closest && e.target.closest('.brilla, .boton');
    if (t) { const b = t.getBoundingClientRect(); t.style.setProperty('--mx', e.clientX - b.left + 'px'); t.style.setProperty('--my', e.clientY - b.top + 'px'); }
    if (actual === 'inicio' && scrollY < innerHeight) techo.mover(e.clientX, e.clientY + scrollY);
  }, { passive: true });
  document.addEventListener('pointerleave', () => techo.mover(null));

  /* ---------- Portada ---------- */
  function ponerPortada(area) {
    areaPortada = area; document.body.dataset.area = area; techo.area(area);
    $$('#luces button').forEach(b => b.setAttribute('aria-pressed', b.dataset.area === area));
    $$('.portada__videos video').forEach(v => { const si = v.dataset.area === area; v.classList.toggle('on', si); v.dataset.pausa = si ? '' : '1'; if (si) tocar(v); else setTimeout(() => { if (!v.classList.contains('on')) v.pause(); }, 900); });
    $('#portadaSub').textContent = C.areas[area].sub; pintarLibres();
  }
  async function libresDe(s, cuantas, dias = 14, desde = L.hoy()) {
    const l = [];
    for (let i = 0; i < dias && l.length < cuantas; i++) {
      const f = L.sumarDias(desde, i); if (!L.seDa(s, f)) continue;
      const h = L.horas({ negocio, ocupadas: await D.ocupadas(f), fecha: f, dur: s.dur, servicio: s }).filter(x => x.libre);
      l.push(...h.slice(0, cuantas - l.length).map(x => ({ ...x, fecha: f })));
    }
    return l;
  }
  const diaCorto = f => { const c = L.cuando(f); return c === 'hoy' ? 'Hoy' : c === 'mañana' ? 'Mañana' : `${L.nombreDia(f).slice(0, 3)} ${Number(f.slice(8))}`; };
  const botonHora = (h, s) => `<button type="button" class="hora brilla" data-rapida="${s.id}" data-f="${h.fecha}" data-h="${h.inicio}"><span>${diaCorto(h.fecha)}</span><b>${L.hora(h.inicio)}</b></button>`;
  async function pintarLibres() {
    const a = areaPortada, s = serv(C.areas[a].corto) && serv(C.areas[a].corto).activo ? serv(C.areas[a].corto) : activos(x => x.tipo === 'servicio' && x.area === a && !x.dias)[0];
    if (!s) { $('#libresTitulo').textContent = ''; $('#libres').innerHTML = ''; return; }
    const l = await libresDe(s, 3); if (a !== areaPortada) return;
    $('#libresTitulo').innerHTML = `Próximas horas libres: <b>${esc(s.nombre.toLowerCase())}</b>, ${L.durTexto(s.dur)}`;
    $('#libres').innerHTML = l.map(h => botonHora(h, s)).join('') || '<p>No quedan horas en los próximos días.</p>';
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-rapida]'); if (!b) return;
    const s = serv(b.dataset.rapida); elegir(s.id); r.fecha = b.dataset.f; r.diaTocado = true; r.inicio = Number(b.dataset.h); location.hash = 'reservar';
  });

  function pintarAreas() {
    $('#areas').innerHTML = Object.entries(C.areas).map(([id, a]) => {
      const l = activos(s => s.tipo === 'servicio' && s.area === id && !s.paquete), min = Math.min(...l.map(s => s.precio));
      return `<a class="area brilla rv" href="#servicios/${id}" data-area="${id}"><img src="img/${a.foto}.webp" alt="" loading="lazy"><div><h3>${a.nombre}</h3><p>${a.panel}</p><ul>${l.slice(0, 5).map(s => `<li>${esc(s.nombre)}</li>`).join('')}</ul><span>${l.length} servicios${l.length ? `, desde ${L.soles(min)}` : ''}</span></div></a>`;
    }).join('');
  }

  /* Probador de color */
  let tono = C.tonos[0];
  function pintarTonos() {
    $('#tonos').innerHTML = C.tonos.map(t => `<button type="button" data-t="${t[0]}" style="--t:${t[2]}" aria-pressed="${t === tono}"><i></i>${t[1]}</button>`).join('');
    $('#tonoNota').textContent = tono[3]; $('#tonoNombre').textContent = tono[1];
    const im = $('#tonoFoto'), url = `img/tono-${tono[0]}.webp`;
    if (im.getAttribute('src') !== url) { im.classList.add('cambia'); const n = new Image(); n.onload = () => { im.src = url; im.alt = `El mismo cabello con tinte ${tono[1].toLowerCase()}`; im.classList.remove('cambia'); }; n.src = url; }
  }
  function enlazarProbador() {
    const p = $('#probador'), c = $('#tonoCorte'), poner = v => p.style.setProperty('--corte', v + '%'); let tocado = false;
    c.addEventListener('input', () => { tocado = true; poner(c.value); });
    $('#tonos').onclick = e => { const b = e.target.closest('button'); if (!b) return; tono = C.tonos.find(t => t[0] === b.dataset.t); pintarTonos(); };
    $('#tonoElegir').onclick = () => { elegir(['miel', 'ceniza'].includes(tono[0]) ? 'rayitos' : 'tinte'); $('#rNota').value = `Tono ${tono[1].toLowerCase()}`; location.hash = 'reservar'; };
    // La luz barre la foto una vez para mostrar que se puede mover
    new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); if (calma) return; const t0 = performance.now(); (function va(t) { const k = Math.min(1, (t - t0) / 1900); if (tocado) return; const v = 50 + Math.sin(k * Math.PI * 2) * 34 * (1 - k * .3); poner(v); c.value = v; if (k < 1) requestAnimationFrame(va); })(t0); }, { threshold: .5 }).observe(p);
  }

  async function pintarJueves() {
    const u = serv('unas'), p = serv('pestanas'), s = u && u.activo ? u : p && p.activo ? p : null, z = $('#jueves'); z.hidden = !s; if (!s) return;
    const l = await libresDe(s, 4, 15); if (!l.length) { z.hidden = true; return; }
    const f = l[0].fecha, dia = l.filter(h => h.fecha === f);
    $('#juevesNum').textContent = Number(f.slice(8)); $('#juevesTexto').innerHTML = `${L.fechaLarga(f)[0].toUpperCase() + L.fechaLarga(f).slice(1)}<br>${esc([u, p].filter(x => x && x.activo).map(x => `${x.nombre}, ${L.soles(x.precio)}`).join(' · '))}`;
    $('#juevesHoras').innerHTML = dia.map(h => botonHora(h, s)).join('');
  }

  async function pintarDia() {
    const corto = { area: 'barberia', dur: 30 }; let f = L.hoy(), oc, libres;
    for (let i = 0; i < 8; i++) { oc = await D.ocupadas(f); libres = L.horas({ negocio, ocupadas: oc, fecha: f, dur: 30, servicio: corto }).filter(h => h.libre); if (libres.length) break; f = L.sumarDias(f, 1); }
    if (!libres.length) return;
    const h = negocio.horario[L.diaSemana(f)], total = h.cierra - h.abre, pc = m => (m / total * 100).toFixed(3) + '%', dia = L.cuando(f);
    $('#diaTitulo').textContent = dia === 'hoy' ? 'Así va el día' : `Así viene ${dia === 'mañana' ? 'mañana' : 'el ' + dia}`;
    $('#diaResumen').innerHTML = `Lo encendido está ocupado. Lo apagado puede ser tuyo desde ${dia} a las <strong>${L.hora(libres[0].inicio)}</strong>`;
    const marcas = []; for (let m = Math.ceil(h.abre / 120) * 120; m <= h.cierra; m += 120) marcas.push(m);
    const ya = f === L.hoy() ? Math.max(0, Math.min(total, L.ahoraMin() - h.abre)) : 0;
    $('#regla').innerHTML = negocio.sillas.filter(s => s.activa).map(s => `<div class="regla__fila" data-area="${(s.areas || [''])[0]}"><span>${esc(s.nombre)}</span><div class="regla__pista">${ya ? `<i class="ya" style="width:${pc(ya)}"></i>` : ''}${oc.filter(o => o.silla === s.id).map(o => `<i class="oc" style="left:${pc(o.inicio - h.abre)};width:${pc(o.dur)}"></i>`).join('')}</div></div>`).join('')
      + `<div class="regla__fila regla__horas" aria-hidden="true"><span></span><div>${marcas.map(m => `<b style="left:${pc(m - h.abre)}">${m / 60 > 12 ? m / 60 - 12 : m / 60}</b>`).join('')}</div></div>`;
  }

  /* ---------- Servicios ---------- */
  function elegir(id) {
    const s = serv(id); if (!s || !s.activo) return;
    const mismo = r.servicio === id; Object.assign(r, { servicio: id, area: s.area, inicio: mismo ? r.inicio : null, sillaHora: null });
    if (r.silla && !L.atiende(negocio.sillas.find(x => x.id === r.silla) || {}, s.area)) r.silla = '';
    r.extras = r.extras.filter(x => (serv(x).areas || []).includes(s.area)); if (s.area !== 'barberia') r.guia = null;
  }
  const estaElegido = id => r.servicio === id;
  const botonElegir = s => `<button type="button" class="elige" data-elige="${s.id}" aria-pressed="${estaElegido(s.id)}">${icono('hex')}<span>${estaElegido(s.id) ? 'Elegido' : 'Elegir'}</span></button>`;
  function pintarArea(area) {
    areaServ = area; document.body.dataset.area = area; const a = C.areas[area], v = $('#cabezalVideo');
    v.poster = `img/v${a.video}.webp`; v.dataset.v = a.video; tocar(v); ojo.observe(v);
    $('#cabezalTitulo').textContent = a.titulo; $('#cabezalTexto').textContent = a.texto;
    $('#ladoFoto').src = `img/${a.lado}.webp`; $('#ladoFoto').alt = `${a.nombre}: ${a.panel.toLowerCase()}`;
    $('#pestanas').innerHTML = Object.entries(C.areas).map(([id, x]) => `<button type="button" role="tab" data-area="${id}" aria-selected="${id === area}" aria-pressed="${id === area}">${icono(x.ico)}<span>${x.nombre}</span></button>`).join('');
    $('#listaServicios').innerHTML = activos(s => s.tipo === 'servicio' && s.area === area && !s.paquete).map((s, i) => `<li class="rv brilla" style="--i:${i}"><div class="lista__t"><h3>${esc(s.nombre)}</h3>${s.dias && s.dias.length ? `<span class="dias-solo">${L.diasTexto(s)}</span>` : ''}<p>${esc(s.detalle)}</p>${C.incluye[s.id] ? `<details><summary>Qué incluye</summary><p>${C.incluye[s.id]}</p></details>` : ''}</div><div class="lista__p"><b>${L.soles(s.precio)}</b><span>${L.durTexto(s.dur)}</span></div>${botonElegir(s)}</li>`).join('');
    $('#listaExtras').innerHTML = activos(s => s.tipo === 'extra' && (!s.areas || s.areas.includes(area))).map(s => `<li><div><h4>${esc(s.nombre)}</h4><p>${esc(s.detalle)}</p></div><b>${s.precio ? L.soles(s.precio) : 'Gratis'}</b></li>`).join('');
    revelar();
  }
  function pintarPaquetes() {
    $('#paquetes').innerHTML = activos(s => s.paquete).map(s => `<article class="paquete brilla rv"><img src="img/${C.fotoPaquete[s.id] || 'salon'}.webp" alt="" loading="lazy"><div><h3>${esc(s.nombre)}</h3><p>${esc(s.detalle)}</p><p class="gris">${C.incluye[s.id] || ''}</p><p class="paquete__p"><b>${L.soles(s.precio)}</b><span>${L.durTexto(s.dur)}</span></p>${botonElegir(s)}</div></article>`).join('');
    $('#previos').innerHTML = C.previos.map(p => `<div class="rv" data-area="${p[0]}"><h3>${icono(C.areas[p[0]].ico)}${p[1]}</h3><ul>${p[2].map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('');
  }
  function repintarElegidos() { $$('[data-elige]').forEach(b => { const si = estaElegido(b.dataset.elige); b.setAttribute('aria-pressed', si); $('span', b).textContent = si ? 'Elegido' : 'Elegir'; }); pintarElegido(); }
  function pintarElegido() {
    const s = r.servicio && serv(r.servicio), z = $('#elegido'); z.hidden = !s || !['servicios', 'estilos'].includes(actual);
    if (s) $('#elegidoTexto').innerHTML = `<b>${esc(s.nombre)}</b><span>${L.durTexto(s.dur)} · ${L.soles(s.precio)}</span>`;
  }

  /* ---------- Estilos ---------- */
  let filtro = '';
  function pintarGaleria() {
    $('#filtros').innerHTML = C.filtros.map(f => `<button type="button" data-f="${f[0]}" aria-pressed="${f[0] === filtro}">${f[1]}</button>`).join('');
    const l = C.galeria.map((g, i) => [g, i]).filter(([g]) => !filtro || g[1] === filtro);
    $('#galeria').innerHTML = l.map(([g, i], k) => `<button type="button" class="foto brilla" data-g="${i}" style="--i:${k % 8}"><img src="img/${g[0]}.webp" alt="${g[2]}" loading="lazy"><span>${g[2]}</span></button>`).join('');
  }
  function abrirFoto(i) {
    const g = C.galeria[i], s = serv(g[4]), v = $('#visor');
    v.innerHTML = `<div class="visor__foto"><img src="img/${g[0]}.webp" alt="${g[2]}"></div><div class="visor__t"><h2>${g[2]}</h2><p>${g[3]}</p>${s && s.activo ? `<p class="visor__s"><b>${esc(s.nombre)}</b><span>${L.durTexto(s.dur)} · ${L.soles(s.precio)}${s.dias && s.dias.length ? ` · ${L.diasTexto(s).toLowerCase()}` : ''}</span></p><button type="button" class="boton" id="visorIr">Quiero algo así</button>` : ''}<div class="visor__n"><button type="button" data-paso="-1">Anterior</button><button type="button" data-paso="1">Siguiente</button><button type="button" data-paso="0">Cerrar</button></div></div>`;
    if (!v.open) v.showModal();
    const lista = C.galeria.map((x, k) => k).filter(k => !filtro || C.galeria[k][1] === filtro);
    $$('[data-paso]', v).forEach(b => b.onclick = () => { const p = Number(b.dataset.paso); if (!p) return v.close(); abrirFoto(lista[(lista.indexOf(i) + p + lista.length) % lista.length]); });
    if ($('#visorIr')) $('#visorIr').onclick = () => { elegir(g[4]); $('#rNota').value = `Como la foto: ${g[2].toLowerCase()}`; v.close(); location.hash = 'reservar'; };
  }
  function pintarRostro(i) {
    $('#rostros').innerHTML = C.rostros.map((f, k) => `<button type="button" role="tab" data-r="${k}" aria-selected="${k === i}"><svg viewBox="0 0 120 152" aria-hidden="true"><path class="halo" d="${f[2]}"/><path d="${f[2]}"/></svg><span>${f[1]}</span></button>`).join('');
    const f = C.rostros[i];
    $('#consejo').innerHTML = `<p class="consejo__f">${f[3]}</p><dl><div><dt>Corte</dt><dd>${f[4]}</dd></div><div><dt>Barba</dt><dd>${f[5]}</dd></div><div><dt>Cabello largo</dt><dd>${f[6]}</dd></div></dl>`;
  }
  function pintarGuia(n) {
    const g = C.guias[n]; $('#guiaNum').textContent = n; $('#guiaMm').textContent = g[0]; $('#guiaTexto').textContent = g[1];
    const im = $('#guiaFoto'); im.src = `img/${g[2]}.webp`; im.alt = `Corte con guía ${n} a los lados`;
  }

  /* ---------- Reservar ---------- */
  function pintarOpciones() {
    if (r.servicio && !(serv(r.servicio) && serv(r.servicio).activo)) r.servicio = null;
    const s = r.servicio && serv(r.servicio);
    $('#opArea').innerHTML = Object.entries(C.areas).map(([id, x]) => `<button type="button" data-area="${id}" aria-pressed="${id === r.area}">${icono(x.ico)}<span>${x.nombre}</span></button>`).join('');
    $('#opServicio').innerHTML = activos(x => x.tipo === 'servicio' && x.area === r.area).map(x => `<button type="button" data-id="${x.id}" class="brilla" aria-pressed="${r.servicio === x.id}"><strong>${esc(x.nombre)}</strong><span>${L.durTexto(x.dur)}${x.dias && x.dias.length ? ` · ${L.diasTexto(x).toLowerCase()}` : ''}</span><b>${L.soles(x.precio)}</b></button>`).join('');
    const ex = activos(x => x.tipo === 'extra' && (!x.areas || x.areas.includes(r.area))); $('#paso2').hidden = !ex.length;
    $('#opExtras').innerHTML = ex.map(x => `<button type="button" data-id="${x.id}" aria-pressed="${r.extras.includes(x.id)}"><strong>${esc(x.nombre)}</strong><b>${x.precio ? '+ ' + L.soles(x.precio) : 'Gratis'}</b></button>`).join('');
    const pu = negocio.sillas.filter(x => x.activa && L.atiende(x, r.area)); $('#pasoPuesto').hidden = pu.length < 2;
    $('#opSilla').innerHTML = [{ id: '', nombre: 'El primero que se libere' }, ...pu].map(x => `<button type="button" data-id="${x.id}" aria-pressed="${r.silla === x.id}">${esc(x.nombre)}</button>`).join('');
    $('#pasoGuia').hidden = r.area !== 'barberia';
    $('#opGuia').innerHTML = [['', 'Que la vea el barbero'], ['0', '0 · piel'], ['1', '1 · 3 mm'], ['2', '2 · 6 mm'], ['3', '3 · 10 mm'], ['4', '4 · 13 mm']].map(g => `<button type="button" data-id="${g[0]}" aria-pressed="${((r.guia && r.guia.lados) || '') === g[0]}">${g[1]}</button>`).join('');
    const abre = f => negocio.horario[L.diaSemana(f)] && L.seDa(s, f), dias = Array.from({ length: L.DIAS_RESERVA }, (_, i) => L.sumarDias(L.hoy(), i));
    if (!r.fecha || !abre(r.fecha)) { r.fecha = dias.find(abre) || L.hoy(); r.inicio = null; }
    $('#pistaDia').textContent = s && s.dias && s.dias.length ? `${s.nombre}: ${L.diasTexto(s).toLowerCase()}.` : ''; $('#pistaDia').hidden = !$('#pistaDia').textContent;
    $('#opDia').innerHTML = dias.map((f, i) => `<button type="button" data-id="${f}" ${abre(f) ? '' : 'disabled'} aria-label="${L.fechaLarga(f)}" aria-pressed="${r.fecha === f}"><span>${i === 0 ? 'hoy' : L.nombreDia(f).slice(0, 3)}</span><b>${Number(f.slice(8))}</b></button>`).join('');
  }
  async function pintarHoras() {
    if (!negocio) return;
    const caja = $('#opHora'), s = r.servicio && serv(r.servicio);
    if (!s) { caja.innerHTML = '<p class="pista">Elige primero un servicio y verás las horas libres.</p>'; r.inicio = null; return pintarBoleta(); }
    const oc = await D.ocupadas(r.fecha), lista = L.horas({ negocio, ocupadas: oc, fecha: r.fecha, silla: r.silla, dur: s.dur, servicio: s });
    // Si nadie tocó el día y ya no quedan horas, se pasa solo al siguiente que tenga
    if (!r.diaTocado && !lista.some(h => h.libre)) { const [l] = await libresDe(s, 1, L.DIAS_RESERVA - 1, L.sumarDias(L.hoy(), 1)); if (l) { r.diaTocado = true; r.fecha = l.fecha; pintarOpciones(); return pintarHoras(); } }
    const sel = lista.find(h => h.inicio === r.inicio && h.libre);
    if (sel) r.sillaHora = sel.silla; else { r.inicio = null; r.sillaHora = null; }
    if (!lista.some(h => h.libre)) caja.innerHTML = '<p class="pista">Ya no quedan horas ese día. Prueba con otro.</p>';
    else caja.innerHTML = [['Mañana', 0, 720], ['Tarde', 720, 1080], ['Noche', 1080, 1440]].map(([n, a, b]) => {
      const l = lista.filter(h => h.inicio >= a && h.inicio < b); if (!l.length) return '';
      return `<h4>${n}</h4><div class="horas">${l.map(h => `<button type="button" data-h="${h.inicio}" ${h.libre ? '' : 'disabled aria-label="' + L.hora(h.inicio) + ', ocupada"'} aria-pressed="${r.inicio === h.inicio}">${L.hora(h.inicio)}</button>`).join('')}</div>`;
    }).join('');
    pintarBoleta();
  }
  const nombreSilla = id => (negocio.sillas.find(s => s.id === id) || {}).nombre || '';
  function pintarBoleta() {
    const s = r.servicio && serv(r.servicio), ex = r.extras.map(serv).filter(Boolean);
    $('#boletaTexto').innerHTML = `<h3>Tu reserva</h3>${s ? `<ul><li><span>${esc(s.nombre)}</span><b>${L.soles(s.precio)}</b></li>${ex.map(e => `<li><span>${esc(e.nombre)}</span><b>${e.precio ? L.soles(e.precio) : 'Gratis'}</b></li>`).join('')}</ul>
      <p class="boleta__cuando">${r.inicio === null ? 'Falta elegir la hora' : `${L.fechaLarga(r.fecha)}<br><strong>${L.hora(r.inicio)} a ${L.hora(r.inicio + s.dur)}</strong><br>${esc(nombreSilla(r.sillaHora))}`}</p>
      <p class="boleta__total"><span>Pagas en el local</span><b>${L.soles(s.precio + ex.reduce((a, e) => a + e.precio, 0))}</b></p>` : '<p class="boleta__cuando">Elige un servicio para empezar.</p>'}`;
  }
  const alTocar = (sel, f) => $(sel).addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; $('#errorReserva').textContent = ''; f(b); });
  const uno = (sel, b) => $$(sel + ' button').forEach(x => x.setAttribute('aria-pressed', x === b));
  function enlazarReserva() {
    alTocar('#opArea', b => { if (r.area === b.dataset.area) return; Object.assign(r, { area: b.dataset.area, servicio: null, extras: [], silla: '', guia: null, inicio: null }); document.body.dataset.area = r.area; pintarOpciones(); pintarHoras(); });
    alTocar('#opServicio', b => { elegir(b.dataset.id); pintarOpciones(); pintarHoras(); });
    alTocar('#opExtras', b => { const id = b.dataset.id, si = !r.extras.includes(id); r.extras = si ? [...r.extras, id] : r.extras.filter(x => x !== id); b.setAttribute('aria-pressed', si); pintarBoleta(); });
    alTocar('#opSilla', b => { r.silla = b.dataset.id; uno('#opSilla', b); pintarHoras(); });
    alTocar('#opDia', b => { r.fecha = b.dataset.id; r.diaTocado = true; uno('#opDia', b); pintarHoras(); });
    alTocar('#opGuia', b => { r.guia = b.dataset.id === '' ? null : { ...(r.guia || { arriba: '', nota: '' }), lados: b.dataset.id }; uno('#opGuia', b); });
    alTocar('#opHora', b => { r.inicio = Number(b.dataset.h); pintarHoras(); });
    $('#formIgual').addEventListener('submit', async e => {
      e.preventDefault(); const tel = $('#iTel').value.replace(/\D/g, ''), di = t => { $('#igualResp').textContent = t; };
      if (!L.telValido(tel)) return di('El celular debe tener 9 dígitos y empezar con 9.');
      const f = await D.tarjeta(tel); if (!f || !f.ultima) return di('Todavía no hay una visita con ese celular. Elige abajo y la próxima ya sale sola.');
      repetir(f, tel); pintarOpciones(); await pintarHoras();
      di(`Listo, ${f.nombre.split(' ')[0]}: ${f.ultima.servicio.nombre.toLowerCase()}${textoGuia(f.ultima.guia) ? ` (${textoGuia(f.ultima.guia)})` : ''}. Solo falta la hora.`);
      $('#opHora').scrollIntoView({ block: 'center', behavior: calma ? 'auto' : 'smooth' });
    });
    $('#formReserva').addEventListener('submit', async e => {
      e.preventDefault();
      const err = (t, foco) => { $('#errorReserva').textContent = t; if (foco) { foco.scrollIntoView({ block: 'center', behavior: calma ? 'auto' : 'smooth' }); if (foco.focus) foco.focus({ preventScroll: true }); } };
      const nombre = $('#rNombre').value.trim(), tel = $('#rTel').value.replace(/\D/g, ''), nota = $('#rNota').value.trim();
      if (!r.servicio) return err('Elige un servicio.', $('#opServicio button'));
      if (r.inicio === null) return err('Elige una hora libre.', $('#opHora button:not(:disabled)') || $('#opDia button:not(:disabled)'));
      if (!nombre) return err('Escribe tu nombre.', $('#rNombre'));
      if (!L.telValido(tel)) return err('El celular debe tener 9 dígitos y empezar con 9.', $('#rTel'));
      const guia = r.guia || nota ? { lados: '', arriba: '', nota: '', ...(r.guia || {}), ...(nota ? { nota } : {}) } : null;
      try {
        const c = await D.reservar({ servicio: r.servicio, extras: r.extras, fecha: r.fecha, inicio: r.inicio, silla: r.sillaHora, guia, nombre, tel });
        listo(c); Object.assign(r, vacio(), { area: r.area, fecha: c.fecha }); $('#rNota').value = ''; $('#igualResp').textContent = ''; pintarOpciones(); repintarElegidos();
      } catch (x) {
        if (x.codigo === 'OCUPADA') { await pintarHoras(); err('Esa hora se acaba de ocupar. Elige otra.', $('#opHora')); }
        else if (x.codigo === 'LIMITE') err('Ya tienes dos citas pendientes. Puedes cancelar una en Mi tarjeta.');
        else if (x.codigo === 'DIA') { pintarOpciones(); await pintarHoras(); err('Ese servicio no se da ese día. Elige otro.', $('#opDia')); }
        else { console.error(x); err('No se pudo guardar la reserva. Inténtalo otra vez.'); }
      }
    });
  }
  function listo(c) {
    const texto = `Hola, soy ${c.cliente.nombre} y reservé en ${negocio.nombre}: ${c.servicio.nombre}${c.extras.length ? ' + ' + c.extras.map(e => e.nombre).join(', ') : ''}, ${L.fechaLarga(c.fecha)} a las ${L.hora(c.inicio)}${c.guia && c.guia.nota ? ` Nota: ${c.guia.nota}.` : ''} Código ${c.codigo}.`;
    const z = $('#zonaListo'); $('#zonaReserva').hidden = true; z.hidden = false;
    z.innerHTML = `<div class="listo"><div class="listo__texto"><h2 tabindex="-1">Tu luz está prendida, <em>${esc(c.cliente.nombre.split(' ')[0])}.</em></h2><p>Tu hora quedó guardada. Envía la confirmación por WhatsApp para que el local la tenga también en su chat.</p>
      <a class="boton" target="_blank" rel="noopener" href="${L.enlaceWa(negocio.whatsapp, texto)}">Enviar por WhatsApp</a>
      <button class="boton boton--linea" type="button" id="aCalendario">Guardar en mi calendario</button></div>
      <div class="ticket" data-area="${c.servicio.area}"><p class="ticket__hora">${L.hora(c.inicio)}</p><p class="ticket__dia">${L.fechaLarga(c.fecha)}</p>
      <dl><div><dt>Servicio</dt><dd>${esc(c.servicio.nombre)}</dd></div>${c.extras.length ? `<div><dt>Además</dt><dd>${c.extras.map(e => esc(e.nombre)).join(', ')}</dd></div>` : ''}<div><dt>Dura</dt><dd>${L.durTexto(c.dur)}</dd></div><div><dt>Puesto</dt><dd>${esc(nombreSilla(c.silla))}</dd></div><div><dt>Total</dt><dd>${L.soles(c.total)}</dd></div><div><dt>Código</dt><dd>${c.codigo}</dd></div></dl></div></div>`;
    $('#aCalendario').onclick = () => {
      const t = m => `${c.fecha.replace(/-/g, '')}T${L.aHHMM(m).replace(':', '')}00`;
      const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Oxone//ES', 'BEGIN:VEVENT', `UID:${c.id}@oxone`, `DTSTAMP:${t(c.inicio)}`, `DTSTART:${t(c.inicio)}`, `DTEND:${t(c.inicio + c.dur)}`, `SUMMARY:${c.servicio.nombre} en ${negocio.nombre}`, `LOCATION:${negocio.lugar.replace(/,/g, '\\,')}`, 'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:Tu cita es en una hora', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'cita-oxone.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    scrollTo({ top: 0, behavior: 'instant' }); $('h2', z).focus({ preventScroll: true });
  }

  /* ---------- Mi tarjeta ---------- */
  const textoGuia = g => !g ? '' : [g.lados !== '' && g.lados !== undefined && `lados ${g.lados}`, g.arriba && `arriba ${g.arriba}`, g.nota].filter(Boolean).join(' · ');
  const panal = (n, meta) => Array.from({ length: meta }, (_, i) => `<i class="${i < n ? 'si' : ''}" style="--i:${i}"><svg viewBox="0 0 100 112"><path d="M50 4 95 30v52L50 108 5 82V30z"/></svg><b>${i + 1}</b></i>`).join('');
  function repetir(f, tel) {
    const u = f.ultima, sv = serv(u.servicio.id);
    if (sv && sv.activo) elegir(sv.id);
    r.silla = negocio.sillas.some(x => x.id === u.silla && x.activa) ? u.silla : ''; r.guia = r.area === 'barberia' ? u.guia : null; r.inicio = null;
    $('#rNota').value = (u.guia && u.guia.nota) || ''; $('#rNombre').value = f.nombre; $('#rTel').value = tel;
  }
  async function verTarjeta(tel) {
    const f = await D.tarjeta(tel), z = $('#zonaTarjeta');
    if (!f) { z.innerHTML = ''; $('#errorTarjeta').textContent = 'No encontramos ese celular. Tu tarjeta se crea sola con tu primera reserva.'; return; }
    $('#errorTarjeta').textContent = '';
    const s = f.sellos, faltan = s.meta - s.enTarjeta, u = f.ultima, p = f.proxima;
    z.innerHTML = `<div class="carnet"><div class="carnet__frente ${s.gratis ? 'llena' : ''}"><div class="carnet__cab"><span class="logo"></span><p>${esc(f.nombre)}</p></div>
      <div class="panal" role="img" aria-label="${s.enTarjeta} de ${s.meta} luces prendidas">${panal(s.enTarjeta, s.meta)}</div>
      <p class="carnet__falta">${s.gratis ? `Tarjeta completa: tienes ${L.soles(negocio.regalo)} de regalo en tu próxima visita.` : `Te ${faltan === 1 ? 'falta 1 visita' : `faltan ${faltan} visitas`} para tus ${L.soles(negocio.regalo)} de regalo.`}</p></div>
      <div class="carnet__lado">
      ${p ? `<div><h3>Tu próxima cita</h3><p><strong>${L.fechaLarga(p.fecha)}, ${L.hora(p.inicio)}</strong><br>${esc(p.servicio.nombre)}, ${esc(nombreSilla(p.silla))}</p><button class="boton boton--linea" type="button" data-cancelar="${p.id}">Cancelar esta cita</button></div>` : ''}
      ${u ? `<div><h3>Tu última visita</h3><p><strong>${esc(u.servicio.nombre)}</strong>, ${L.fechaLarga(u.fecha)}${textoGuia(u.guia) ? `<br>${esc(textoGuia(u.guia))}` : ''}</p>${p ? '' : '<button class="boton" type="button" data-repetir>Igual que la última vez</button>'}</div>` : ''}
      </div></div>
      ${f.visitas ? `<h3 class="sub">Tus visitas</h3><ul class="visitas">${f.citas.filter(c => c.estado === 'atendida').reverse().slice(0, 8).map(c => `<li><span>${L.fechaCorta(c.fecha)}</span><strong>${esc(c.servicio.nombre)}</strong><em>${esc(textoGuia(c.guia))}</em></li>`).join('')}</ul>` : ''}`;
    const bc = $('[data-cancelar]', z), br = $('[data-repetir]', z);
    if (bc) bc.onclick = async () => {
      if (bc.dataset.seguro) { await D.cancelar(bc.dataset.cancelar, tel); return verTarjeta(tel); }
      bc.dataset.seguro = 1; bc.textContent = 'Sí, cancelar y liberar la hora';
    };
    if (br) br.onclick = () => { repetir(f, tel); location.hash = 'reservar'; };
  }

  /* ---------- El local y textos que dependen de los ajustes ---------- */
  function pintarLocal() {
    const hoy = new Date().getDay(), h = negocio.horario[hoy], ab = L.estaAbierto(negocio);
    $('#horario').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => { const x = negocio.horario[d]; return `<tr class="${d === hoy ? 'hoy' : ''}"><th scope="row">${L.DIAS[d]}</th><td>${x ? `${L.hora(x.abre)} a ${L.hora(x.cierra)}` : 'Cerrado'}</td></tr>`; }).join('');
    $('#estadoHoy').innerHTML = `<i class="${ab ? 'si' : ''}"></i>${ab ? `Abierto hasta las ${L.hora(h.cierra)}` : h && L.ahoraMin() < h.abre ? `Abre hoy a las ${L.hora(h.abre)}` : 'Cerrado ahora. Las reservas siguen abiertas'}`;
    const reg = L.soles(negocio.regalo);
    $('#textoMeta').textContent = `Con ${negocio.meta} visitas completas tu tarjeta y ganas ${reg} para usar en lo que quieras: cubre un corte, o una parte del tinte o del masaje. Se activa con tu celular al reservar, sin cartón que perder.`;
    $('#tarjetaMeta').textContent = `Una luz por visita, en cualquiera de las tres áreas. Al juntar ${negocio.meta}, recibes ${reg} de regalo.`;
    $('#textoRegalo').textContent = `Con ${negocio.meta} luces, el local descuenta ${reg} de lo que te hagas ese día. Luego la tarjeta empieza otra vez.`;
    $('#panalDemo').innerHTML = panal(negocio.meta - 1, negocio.meta);
    const wa = $('#tatuajeWa'); wa.href = L.enlaceWa(negocio.whatsapp, `Hola ${negocio.nombre}, quiero cotizar un tatuaje. Mi idea es: `);
  }

  async function cargar() { negocio = await D.negocio(); servicios = await D.servicios(); }
  async function pintarTodo() { pintarAreas(); pintarPaquetes(); if (actual === 'servicios') pintarArea(areaServ); pintarOpciones(); pintarLocal(); await Promise.all([pintarHoras(), pintarLibres(), pintarJueves()]); if (actual === 'inicio') pintarDia(); revelar(); }

  (async function () {
    entrada();
    await cargar(); r.fecha = L.hoy();
    $$('video[data-v]').forEach(v => ojo.observe(v));
    $('#luces').onclick = e => { const b = e.target.closest('button'); if (b) ponerPortada(b.dataset.area); };
    $('#pestanas').onclick = e => { const b = e.target.closest('button'); if (b) { history.replaceState(null, '', '#servicios/' + b.dataset.area); pintarArea(b.dataset.area); } };
    document.addEventListener('click', e => { const b = e.target.closest('[data-elige]'); if (!b) return; if (estaElegido(b.dataset.elige)) Object.assign(r, { servicio: null, inicio: null }); else elegir(b.dataset.elige); repintarElegidos(); });
    $('#elegidoIr').onclick = () => { location.hash = 'reservar'; };
    $('#elegidoQuitar').onclick = () => { Object.assign(r, { servicio: null, inicio: null }); repintarElegidos(); };
    $('#filtros').onclick = e => { const b = e.target.closest('button'); if (b) { filtro = b.dataset.f; pintarGaleria(); } };
    $('#galeria').onclick = e => { const b = e.target.closest('[data-g]'); if (b) abrirFoto(Number(b.dataset.g)); };
    $('#visor').addEventListener('click', e => { if (e.target.id === 'visor') e.target.close(); });
    $('#rostros').onclick = e => { const b = e.target.closest('button'); if (b) pintarRostro(Number(b.dataset.r)); };
    $('#guia').addEventListener('input', e => pintarGuia(Number(e.target.value)));
    $('#cuidados').innerHTML = C.cuidados.map((c, i) => `<details class="rv" ${i ? '' : 'open'}><summary>${c[0]}</summary><p>${c[1]}</p></details>`).join('');
    pintarTonos(); enlazarProbador(); pintarGaleria(); pintarRostro(0); pintarGuia(1); enlazarReserva(); ponerPortada('barberia');
    await pintarTodo();
    $('#formTarjeta').addEventListener('submit', e => {
      e.preventDefault(); const t = $('#tTel').value.replace(/\D/g, '');
      if (!L.telValido(t)) { $('#errorTarjeta').textContent = 'El celular debe tener 9 dígitos y empezar con 9.'; return; }
      verTarjeta(t);
    });
    D.alCambiar(async () => { await cargar(); await pintarTodo(); });
    // El techo solo se dibuja mientras la portada está a la vista
    new IntersectionObserver(es => { es[0].isIntersecting && actual === 'inicio' ? techo.iniciar() : techo.parar(); }).observe($('#portada'));
    addEventListener('hashchange', ruta); ruta();
    $('#anio').textContent = new Date().getFullYear();
  })();
})();
