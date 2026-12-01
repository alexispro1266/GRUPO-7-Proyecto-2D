/**
 * Controlador de la interfaz – Grupo 7 (UTP)
 */

document.addEventListener('DOMContentLoaded', () => {
  PhysicsEngine.init();

  const params = { ...PhysicsEngine.DEFAULTS };
  let metricas = {};
  const $ = (id) => document.getElementById(id);
  const icono = (n) => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const fmtF = (F) => (F >= 1e-4 ? `${(F * 1e6).toFixed(0)}` : F >= 1e-5 ? `${(F * 1e6).toFixed(1)}` : `${(F * 1e6).toFixed(2)}`);

  const charts = new ScienceChartsManager();
  const sim = new MagneticFlotationSimulator('simCanvas', {
    onMetricsUpdate: (m) => { metricas = m; actualizarIndicadores(m); },
  });

  // ------------------------------------------------------------ controles
  const sliders = {
    I: { el: $('sI'), out: $('vI'), leer: (v) => v, txt: (v) => `${v.toFixed(2)} A` },
    d: { el: $('sD'), out: $('vD'), leer: (v) => v / 1000, txt: (v) => `${(v * 1000).toFixed(1)} mm` },
    N: { el: $('sN'), out: $('vN'), leer: (v) => Math.round(v), txt: (v) => `${v} espiras` },
    chi_m: { el: $('sChi'), out: $('vChi'), leer: (v) => v, txt: (v) => v.toFixed(2) },
    r_p: { el: $('sR'), out: $('vR'), leer: (v) => v / 1000, txt: (v) => `${(v * 1000).toFixed(2)} mm` },
    rho_p: { el: $('sRho'), out: $('vRho'), leer: (v) => v, txt: (v) => `${v} kg/m³` },
  };

  function leerControles() {
    for (const [k, s] of Object.entries(sliders)) {
      params[k] = s.leer(parseFloat(s.el.value));
      s.out.textContent = s.txt(params[k]);
    }
    document.querySelectorAll('.esc-btn').forEach((b) => b.classList.toggle('active', b.dataset.esc === params.esc));
    sim.updateParameters({ ...params });
    charts.updateCharts(params);
  }

  Object.values(sliders).forEach((s) => s.el.addEventListener('input', leerControles));
  document.querySelectorAll('.esc-btn').forEach((b) => b.addEventListener('click', () => {
    params.esc = b.dataset.esc;
    leerControles();
  }));

  const VALORES_BASE = { I: 2, d: 10, N: 1000, chi_m: 0.5, r_p: 1, rho_p: 1200 };
  document.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => {
    const pr = b.dataset.preset;
    if (pr === 'base') {
      for (const [k, v] of Object.entries(VALORES_BASE)) sliders[k].el.value = v;
      params.esc = 'B';
    } else {
      sliders.I.el.value = 2;
      sliders.d.el.value = 10;
      params.esc = pr[0];
    }
    leerControles();
    sim.resetParticles();
  }));

  // ------------------------------------------------------------ indicadores
  function actualizarIndicadores(m) {
    $('kpiB').innerHTML = `${(m.B * 1000).toFixed(2)} <span class="text-xs font-normal text-slate-500">mT</span>`;
    $('kpiGrad').textContent = `B·dB/dz = ${m.BgradB.toExponential(2)} T²/m`;
    $('kpiF').innerHTML = `${fmtF(m.F)} <span class="text-xs font-normal text-slate-500">µN</span>`;
    const r = $('kpiRatio');
    r.textContent = `${m.ratio.toFixed(m.ratio < 10 ? 2 : 1)} × peso aparente`;
    r.className = `text-[11px] font-mono font-semibold ${m.captura ? 'text-emerald-700' : 'text-rose-700'}`;
    $('kpiDcap').innerHTML = m.dCaptura > 0
      ? `${(m.dCaptura * 1000).toFixed(1)} <span class="text-xs font-normal text-slate-500">mm</span>`
      : `<span class="text-base">no captura</span>`;
    $('kpiPot').innerHTML = `${m.Pot.toFixed(1)} <span class="text-xs font-normal text-slate-500">W</span>`;
    $('kpiVR').textContent = `V = ${m.V.toFixed(1)} V, R = ${m.R.toFixed(2)} Ω`;
    $('kpiRem').innerHTML = `${m.removalPercent} <span class="text-xs font-normal text-slate-500">%</span>`;
    $('kpiCount').textContent = `${m.collectedCount} / ${m.totalParticles} en la ventana de 120 mm`;

    const badge = $('badgeEstado');
    const dmm = (m.p.d * 1000).toFixed(1);
    badge.className = `badge ${m.captura ? 'ok' : 'no'}`;
    badge.textContent = m.captura ? `Captura a ${dmm} mm (F > peso)` : `No captura a ${dmm} mm (F < peso)`;

    const aviso = $('avisoSat');
    if (m.B_nucleo != null) {
      const txt = `B en el centro del núcleo: ${m.B_nucleo.toFixed(2)} T`;
      if (m.satura) {
        aviso.className = 'mt-2 text-[11px] p-2 rounded bg-amber-50 border border-amber-300 text-amber-800';
        aviso.innerHTML = `${icono('triangle-alert')} ${txt}: supera la saturación del hierro dulce (≈ 1.5 T); el modelo lineal sobreestima la fuerza.`;
      } else {
        aviso.className = 'mt-2 text-[11px] p-2 rounded bg-slate-50 border border-slate-200 text-slate-600';
        aviso.textContent = `${txt} (lejos de la saturación, ≈ 1.5 T: el modelo lineal es válido).`;
      }
    } else {
      aviso.className = 'hidden';
    }
  }

  // ------------------------------------------------------------ validación
  function tablasValidacion() {
    const D = PhysicsEngine.data;
    $('tablaVal1').innerHTML = D.validacion_analitica.map((v) => `<tr>
      <td class="font-bold">${v.I_A.toFixed(1)} A</td>
      <td>${v.B_analitico_mT.toFixed(4)} mT</td><td>${v.B_fem_mT.toFixed(4)} mT</td>
      <td class="text-emerald-700 font-bold">${v.error_B_pct.toFixed(3)} %</td>
      <td>${v.F_analitica_N.toExponential(3)} N</td><td>${v.F_fem_N.toExponential(3)} N</td>
      <td class="text-emerald-700 font-bold">${v.error_F_pct.toFixed(3)} %</td></tr>`).join('');
    $('tablaVal2').innerHTML = D.validacion_femm.map((v) => `<tr>
      <td class="font-bold" style="font-family:Inter,sans-serif">${PhysicsEngine.NOMBRES[v.escenario]}</td>
      <td>${v.d_mm.toFixed(0)} mm</td><td>${v.F_python.toExponential(3)} N</td><td>${v.F_femm.toExponential(3)} N</td>
      <td class="text-emerald-700 font-bold">${v.error_pct.toFixed(2)} %</td></tr>`).join('');
    const errs = D.validacion_femm.map((v) => v.error_pct);
    const media = errs.reduce((a, b) => a + b, 0) / errs.length;
    $('resumenVal').innerHTML = `<strong>Resultado:</strong> frente a la solución analítica el error es menor que 0.1 %; ` +
      `entre los dos programas la diferencia media es ${media.toFixed(1)} % (máxima ${Math.max(...errs).toFixed(1)} %).`;
  }

  // ------------------------------------------------------------ pestañas y botones
  document.querySelectorAll('.tab-btn').forEach((btn) => btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach((c) => c.classList.add('hidden'));
    btn.classList.add('active');
    $(btn.dataset.tab).classList.remove('hidden');
    if (btn.dataset.tab === 'tab-charts') setTimeout(() => charts.resize(), 30);
    if (btn.dataset.tab === 'tab-sim') setTimeout(() => sim.initCanvasSize(), 30);
  }));

  $('btnTogglePlay').addEventListener('click', (e) => {
    e.currentTarget.innerHTML = sim.togglePlay() ? `${icono('pause')} Pausar` : `${icono('play')} Reanudar`;
  });

  // pantalla completa (para proyectar en la sustentación)
  const btnFull = $('btnFull');
  btnFull.addEventListener('click', () => {
    const cont = $('simCanvas').parentElement;
    if (document.fullscreenElement) document.exitFullscreen(); else cont.requestFullscreen();
  });
  document.addEventListener('fullscreenchange', () => {
    btnFull.innerHTML = document.fullscreenElement ? `${icono('minimize')} Salir` : `${icono('maximize')} Pantalla completa`;
  });
  // atajos de teclado: espacio = pausa, R = reiniciar, F = pantalla completa, 1/2/3 = configuración
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (e.code === 'Space') { e.preventDefault(); $('btnTogglePlay').click(); }
    else if (e.key === 'r' || e.key === 'R') sim.resetParticles();
    else if (e.key === 'f' || e.key === 'F') btnFull.click();
    else if (['1', '2', '3'].includes(e.key)) document.querySelectorAll('.esc-btn')[+e.key - 1].click();
  });
  $('btnReset').addEventListener('click', () => sim.resetParticles());
  $('chkHeat').addEventListener('change', (e) => { sim.showHeatmap = e.target.checked; });
  $('chkLines').addEventListener('change', (e) => { sim.showFieldLines = e.target.checked; });
  $('chkZone').addEventListener('change', (e) => { sim.showCaptureZone = e.target.checked; });
  $('selLenta').addEventListener('change', (e) => { sim.camaraLenta = parseInt(e.target.value, 10); });

  $('btnExportCSV').addEventListener('click', () => ExportManager.exportarExcel(params));
  $('btnCaptureCanvas').addEventListener('click', () => ExportManager.downloadCanvasSnapshot($('simCanvas'), metricas));
  document.querySelectorAll('[data-dl]').forEach((b) => b.addEventListener('click', () => charts.downloadChartAsPNG(b.dataset.dl, b.dataset.name)));

  const modal = $('modalIntegrantes');
  $('btnIntegrantes').addEventListener('click', () => modal.classList.remove('hidden'));
  modal.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => modal.classList.add('hidden')));

  // enlaces directos, p. ej. index.html?esc=A&I=3&tab=tab-charts (útil para la exposición)
  const q = new URLSearchParams(location.search);
  if (['A', 'B', 'C'].includes(q.get('esc'))) params.esc = q.get('esc');
  for (const k of ['I', 'd', 'N']) if (q.has(k) && sliders[k]) sliders[k].el.value = q.get(k);

  charts.initCharts(params);
  tablasValidacion();
  leerControles();
  if (q.get('tab') && $(q.get('tab'))) document.querySelector(`.tab-btn[data-tab="${q.get('tab')}"]`).click();
});
