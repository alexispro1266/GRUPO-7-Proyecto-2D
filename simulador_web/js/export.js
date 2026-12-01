/**
 * Exportación: libro de Excel (.xlsx) con formato y captura del simulador (PNG).
 * El .xlsx se arma con ExcelJS (js/vendor/exceljs.min.js), sin internet.
 */

const ExcelStyle = {
  NAVY: 'FF0B2238', TEAL: 'FF1B998B', TEAL_CLARO: 'FFE6F5F3', BORDE: 'FFCBD5E1', ZEBRA: 'FFF8FAFC',
  OK_F: 'FFDCFCE7', OK_T: 'FF166534', NO_F: 'FFFFE4E6', NO_T: 'FF9F1239', GRIS: 'FF475569',
};

const ExportManager = {
  // ====================================================================== Excel
  /** construye el libro; recibe la clase ExcelJS.Workbook (así se puede probar fuera del navegador) */
  construirLibro(ExcelJS, params) {
    const S = ExcelStyle;
    const p = { ...PhysicsEngine.DEFAULTS, ...params };
    const ev = PhysicsEngine.evaluar(p);
    const D = PhysicsEngine.data;
    const NOM = PhysicsEngine.NOMBRES;

    const wb = new ExcelJS.Workbook();
    wb.creator = 'Grupo 7 – UTP';
    wb.title = 'Separador electromagnético de microplásticos';
    wb.created = new Date();

    const borde = { style: 'thin', color: { argb: S.BORDE } };
    const bordes = { top: borde, left: borde, bottom: borde, right: borde };
    const relleno = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });

    /** encabezado común de cada hoja (título, subtítulo y fecha) */
    const cabecera = (ws, titulo, nCols) => {
      const fin = String.fromCharCode(64 + nCols);
      ws.mergeCells(`A1:${fin}1`);
      ws.mergeCells(`A2:${fin}2`);
      ws.mergeCells(`A3:${fin}3`);
      const t = ws.getCell('A1');
      t.value = titulo;
      t.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
      t.fill = relleno(S.NAVY);
      t.alignment = { vertical: 'middle', indent: 1 };
      ws.getRow(1).height = 30;
      const s = ws.getCell('A2');
      s.value = 'Universidad Tecnológica del Perú · Fundamentos de Electromagnetismo (100000S2I4) · Grupo 7';
      s.font = { size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      s.fill = relleno(S.TEAL);
      s.alignment = { vertical: 'middle', indent: 1 };
      ws.getRow(2).height = 18;
      const f = ws.getCell('A3');
      f.value = `Generado el ${new Date().toLocaleString('es-PE')} con el simulador web. Campo magnético calculado por elementos finitos (scikit-fem) y validado con FEMM 4.2.`;
      f.font = { size: 9, italic: true, color: { argb: S.GRIS } };
      f.alignment = { indent: 1 };
      ws.pageSetup = { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0,
        margins: { left: 0.5, right: 0.5, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 } };
      ws.headerFooter = { oddFooter: '&L&8Grupo 7 – UTP&R&8Página &P de &N' };
    };

    /** título de sección */
    const seccion = (ws, fila, texto, nCols) => {
      const c = ws.getCell(fila, 1);
      c.value = texto;
      c.font = { bold: true, size: 11, color: { argb: S.TEAL } };
      for (let j = 1; j <= nCols; j++) ws.getCell(fila, j).border = { bottom: { style: 'medium', color: { argb: S.TEAL } } };
      ws.getRow(fila).height = 20;
      return fila + 1;
    };

    /**
     * tabla con encabezado oscuro, bordes y filas alternadas.
     * filas: arreglo de arreglos (valor o {formula, result}); formatos: numFmt por columna
     */
    const tabla = (ws, fila, encabezados, filas, formatos = [], opc = {}) => {
      const h = ws.getRow(fila);
      encabezados.forEach((txt, j) => {
        const c = h.getCell(j + 1);
        c.value = txt;
        c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
        c.fill = relleno(S.NAVY);
        c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        c.border = bordes;
      });
      h.height = opc.altoEncabezado || 30;
      filas.forEach((vals, i) => {
        const r = ws.getRow(fila + 1 + i);
        vals.forEach((v, j) => {
          const c = r.getCell(j + 1);
          c.value = v;
          c.border = bordes;
          c.font = { size: 10, bold: j === 0 && opc.primeraNegrita !== false };
          if (formatos[j]) c.numFmt = formatos[j];
          c.alignment = { horizontal: j === 0 ? 'left' : (typeof v === 'string' ? 'center' : 'right'), vertical: 'middle', indent: j === 0 ? 1 : 0 };
          if (i % 2 === 1) c.fill = relleno(S.ZEBRA);
        });
        r.height = 17;
      });
      return fila + filas.length + 2;
    };

    /** celda "Sí/No" coloreada con formato condicional (sigue funcionando si se editan los datos) */
    const siNo = (ws, ref) => ws.addConditionalFormatting({
      ref,
      rules: [
        { type: 'containsText', operator: 'containsText', text: 'Sí', priority: 1,
          style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: S.OK_F } }, font: { bold: true, color: { argb: S.OK_T } } } },
        { type: 'containsText', operator: 'containsText', text: 'No', priority: 2,
          style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: S.NO_F } }, font: { bold: true, color: { argb: S.NO_T } } } },
      ],
    });

    // ------------------------------------------------------------------ Hoja 1: Resumen
    const ws1 = wb.addWorksheet('Resumen', { properties: { tabColor: { argb: S.NAVY } } });
    ws1.columns = [{ width: 38 }, { width: 14 }, { width: 16 }, { width: 14 }, { width: 22 }, { width: 14 }];
    cabecera(ws1, 'Separador electromagnético de microplásticos – Resultados de la simulación', 6);

    let f = seccion(ws1, 5, 'PARÁMETROS DE ENTRADA', 6);
    const filaParam = f + 1;
    f = tabla(ws1, f, ['Parámetro', 'Símbolo', 'Valor', 'Unidad'], [
      ['Configuración del electroimán', '–', NOM[p.esc], '–'],
      ['Corriente', 'I', p.I, 'A'],
      ['Número de espiras', 'N', p.N, '–'],
      ['Longitud de la bobina', 'L', D.meta.L * 1000, 'mm'],
      ['Radio interno / externo del bobinado', 'R₁ / R₂', `${D.meta.R_IN * 1000} / ${D.meta.R_OUT * 1000}`, 'mm'],
      ['Susceptibilidad (plástico + Fe₃O₄)', 'χ', p.chi_m, '–'],
      ['Radio de la partícula', 'rₚ', p.r_p * 1000, 'mm'],
      ['Densidad de la partícula', 'ρₚ', p.rho_p, 'kg/m³'],
      ['Densidad del agua', 'ρ_agua', PhysicsEngine.CONST.RHO_W, 'kg/m³'],
      ['Distancia de análisis (bajo la cara)', 'd', p.d * 1000, 'mm'],
    ], [null, null, '0.00', null]);
    for (let i = 0; i < 10; i++) ws1.getCell(filaParam + i, 2).alignment = { horizontal: 'center' };
    // formato propio de cada parámetro (I, N, L, —, χ, rₚ, ρₚ, ρ_agua, d)
    ['0.00', '0', '0', null, '0.00', '0.00', '0', '0', '0.0'].forEach((fm, i) => { if (fm) ws1.getCell(filaParam + 1 + i, 3).numFmt = fm; });

    f = seccion(ws1, f, `RESULTADOS SOBRE EL EJE A d = ${(p.d * 1000).toFixed(1)} mm`, 6);
    const r0 = f + 1;                                         // primera fila de datos
    f = tabla(ws1, f, ['Magnitud', 'Símbolo', 'Valor', 'Unidad'], [
      ['Campo magnético', 'B', ev.B * 1000, 'mT'],
      ['Gradiente del campo', 'dB/dz', ev.gradB, 'T/m'],
      ['Producto B·dB/dz', 'B·dB/dz', ev.BgradB, 'T²/m'],
      ['Umbral de captura μ₀Δρg/χ', '–', ev.umbral, 'T²/m'],
      ['Fuerza magnética', 'F', ev.F * 1e6, 'µN'],
      ['Peso aparente (peso − empuje)', 'Pₐ', ev.P_ap * 1e6, 'µN'],
      ['Relación fuerza / peso', 'F/Pₐ', { formula: `C${r0 + 4}/C${r0 + 5}`, result: ev.ratio }, '–'],
      ['¿Se captura a esta distancia?', '–', { formula: `IF(C${r0 + 6}>=1,"Sí","No")`, result: ev.captura ? 'Sí' : 'No' }, '–'],
      ['Distancia máxima de captura (eje)', 'd_c', ev.dCaptura * 1000, 'mm'],
      ['Resistencia de la bobina', 'R', ev.R, 'Ω'],
      ['Tensión de alimentación', 'V', { formula: `C${filaParam + 1}*C${r0 + 9}`, result: ev.V }, 'V'],
      ['Potencia disipada', 'P = I²R', { formula: `C${filaParam + 1}^2*C${r0 + 9}`, result: ev.Pot }, 'W'],
      ...(ev.B_nucleo != null ? [['B en el centro del núcleo (saturación ≈ 1,5 T)', 'B_núcleo', ev.B_nucleo, 'T']] : []),
    ], [null, null, '0.000'], {});
    // formatos específicos
    const fmt = { 1: '0.000E+00', 2: '0.000E+00', 3: '0.000E+00', 4: '0.00', 5: '0.00', 6: '0.00', 8: '0.0', 9: '0.00', 10: '0.0', 11: '0.0' };
    for (const [k, v] of Object.entries(fmt)) ws1.getCell(r0 + +k, 3).numFmt = v;
    for (let i = 0; i < 13; i++) ws1.getCell(r0 + i, 2).alignment = { horizontal: 'center' };
    siNo(ws1, `C${r0 + 7}`);
    // resaltar la fila de la relación F/peso
    for (let j = 1; j <= 4; j++) ws1.getCell(r0 + 6, j).fill = relleno(S.TEAL_CLARO);

    f = seccion(ws1, f, `COMPARACIÓN DE LAS TRES CONFIGURACIONES (I = ${p.I.toFixed(2)} A, d = ${(p.d * 1000).toFixed(1)} mm)`, 6);
    const c0 = f + 1;
    const filasComp = ['A', 'B', 'C'].map((esc, i) => {
      const e = PhysicsEngine.enEje(p, p.d, esc);
      const dc = PhysicsEngine.distanciaCaptura(p, esc) * 1000;
      return [NOM[esc], e.B * 1000, e.F * 1e6,
        { formula: `C${c0 + i}/$C$${r0 + 5}`, result: e.F / ev.P_ap },
        dc,
        { formula: `IF(D${c0 + i}>=1,"Sí","No")`, result: e.F >= ev.P_ap ? 'Sí' : 'No' }];
    });
    // columnas: A config | B: B (mT) | C: F (µN) | D: F/P | E: d captura | F: ¿captura?
    f = tabla(ws1, f, ['Configuración', 'B (mT)', 'F (µN)', 'F / peso', 'Distancia de captura (mm)', '¿Captura?'],
      filasComp, [null, '0.00', '0.00', '0.00', '0.0', null]);
    siNo(ws1, `F${c0}:F${c0 + 2}`);
    for (let i = 0; i < 3; i++) ws1.getCell(c0 + i, 6).alignment = { horizontal: 'center', vertical: 'middle' };
    ws1.getCell(r0 + 7, 3).alignment = { horizontal: 'center', vertical: 'middle' };
    ws1.getCell(f - 1, 1).value = 'Nota: la distancia de captura es 0 cuando la fuerza no supera el peso en ningún punto del eje.';
    ws1.getCell(f - 1, 1).font = { size: 9, italic: true, color: { argb: S.GRIS } };
    ws1.views = [{ showGridLines: false }];

    // ------------------------------------------------------------------ Hoja 2: F vs distancia
    const ws2 = wb.addWorksheet('Fuerza vs distancia', { properties: { tabColor: { argb: S.TEAL } } });
    ws2.columns = [{ width: 12 }, ...Array(6).fill({ width: 15 }), { width: 16 }];
    cabecera(ws2, `Fuerza magnética vs. distancia bajo la cara (I = ${p.I.toFixed(2)} A, N = ${p.N})`, 8);
    f = seccion(ws2, 5, 'PERFIL SOBRE EL EJE DEL ELECTROIMÁN (verde = la fuerza supera el peso aparente: la partícula sube)', 8);
    const d0 = f + 1;
    const filasD = PhysicsEngine.barridoDistancia(p, 0.002, 0.040, 76).map((r) => {
      const B = (esc) => PhysicsEngine.enEje(p, r.d, esc).B * 1000;
      return [r.d * 1000, B('A'), B('B'), B('C'), r.A * 1e6, r.B * 1e6, r.C * 1e6, ev.P_ap * 1e6];
    });
    f = tabla(ws2, f, ['d (mm)', 'B aire (mT)', 'B hierro (mT)', 'B punta cónica (mT)',
      'F aire (µN)', 'F hierro (µN)', 'F punta cónica (µN)', 'Peso aparente (µN)'],
      filasD, ['0.0', '0.000', '0.000', '0.000', '0.000', '0.000', '0.000', '0.000'], { primeraNegrita: true, altoEncabezado: 34 });
    const d1 = d0 + filasD.length - 1;
    ws2.addConditionalFormatting({
      ref: `E${d0}:G${d1}`,
      rules: [{ type: 'expression', priority: 1, formulae: [`E${d0}>=$H${d0}`],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: S.OK_F } }, font: { color: { argb: S.OK_T } } } }],
    });
    ws2.views = [{ state: 'frozen', ySplit: d0 - 1, showGridLines: false }];

    // ------------------------------------------------------------------ Hoja 3: F vs corriente
    const ws3 = wb.addWorksheet('Fuerza vs corriente', { properties: { tabColor: { argb: 'FFF2A541' } } });
    ws3.columns = [{ width: 11 }, ...Array(4).fill({ width: 16 }), { width: 13 }, { width: 13 }];
    cabecera(ws3, `Fuerza magnética vs. corriente (d = ${(p.d * 1000).toFixed(1)} mm, N = ${p.N})`, 7);
    f = seccion(ws3, 5, 'F crece con I² porque B es proporcional a I (verde = la fuerza supera el peso)', 7);
    const i0 = f + 1;
    const Rb = ev.R;
    const filasI = PhysicsEngine.barridoCorriente(p, 4, 40).map((r, k) => [
      r.I, r.A * 1e6, r.B * 1e6, r.C * 1e6, ev.P_ap * 1e6,
      { formula: `A${i0 + k}*${Rb.toFixed(4)}`, result: r.I * Rb },
      { formula: `A${i0 + k}^2*${Rb.toFixed(4)}`, result: r.I * r.I * Rb },
    ]);
    f = tabla(ws3, f, ['I (A)', 'F aire (µN)', 'F hierro (µN)', 'F punta cónica (µN)', 'Peso aparente (µN)', 'Tensión (V)', 'Potencia (W)'],
      filasI, ['0.00', '0.000', '0.000', '0.000', '0.000', '0.00', '0.00']);
    const i1 = i0 + filasI.length - 1;
    ws3.addConditionalFormatting({
      ref: `B${i0}:D${i1}`,
      rules: [{ type: 'expression', priority: 1, formulae: [`B${i0}>=$E${i0}`],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: S.OK_F } }, font: { color: { argb: S.OK_T } } } }],
    });
    ws3.getCell(f - 1, 1).value = `R de la bobina = ${Rb.toFixed(2)} Ω (FEMM 4.2, alambre AWG 20, escalada con N).`;
    ws3.getCell(f - 1, 1).font = { size: 9, italic: true, color: { argb: S.GRIS } };
    ws3.views = [{ state: 'frozen', ySplit: i0 - 1, showGridLines: false }];

    // ------------------------------------------------------------------ Hoja 4: Validación
    const ws4 = wb.addWorksheet('Validación', { properties: { tabColor: { argb: 'FF16A34A' } } });
    ws4.columns = [{ width: 26 }, { width: 15 }, { width: 15 }, { width: 15 }, { width: 15 }, { width: 15 }, { width: 13 }];
    cabecera(ws4, 'Validación del modelo numérico', 7);
    f = seccion(ws4, 5, 'VALIDACIÓN 1: FEM vs. SOLUCIÓN ANALÍTICA (núcleo de aire, d = 10 mm)', 7);
    const v0 = f + 1;
    f = tabla(ws4, f, ['Corriente', 'B analítico (mT)', 'B FEM (mT)', 'Error B', 'F analítica (µN)', 'F FEM (µN)', 'Error F'],
      D.validacion_analitica.map((v, k) => [
        `${v.I_A.toFixed(1)} A`, v.B_analitico_mT, v.B_fem_mT,
        { formula: `ABS(C${v0 + k}-B${v0 + k})/B${v0 + k}`, result: v.error_B_pct / 100 },
        v.F_analitica_N * 1e6, v.F_fem_N * 1e6,
        { formula: `ABS(F${v0 + k}-E${v0 + k})/E${v0 + k}`, result: v.error_F_pct / 100 },
      ]), [null, '0.0000', '0.0000', '0.000%', '0.0000', '0.0000', '0.000%']);
    f = seccion(ws4, f, 'VALIDACIÓN 2: SIMULACIÓN EN PYTHON (scikit-fem) vs. FEMM 4.2 (I = 2 A)', 7);
    const w0 = f + 1;
    f = tabla(ws4, f, ['Configuración', 'd (mm)', 'F Python (µN)', 'F FEMM (µN)', 'Diferencia'],
      D.validacion_femm.map((v, k) => [
        NOM[v.escenario], v.d_mm, v.F_python * 1e6, v.F_femm * 1e6,
        { formula: `ABS(C${w0 + k}-D${w0 + k})/D${w0 + k}`, result: v.error_pct / 100 },
      ]), [null, '0', '0.000', '0.000', '0.00%']);
    const w1 = w0 + D.validacion_femm.length - 1;
    const fm = ws4.getRow(f - 1);
    fm.getCell(1).value = 'Diferencia media';
    fm.getCell(1).font = { bold: true };
    fm.getCell(5).value = { formula: `AVERAGE(E${w0}:E${w1})`, result: D.validacion_femm.reduce((a, v) => a + v.error_pct, 0) / D.validacion_femm.length / 100 };
    fm.getCell(5).numFmt = '0.00%';
    fm.getCell(5).font = { bold: true, color: { argb: S.OK_T } };
    [1, 5].forEach((j) => { fm.getCell(j).fill = relleno(S.TEAL_CLARO); fm.getCell(j).border = bordes; });
    const nota = ws4.getCell(f + 1, 1);
    nota.value = 'Se usó software libre (Python/scikit-fem y FEMM 4.2) porque el grupo no tiene licencia de COMSOL ni de ANSYS. Ambos resuelven las ecuaciones de Maxwell en forma axisimétrica.';
    nota.font = { size: 9, italic: true, color: { argb: S.GRIS } };
    ws4.views = [{ showGridLines: false }];

    return wb;
  },

  async exportarExcel(params) {
    if (typeof ExcelJS === 'undefined') { alert('No se encontró js/vendor/exceljs.min.js'); return; }
    const p = { ...PhysicsEngine.DEFAULTS, ...params };
    const wb = this.construirLibro(ExcelJS, p);
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Simulacion_Grupo7_${p.esc}_${p.I.toFixed(1)}A.xlsx`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  },

  // ====================================================================== PNG
  downloadCanvasSnapshot(canvas, m = {}) {
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const top = 46 * dpr, bottom = 30 * dpr;
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height + top + bottom;
    const c = out.getContext('2d');
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, out.width, out.height);
    c.scale(dpr, dpr);
    const W = out.width / dpr;
    c.fillStyle = '#0f172a';
    c.font = 'bold 13px Inter, sans-serif';
    c.fillText('Separador electromagnético de microplásticos – simulación', 14, 20);
    c.font = '11px Inter, sans-serif';
    c.fillStyle = '#475569';
    c.fillText('Fundamentos de Electromagnetismo – Grupo 7 | UTP', 14, 36);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(canvas, 0, top);
    c.scale(dpr, dpr);
    const y = (top + canvas.height) / dpr;
    c.fillStyle = '#f1f5f9';
    c.fillRect(0, y, W, 30);
    c.font = 'bold 10px monospace';
    c.fillStyle = '#0369a1';
    if (m.p) {
      c.fillText(`${PhysicsEngine.NOMBRES[m.p.esc]} | I = ${m.p.I.toFixed(2)} A | d = ${(m.p.d * 1000).toFixed(1)} mm | ` +
        `B = ${(m.B * 1000).toFixed(2)} mT | F = ${(m.F * 1e6).toFixed(1)} µN (${m.ratio.toFixed(1)}× peso) | ` +
        `captura ${m.removalPercent} %`, 14, y + 19);
    }
    const a = document.createElement('a');
    a.download = `Simulacion_Grupo7_${Date.now()}.png`;
    a.href = out.toDataURL('image/png');
    a.click();
  },
};

if (typeof window !== 'undefined') window.ExportManager = ExportManager;
if (typeof module !== 'undefined' && module.exports) module.exports = ExportManager;
