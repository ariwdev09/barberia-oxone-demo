/* La luz de Oxone. El local tiene el techo cubierto de tubos en hexágono:
   aquí se dibuja ese techo en perspectiva (portada y carga) y la cortina entre secciones.
   Con "reducir movimiento" no se desplaza nada: solo cambia el brillo. */
(function () {
  'use strict';
  const COLOR = { barberia: [104, 92, 255], salon: [255, 62, 98], spa: [255, 168, 84] };
  const limite = (v, a, b) => Math.max(a, Math.min(b, v));

  /* Aristas de una malla de hexágonos, sin repetir las compartidas */
  function malla(cols, filas) {
    const v = new Map(), e = new Map(), R3 = Math.sqrt(3);
    const punto = (x, y) => { const k = Math.round(x * 100) + ',' + Math.round(y * 100); if (!v.has(k)) v.set(k, { x, y }); return k; };
    for (let f = 0; f < filas; f++) for (let c = -cols; c <= cols; c++) {
      const cx = (c + (f % 2 ? .5 : 0)) * R3, cy = f * 1.5, p = [];
      for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i - 90); p.push(punto(cx + Math.cos(a), cy + Math.sin(a))); }
      for (let i = 0; i < 6; i++) { const a = p[i], b = p[(i + 1) % 6], k = a < b ? a + b : b + a; if (!e.has(k)) e.set(k, { a: v.get(a), b: v.get(b) }); }
    }
    return [...e.values()];
  }

  class Techo {
    constructor(lienzo, { calma = false, encendido = 1, horizonte = .98 } = {}) {
      this.c = lienzo; this.x = lienzo.getContext('2d'); this.calma = calma; this.h = horizonte;
      this.tubos = malla(4, 8).map(t => ({ ...t, luz: encendido, meta: encendido, falla: 0 }));
      this.color = [...COLOR.barberia]; this.colorMeta = this.color; this.raton = null; this.avance = 0; this.vivo = false; this.ultimo = 0; this.t = 0;
      this.medir = this.medir.bind(this); this.paso = this.paso.bind(this);
      addEventListener('resize', this.medir); this.medir();
    }
    medir() {
      const r = this.c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.25 : 1.5);
      this.w = r.width; this.a = r.height; this.c.width = Math.max(1, r.width * d); this.c.height = Math.max(1, r.height * d); this.x.setTransform(d, 0, 0, d, 0, 0);
      if (!this.vivo) this.dibujar();
    }
    area(id) { this.colorMeta = COLOR[id] || COLOR.barberia; if (!this.vivo) { this.color = [...this.colorMeta]; this.dibujar(); } }
    /* Prende los tubos uno por uno, del fondo hacia adelante */
    prender(ms) {
      const n = this.tubos.length, orden = this.tubos.slice().sort((p, q) => (q.a.y - p.a.y) + (Math.random() - .5) * 5);
      orden.forEach((t, i) => { t.luz = 0; t.meta = 0; t.falla = 0; setTimeout(() => { t.meta = 1; t.falla = this.calma ? 0 : .5; }, i / n * ms); });
    }
    mover(px, py) { this.raton = px === null ? null : { x: px, y: py }; }
    iniciar() { if (this.vivo) return; this.vivo = true; this.ultimo = 0; requestAnimationFrame(this.paso); }
    parar() { this.vivo = false; }
    paso(t) {
      if (!this.vivo) return;
      requestAnimationFrame(this.paso);
      if (t - this.ultimo < 32) return;            // 30 cuadros bastan y no calientan el celular
      const dt = Math.min(.1, (t - this.ultimo) / 1000 || .03); this.ultimo = t; this.t = t / 1000;
      for (let i = 0; i < 3; i++) this.color[i] += (this.colorMeta[i] - this.color[i]) * Math.min(1, dt * 3);
      if (!this.calma) this.avance = (this.avance + dt * .11) % 3;
      if (Math.random() < dt * .35) { const u = this.tubos[Math.floor(Math.random() * this.tubos.length)]; if (u.meta === 1 && !this.calma) u.falla = .35; }
      for (const u of this.tubos) { u.falla = Math.max(0, u.falla - dt); u.luz += (u.meta - u.luz) * Math.min(1, dt * (this.calma ? 3 : 9)); }
      const antes = performance.now(); this.dibujar();
      this.costo = (this.costo || 0) * .9 + (performance.now() - antes) * .1;
      if (this.costo > 9) this.simple = true;      // celular modesto: sin el halo más ancho
    }
    dibujar() {
      const { x, w, a } = this; if (!w || !a) return;
      x.clearRect(0, 0, w, a); x.lineCap = 'round'; x.globalCompositeOperation = 'lighter';
      const cx = w / 2, hy = a * this.h, foco = Math.max(w * .62, a * .8), alto = 1.9, [r, g, b] = this.color.map(Math.round);
      const pr = p => { const z = p.y + 1.25 - this.avance; return z < .72 ? null : { x: cx + p.x * foco / z * .72, y: hy - alto * foco / z * .62, z }; };
      const respira = this.vivo ? .93 + Math.sin(this.t * .9) * .07 : 1;
      for (const t of this.tubos) {
        let p = pr(t.a), q = pr(t.b); if (!p || !q) continue;
        if ((p.x < -60 && q.x < -60) || (p.x > w + 60 && q.x > w + 60) || (p.y < -80 && q.y < -80)) continue;
        const z = (p.z + q.z) / 2, lejos = limite(1.25 - z / 12, .18, 1); let l = t.luz * respira * lejos;
        if (t.falla > 0) l *= Math.sin(t.falla * 90) > -.2 ? 1 : .25;
        let cerca = 0;
        if (this.raton) { const mx = (p.x + q.x) / 2 - this.raton.x, my = (p.y + q.y) / 2 - this.raton.y; cerca = Math.max(0, 1 - Math.hypot(mx, my) / 240); }
        const g1 = limite(26 / z, 2.2, 17), linea = (ancho, estilo) => { x.lineWidth = ancho; x.strokeStyle = estilo; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.stroke(); };
        if (!this.simple) linea(g1 * (4.6 + cerca * 3), `rgba(${r},${g},${b},${(.075 + cerca * .1) * l})`);
        linea(g1 * 2.3, `rgba(${r},${g},${b},${(.17 + cerca * .2) * l})`);
        linea(g1 * .62, `rgba(${Math.round(225 + r * .1)},${Math.round(232 + g * .08)},255,${(.86 + cerca * .14) * l})`);
        if (l < .12) { x.globalCompositeOperation = 'source-over'; linea(g1 * .5, 'rgba(126,158,170,.16)'); x.globalCompositeOperation = 'lighter'; }
      }
      x.globalCompositeOperation = 'source-over';
    }
  }

  /* Cortina: las celdas del techo se prenden desde donde tocaste, tapan la pantalla y se apagan */
  function cortina(lienzo, { x: ox, y: oy, area, calma, alTapar, alFinal }) {
    const c = lienzo.getContext('2d'), w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 1.25);
    lienzo.width = w * d; lienzo.height = h * d; c.setTransform(d, 0, 0, d, 0, 0); lienzo.parentElement.hidden = false;
    const R = Math.max(54, Math.max(w, h) / 11), R3 = Math.sqrt(3), celdas = [], [r, g, b] = COLOR[area] || COLOR.salon, lejos = Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy)) + R;
    for (let f = -1; f * R * 1.5 < h + R * 2; f++) for (let k = -1; k * R * R3 < w + R * 2; k++) { const px = (k + (f % 2 ? .5 : 0)) * R * R3, py = f * R * 1.5; celdas.push({ x: px, y: py, d: Math.hypot(px - ox, py - oy) / lejos }); }
    const SUBE = 430, CELDA = 210, QUIETO = 230, BAJA = 430, tapa = SUBE + CELDA, sale = tapa + QUIETO, fin = sale + BAJA + CELDA;
    let t0 = 0, tapado = false, acabado = false;
    const hex = (px, py, rad) => { c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i - 90); c.lineTo(px + Math.cos(a) * rad, py + Math.sin(a) * rad); } c.closePath(); };
    const tapar = () => { if (!tapado) { tapado = true; alTapar(); } };
    const acabar = () => { if (acabado) return; acabado = true; tapar(); lienzo.parentElement.hidden = true; alFinal(); };
    function cuadro(t) {
      if (acabado) return;
      if (!t0) t0 = t; const m = t - t0; c.clearRect(0, 0, w, h);
      if (m >= tapa) tapar();
      if (m >= fin) return acabar();
      for (const o of celdas) {
        const e = m < sale ? limite((m - o.d * SUBE) / CELDA, 0, 1) : 1 - limite((m - sale - o.d * BAJA) / CELDA, 0, 1); if (e <= 0) continue;
        const s = calma ? 1.02 : .55 + e * .47, brillo = m < sale ? Math.sin(limite((m - o.d * SUBE) / (CELDA * 2.2), 0, 1) * Math.PI) : (1 - e) * .8;
        hex(o.x, o.y, R * s); c.fillStyle = `rgba(4,26,33,${e})`; c.fill();
        c.lineWidth = 10; c.strokeStyle = `rgba(${r},${g},${b},${.28 * brillo * e})`; c.stroke();
        c.lineWidth = 2.4; c.strokeStyle = `rgba(234,247,255,${(.12 + brillo * .88) * e})`; c.stroke();
      }
      requestAnimationFrame(cuadro);
    }
    requestAnimationFrame(cuadro);
    setTimeout(acabar, 2600); // por si la pestaña se durmió
  }

  window.Luz = { Techo, cortina, COLOR };
})();
