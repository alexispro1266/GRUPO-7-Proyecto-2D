// Presentación para la sustentación (≈ 20 min, 8 integrantes).
// Ejecutar desde la carpeta del proyecto:  node presentacion/build_ppt.js
const path = require("path");
const fs = require("fs");
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const { applyTheme } = require("C:/Users/GABRIEL/.claude/skills/synced/8bdbc57e-ea0e-4bb1-bd3e-a2b4cc8bb2b9_64abf56c-c615-4406-a3fa-5a6159f9229f/pptx/scripts/apply_theme.js");

const ROOT = path.resolve(__dirname, "..");
const F = (p) => path.join(ROOT, p);
const OUT = F("Presentacion_Separador_Electromagnetico.pptx");

const THEME = {
  name: "Separador electromagnetico",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1A2733", lt1: "FFFFFF", dk2: "0B2238", lt2: "EAF3F4",
    accent1: "1B998B", accent2: "C1272D", accent3: "F2A541", accent4: "7A8B99", accent5: "15707A", accent6: "5E8C31",
    hlink: "15707A", folHlink: "7A8B99",
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.title = "Separador electromagnético de microplásticos";
pres.author = "Grupo 7";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const W = 13.333;

// ---------------- iconos ----------------
async function icon(name, color, size = 256) {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(fa[name], { color: "#" + color, size }));
  const png = await sharp(Buffer.from(svg)).resize(size, size).png().toBuffer();
  return "image/png;base64," + png.toString("base64");
}
// círculo de color con icono blanco (motivo visual de la presentación)
async function iconCircle(slide, name, x, y, d, fill, id) {
  slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { type: "none" }, objectName: `${id}-circulo` });
  const pad = d * 0.25;
  slide.addImage({ data: await icon(name, "FFFFFF"), x: x + pad, y: y + pad, w: d - 2 * pad, h: d - 2 * pad, objectName: `${id}-icono` });
}
function numCircle(slide, n, x, y, d, fill, id) {
  slide.addText(String(n), { x, y, w: d, h: d, shape: pres.shapes.OVAL, fill: { color: fill }, color: C.background1, bold: true, fontSize: 16, align: "center", valign: "middle", margin: 0, isTextBox: true, objectName: id });
}
const sh = () => ({ type: "outer", color: "0B2238", blur: 8, offset: 2, angle: 90, opacity: 0.12 });
function card(slide, x, y, w, h, id, fill = C.background2) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill }, line: { type: "none" }, shadow: sh(), objectName: id });
}
function img(file) { const d = fs.readFileSync(file); return [d.readUInt32BE(16), d.readUInt32BE(20)]; }
function fitImage(slide, file, x, y, maxW, maxH, id) {
  const [iw, ih] = img(file);
  let w = maxW, h = (maxW * ih) / iw;
  if (h > maxH) { h = maxH; w = (maxH * iw) / ih; }
  slide.addImage({ path: file, x: x + (maxW - w) / 2, y: y + (maxH - h) / 2, w, h, objectName: id });
  return { x: x + (maxW - w) / 2, y: y + (maxH - h) / 2, w, h };
}
const sub = (t) => ({ text: t, options: { subscript: true } });
const sup = (t) => ({ text: t, options: { superscript: true } });
const tx = (t) => ({ text: t });

// ---------------- layouts ----------------
const FOOT = "Grupo 7 · Fundamentos de electromagnetismo · UTP";
pres.defineSlideMaster({
  title: "CONTENIDO",
  background: { color: C.background1 },
  objects: [
    { text: { text: FOOT, options: { x: 0.6, y: 7.0, w: 8, h: 0.3, fontSize: 10, color: C.accent4, margin: 0 } } },
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 0.85, fontFace: "Cambria", fontSize: 34, bold: true, color: C.text2, valign: "middle", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 12.2, y: 6.98, w: 0.5, h: 0.32, fontSize: 10, color: C.accent4, align: "right" },
});
pres.defineSlideMaster({
  title: "OSCURO",
  background: { color: C.text2 },
  objects: [
    { text: { text: FOOT, options: { x: 0.6, y: 7.0, w: 8, h: 0.3, fontSize: 10, color: C.accent4, margin: 0 } } },
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 0.85, fontFace: "Cambria", fontSize: 34, bold: true, color: C.background1, valign: "middle", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 12.2, y: 6.98, w: 0.5, h: 0.32, fontSize: 10, color: C.accent4, align: "right" },
});
pres.defineSlideMaster({ title: "PORTADA", background: { color: C.text2 }, objects: [] });

const S = (master, section) => pres.addSlide({ masterName: master, sectionTitle: section });
const title = (s, t) => s.addText(t, { placeholder: "title" });
const body = (s, t, o) => s.addText(t, { fontSize: 15, color: C.text1, valign: "top", margin: 0, isTextBox: true, ...o });

(async () => {
  // =====================================================================
  pres.addSection({ title: "Introducción" });
  // 1. PORTADA ----------------------------------------------------------
  {
    const s = S("PORTADA", "Introducción");
    s.addImage({ path: F("presentacion/hero.png"), x: 7.333, y: 0, w: 6.0, h: 7.5, objectName: "portada-imagen" });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 0.5, w: 2.6, h: 0.62, rectRadius: 0.08, fill: { color: C.background1 }, line: { type: "none" }, objectName: "logo-fondo" });
    s.addImage({ path: F("media/image4.png"), x: 0.72, y: 0.58, w: 2.36, h: 0.47, objectName: "logo-utp" });
    s.addText("PROYECTO FINAL · FUNDAMENTOS DE ELECTROMAGNETISMO", { x: 0.6, y: 1.55, w: 6.4, h: 0.35, fontSize: 12, bold: true, color: C.accent3, charSpacing: 2, margin: 0, isTextBox: true, objectName: "portada-kicker" });
    s.addText("Diseño y simulación de un electroimán que captura microplásticos en agua", { x: 0.6, y: 2.0, w: 6.4, h: 2.0, fontFace: "Cambria", fontSize: 34, bold: true, color: C.background1, valign: "top", margin: 0, isTextBox: true, objectName: "portada-titulo" });
    s.addText("Simulación por elementos finitos en Python y FEMM 4.2", { x: 0.6, y: 4.05, w: 6.4, h: 0.4, fontSize: 16, italic: true, color: C.accent1, margin: 0, isTextBox: true, objectName: "portada-sub" });
    const nombres = ["Cerdan Diaz, Roy", "Espinoza Quijano, Gabriel", "Gonzaga Mautino, Jasselin", "Mamani Arriola, Gabriel", "Morales Vilchez, Nehemias", "Querevalú Temoche, Hammer", "Salas Janampa, Jhasury", "Varillas Sanchez, Milagros"];
    s.addText("GRUPO 7", { x: 0.6, y: 4.75, w: 3, h: 0.3, fontSize: 11, bold: true, color: C.accent4, margin: 0, isTextBox: true, objectName: "portada-grupo" });
    for (let c = 0; c < 2; c++) {
      s.addText(nombres.slice(c * 4, c * 4 + 4).map((n, k) => ({ text: n, options: { breakLine: k < 3 } })), { x: 0.6 + c * 3.25, y: 5.08, w: 3.2, h: 1.15, fontSize: 12, color: C.background1, paraSpaceAfter: 3, valign: "top", margin: 0, isTextBox: true, objectName: `portada-integrantes-${c}` });
    }
    s.addText([{ text: "Docente: ", options: { bold: true } }, { text: "Willians Cristhian Cruz Olano" }], { x: 0.6, y: 6.45, w: 6.4, h: 0.3, fontSize: 12, color: C.accent4, margin: 0, isTextBox: true, objectName: "portada-docente" });
    s.addNotes("Expone: Roy Cerdan.\nBuenos días. Somos el grupo 7 y presentamos el diseño y la simulación de un electroimán que captura microplásticos recubiertos con magnetita. La imagen de la derecha no es decorativa: es el campo magnético real que obtuvimos en nuestra simulación, con las líneas de campo saliendo del núcleo de hierro hacia el agua, donde están las partículas.");
  }

  // 2. PROBLEMA -----------------------------------------------------------
  {
    const s = S("CONTENIDO", "Introducción");
    title(s, "Los microplásticos se escapan de los filtros");
    const items = [
      ["FaWater", "< 5 mm", "Tamaño de un microplástico: persiste y se dispersa en ríos, lagos y océanos", C.accent5],
      ["FaFilter", "Filtros colmatados", "La filtración fina se tapa y la sedimentación es lenta (densidad ≈ agua)", C.accent4],
      ["FaFish", "Cadena trófica", "Los ingieren peces y otras especies y llegan hasta el ser humano", C.accent2],
    ];
    for (let k = 0; k < 3; k++) {
      const x = 0.6 + k * 4.1, y = 1.55;
      card(s, x, y, 3.8, 3.0, `problema-card-${k}`);
      await iconCircle(s, items[k][0], x + 0.3, y + 0.3, 0.8, items[k][3], `problema-${k}`);
      s.addText(items[k][1], { x: x + 0.3, y: y + 1.25, w: 3.2, h: 0.5, fontFace: "Cambria", fontSize: 22, bold: true, color: C.text2, margin: 0, isTextBox: true, objectName: `problema-titulo-${k}` });
      body(s, items[k][2], { x: x + 0.3, y: y + 1.8, w: 3.2, h: 1.1, objectName: `problema-texto-${k}` });
    }
    card(s, 0.6, 4.9, 12.1, 1.75, "propuesta-card", C.text2);
    await iconCircle(s, "FaMagnet", 0.95, 5.27, 1.0, C.accent2, "propuesta");
    s.addText([{ text: "Nuestra propuesta: ", options: { bold: true, color: C.accent3 } }, { text: "recubrir los microplásticos con magnetita (Fe₃O₄) y retirarlos con un electroimán, sin contacto y sin químicos durante la separación." }], { x: 2.25, y: 5.1, w: 10.1, h: 1.35, fontSize: 18, color: C.background1, valign: "middle", margin: 0, isTextBox: true, objectName: "propuesta-texto" });
    s.addNotes("Expone: Roy Cerdan.\nLos microplásticos miden menos de 5 milímetros. Por su tamaño, los filtros finos se tapan, y como su densidad es parecida a la del agua, sedimentan muy lento. Además entran en la cadena alimentaria. Nuestra propuesta usa el electromagnetismo: si las partículas se recubren con magnetita, un electroimán las puede atraer y sacar del agua. La pregunta de ingeniería es: ¿qué tan fuerte y qué tan lejos atrae ese electroimán?");
  }

  // 3. ALCANCES Y LIMITACIONES -------------------------------------------
  {
    const s = S("CONTENIDO", "Introducción");
    title(s, "Alcances y limitaciones");
    const cols = [
      ["Lo que abarcamos", "FaCheck", C.accent1, ["Diseño del electroimán y del separador, con planos y presupuesto", "Simulación de 3 configuraciones de núcleo y 3 corrientes (1–3 A)", "Validación con fórmula analítica y con FEMM 4.2", "Distancia de captura y potencia eléctrica"]],
      ["Lo que no abarcamos", "FaTimes", C.accent2, ["Prototipo físico: el trabajo es solo computacional", "Agua en movimiento, salinidad y otros contaminantes", "Proceso químico del recubrimiento con magnetita", "Costos de implementación a gran escala"]],
    ];
    for (let c = 0; c < 2; c++) {
      const x = 0.6 + c * 6.2;
      card(s, x, 1.5, 5.9, 5.1, `alcance-card-${c}`);
      await iconCircle(s, cols[c][1], x + 0.35, 1.8, 0.7, cols[c][2], `alcance-${c}`);
      s.addText(cols[c][0], { x: x + 1.25, y: 1.8, w: 4.3, h: 0.7, fontFace: "Cambria", fontSize: 22, bold: true, color: C.text2, valign: "middle", margin: 0, isTextBox: true, objectName: `alcance-titulo-${c}` });
      s.addText(cols[c][3].map((t, k) => ({ text: t, options: { bullet: true, breakLine: k < 3 } })), { x: x + 0.4, y: 2.85, w: 5.2, h: 3.6, fontSize: 19, color: C.text1, paraSpaceAfter: 20, valign: "top", margin: 0, isTextBox: true, objectName: `alcance-lista-${c}` });
    }
    s.addNotes("Expone: Gabriel Espinoza.\nEl proyecto es computacional: diseñamos el dispositivo completo, con planos y presupuesto, y lo validamos por simulación. Supusimos agua en reposo y partículas esféricas de 1 mm ya recubiertas con magnetita, con una susceptibilidad efectiva de 0.5. No construimos el prototipo físico ni estudiamos el proceso químico del recubrimiento.");
  }

  // 4. OBJETIVOS ----------------------------------------------------------
  {
    const s = S("CONTENIDO", "Introducción");
    title(s, "Objetivos");
    card(s, 0.6, 1.45, 12.1, 1.15, "obj-general", C.text2);
    await iconCircle(s, "FaBullseye", 0.85, 1.62, 0.8, C.accent2, "obj-general");
    s.addText([{ text: "General: ", options: { bold: true, color: C.accent3 } }, { text: "diseñar y validar por simulación un electroimán con núcleo ferromagnético que capture microplásticos magnetizados en agua." }], { x: 1.9, y: 1.5, w: 10.6, h: 1.05, fontSize: 17, color: C.background1, valign: "middle", margin: 0, isTextBox: true, objectName: "obj-general-texto" });
    const esp = [
      ["Calcular B y la fuerza sobre una partícula de 1 mm (1–3 A, 3 núcleos)", "Medible"],
      ["Determinar la distancia máxima de captura de cada configuración", "Medible"],
      ["Cuantificar la potencia eléctrica y el alcance por vatio", "Medible"],
      ["Valorar viabilidad, escalabilidad y sostenibilidad del diseño", "Cualitativo"],
    ];
    for (let k = 0; k < 4; k++) {
      const x = 0.6 + (k % 2) * 6.2, y = 2.95 + Math.floor(k / 2) * 1.85;
      card(s, x, y, 5.9, 1.6, `obj-${k}`);
      numCircle(s, k + 1, x + 0.3, y + 0.45, 0.7, k === 3 ? C.accent3 : C.accent1, `obj-num-${k}`);
      s.addText(esp[k][0], { x: x + 1.25, y: y + 0.2, w: 4.4, h: 0.9, fontSize: 16, color: C.text1, valign: "middle", margin: 0, isTextBox: true, objectName: `obj-texto-${k}` });
      s.addText(esp[k][1], { x: x + 1.25, y: y + 1.12, w: 2, h: 0.3, fontSize: 11, bold: true, color: k === 3 ? C.accent3 : C.accent5, margin: 0, isTextBox: true, objectName: `obj-tag-${k}` });
    }
    s.addNotes("Expone: Gabriel Espinoza.\nNuestro objetivo general es diseñar y validar por simulación el electroimán. Los tres primeros objetivos específicos son medibles: la fuerza, la distancia de captura y la potencia. El cuarto es cualitativo, como pide la rúbrica: evaluar si el diseño es viable, escalable y sostenible.");
  }

  // 5. ANTECEDENTES -------------------------------------------------------
  {
    const s = S("CONTENIDO", "Introducción");
    title(s, "Antecedentes: la separación magnética funciona");
    const ant = [
      ["2022", "Nomura et al.", "Separaron microplásticos del agua de mar con fuerza de Lorentz e imanes superconductores.", "El electromagnetismo puede mover microplásticos en agua"],
      ["2023", "Zhang et al.", "Filtro de alto gradiente (4–8 T) y Fe₃O₄ adherido al PVC: hasta 100 % de remoción.", "La magnetita funciona; el gradiente es la clave"],
      ["2024", "Gaß et al.", "Nanopartículas de óxido de hierro para plásticos de 100 nm a 100 µm.", "El tamaño de la partícula cambia la eficiencia"],
    ];
    for (let k = 0; k < 3; k++) {
      const x = 0.6 + k * 4.1;
      card(s, x, 1.5, 3.8, 5.1, `ant-card-${k}`);
      s.addText(ant[k][0], { x: x + 0.3, y: 1.7, w: 3.2, h: 0.8, fontFace: "Cambria", fontSize: 44, bold: true, color: C.accent1, margin: 0, isTextBox: true, objectName: `ant-anio-${k}` });
      s.addText(ant[k][1], { x: x + 0.3, y: 2.5, w: 3.2, h: 0.45, fontSize: 18, bold: true, color: C.text2, margin: 0, isTextBox: true, objectName: `ant-autor-${k}` });
      body(s, ant[k][2], { x: x + 0.3, y: 3.05, w: 3.2, h: 1.7, objectName: `ant-texto-${k}` });
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.2, y: 4.95, w: 3.4, h: 1.45, rectRadius: 0.1, fill: { color: C.background1 }, line: { type: "none" }, objectName: `ant-aporte-fondo-${k}` });
      s.addText([{ text: "Aporte: ", options: { bold: true, color: C.accent2 } }, { text: ant[k][3] }], { x: x + 0.35, y: 5.05, w: 3.1, h: 1.25, fontSize: 14, color: C.text1, valign: "middle", margin: 0, isTextBox: true, objectName: `ant-aporte-${k}` });
    }
    s.addNotes("Expone: Jasselin Gonzaga.\nTenemos tres antecedentes de los últimos cinco años. Nomura demostró que el electromagnetismo puede mover microplásticos en agua de mar. Zhang usó magnetita adherida a PVC y un filtro de alto gradiente y logró hasta 100 % de remoción; de ahí tomamos la idea del recubrimiento y la importancia del gradiente. Gaß mostró que el tamaño de la partícula influye, algo que analizamos en la discusión.");
  }

  // =====================================================================
  pres.addSection({ title: "Marco teórico" });
  // 6. FUERZA -------------------------------------------------------------
  {
    const s = S("CONTENIDO", "Marco teórico");
    title(s, "Lo que atrae la partícula es el gradiente del campo");
    card(s, 0.6, 1.5, 6.6, 5.1, "eq-card", C.text2);
    s.addText("Fuerza sobre una partícula magnetizable", { x: 0.95, y: 1.75, w: 6, h: 0.4, fontSize: 14, bold: true, color: C.accent3, margin: 0, isTextBox: true, objectName: "eq-kicker" });
    s.addText([tx("F = (χ"), sub("m"), tx("V / 2μ"), sub("0"), tx(") ∇(B"), sup("2"), tx(")")], { x: 0.95, y: 2.3, w: 6, h: 1.0, fontFace: "Cambria", fontSize: 34, color: C.background1, align: "center", valign: "middle", margin: 0, isTextBox: true, objectName: "eq-fuerza" });
    s.addText("Sobre el eje de la bobina:", { x: 0.95, y: 3.55, w: 6, h: 0.35, fontSize: 14, color: C.accent4, margin: 0, isTextBox: true, objectName: "eq-eje-label" });
    s.addText([tx("F"), sub("z"), tx(" = (χ"), sub("m"), tx("V / μ"), sub("0"), tx(") · B · dB/dz")], { x: 0.95, y: 3.95, w: 6, h: 0.8, fontFace: "Cambria", fontSize: 28, color: C.background1, align: "center", valign: "middle", margin: 0, isTextBox: true, objectName: "eq-fz" });
    s.addText([tx("Campo de un solenoide: B = μ"), sub("0"), tx("nI   ·   Núcleo: B = μ"), sub("0"), tx("μ"), sub("r"), tx("H")], { x: 0.95, y: 5.3, w: 6, h: 0.5, fontSize: 15, color: C.accent1, align: "center", margin: 0, isTextBox: true, objectName: "eq-solenoide" });
    const ideas = [
      ["FaBolt", "Magnetostática", "Corriente continua: no hay inducción (Faraday). Solo campo estático.", C.accent5],
      ["FaChartLine", "Campo no uniforme", "Un campo intenso pero uniforme no ejerce fuerza: importa cómo cambia B.", C.accent2],
      ["FaMagnet", "Núcleo de hierro", "Concentra el flujo magnético y aumenta B y su gradiente fuera de la bobina.", C.accent1],
    ];
    for (let k = 0; k < 3; k++) {
      const y = 1.55 + k * 1.72;
      await iconCircle(s, ideas[k][0], 7.6, y + 0.1, 0.75, ideas[k][3], `idea-${k}`);
      s.addText(ideas[k][1], { x: 8.6, y, w: 4.1, h: 0.45, fontSize: 18, bold: true, color: C.text2, margin: 0, isTextBox: true, objectName: `idea-titulo-${k}` });
      body(s, ideas[k][2], { x: 8.6, y: y + 0.5, w: 4.1, h: 1.0, objectName: `idea-texto-${k}` });
    }
    s.addNotes("Expone: Jasselin Gonzaga.\nEl principio físico es la magnetoforesis. La partícula recubierta adquiere un momento magnético inducido, y la fuerza resultante es proporcional al gradiente de B al cuadrado. El factor un medio aparece porque el momento es inducido. La idea clave: un campo intenso pero uniforme no hace nada; lo que atrae es que el campo cambie con la distancia. Sobre el eje se simplifica a B por dB/dz. Como trabajamos con corriente continua, es magnetostática, no inducción.");
  }

  // 7. CONDICIÓN DE CAPTURA ----------------------------------------------
  {
    const s = S("CONTENIDO", "Marco teórico");
    title(s, "¿Cuándo sube la partícula?");
    card(s, 0.6, 1.5, 7.3, 2.0, "cap-eq1");
    s.addText([tx("F"), sub("z"), tx(" ≥ P"), sub("ap"), tx(" = (ρ"), sub("p"), tx(" − ρ"), sub("w"), tx(") V g")], { x: 0.9, y: 1.7, w: 6.7, h: 0.9, fontFace: "Cambria", fontSize: 30, color: C.text2, align: "center", valign: "middle", margin: 0, isTextBox: true, objectName: "cap-eq1-texto" });
    s.addText("Peso aparente = peso − empuje del agua", { x: 0.9, y: 2.75, w: 6.7, h: 0.4, fontSize: 14, color: C.accent4, align: "center", margin: 0, isTextBox: true, objectName: "cap-eq1-nota" });
    card(s, 0.6, 3.85, 7.3, 2.75, "cap-eq2", C.text2);
    s.addText("El volumen V se cancela:", { x: 0.9, y: 4.05, w: 6.7, h: 0.4, fontSize: 15, bold: true, color: C.accent3, margin: 0, isTextBox: true, objectName: "cap-eq2-kicker" });
    s.addText([tx("B · dB/dz ≥ μ"), sub("0"), tx("(ρ"), sub("p"), tx(" − ρ"), sub("w"), tx(")g / χ"), sub("m")], { x: 0.9, y: 4.55, w: 6.7, h: 0.9, fontFace: "Cambria", fontSize: 30, color: C.background1, align: "center", valign: "middle", margin: 0, isTextBox: true, objectName: "cap-eq2-texto" });
    s.addText("La captura no depende del tamaño de la partícula", { x: 0.9, y: 5.65, w: 6.7, h: 0.6, fontSize: 17, italic: true, color: C.accent1, align: "center", margin: 0, isTextBox: true, objectName: "cap-eq2-nota" });
    s.addText("4.98 × 10⁻³", { x: 8.4, y: 1.9, w: 4.3, h: 1.2, fontFace: "Cambria", fontSize: 54, bold: true, color: C.accent2, align: "center", margin: 0, isTextBox: true, objectName: "cap-stat" });
    s.addText("T²/m: el umbral que el electroimán debe superar", { x: 8.4, y: 3.1, w: 4.3, h: 0.8, fontSize: 16, color: C.text1, align: "center", margin: 0, isTextBox: true, objectName: "cap-stat-label" });
    s.addText("χm = 0.5 · ρp = 1200 kg/m³ · ρw = 998 kg/m³\nPara r = 1 mm: Pap = 8.30 × 10⁻⁶ N", { x: 8.4, y: 4.5, w: 4.3, h: 1.2, fontSize: 14, color: C.accent4, align: "center", margin: 0, isTextBox: true, objectName: "cap-datos" });
    s.addNotes("Expone: Gabriel Mamani.\nPara que la partícula suba, la fuerza magnética tiene que superar su peso aparente, es decir, el peso menos el empuje del agua. Al igualar ambas expresiones, el volumen se cancela: para partículas esféricas, que se capture o no depende solo del producto B por dB/dz, que debe superar 4.98 por diez a la menos tres tesla al cuadrado por metro. El tamaño solo cambia la velocidad con la que llega, como veremos en la discusión.");
  }

  // =====================================================================
  pres.addSection({ title: "Metodología" });
  // 8. DISEÑO DEL ELECTROIMÁN --------------------------------------------
  {
    const s = S("CONTENIDO", "Metodología");
    title(s, "Diseño del electroimán");
    card(s, 0.6, 1.45, 7.6, 5.35, "plano1-fondo", C.background1);
    fitImage(s, F("figuras/plano_01_electroiman.png"), 0.7, 1.55, 7.4, 5.15, "plano1");
    const specs = [["1000", "espiras de alambre AWG 20 (≈ 126 m)"], ["Ø 30 mm", "núcleo de acero SAE 1020 (hierro dulce)"], ["100 mm", "longitud del bobinado, en un carrete impreso en 3D"], ["4.2 Ω", "resistencia de la bobina (FEMM: 4.18 Ω)"]];
    for (let k = 0; k < 4; k++) {
      const y = 1.45 + k * 1.37;
      card(s, 8.55, y, 4.15, 1.17, `spec-${k}`);
      s.addText(specs[k][0], { x: 8.8, y: y + 0.1, w: 3.7, h: 0.55, fontFace: "Cambria", fontSize: 26, bold: true, color: C.accent2, margin: 0, isTextBox: true, objectName: `spec-valor-${k}` });
      s.addText(specs[k][1], { x: 8.8, y: y + 0.65, w: 3.7, h: 0.45, fontSize: 13, color: C.text1, margin: 0, isTextBox: true, objectName: `spec-texto-${k}` });
    }
    s.addNotes("Expone: Gabriel Mamani.\nEste es el plano del electroimán, a escala 1:1 en el PDF original. Tiene un núcleo de acero SAE 1020 de 30 mm, un carrete impreso en 3D y 1000 espiras de alambre AWG 20, unos 126 metros. La resistencia calculada es 4.2 ohmios, y FEMM nos dio 4.18, lo que confirma el cálculo. Trabaja con 1 a 3 amperios de corriente continua.");
  }

  // 9. CONJUNTO Y FUNCIONAMIENTO -----------------------------------------
  {
    const s = S("CONTENIDO", "Metodología");
    title(s, "Cómo funciona el separador");
    card(s, 0.6, 1.45, 7.6, 5.35, "plano2-fondo", C.background1);
    fitImage(s, F("figuras/plano_02_conjunto.png"), 0.7, 1.55, 7.4, 5.15, "plano2");
    const pasos = [["FaPlug", "Energizar", "Con 2 A, las partículas suben hacia la cara del núcleo desde hasta 33 mm de profundidad."], ["FaArrowsAltH", "Trasladar", "El brazo de aluminio lleva el electroimán sobre la bandeja colectora."], ["FaPowerOff", "Liberar", "Al cortar la corriente, el campo desaparece y las partículas caen a la bandeja."]];
    for (let k = 0; k < 3; k++) {
      const y = 1.5 + k * 1.8;
      await iconCircle(s, pasos[k][0], 8.55, y + 0.1, 0.8, [C.accent1, C.accent5, C.accent2][k], `paso-${k}`);
      s.addText(`${k + 1}. ${pasos[k][1]}`, { x: 9.55, y, w: 3.2, h: 0.45, fontSize: 19, bold: true, color: C.text2, margin: 0, isTextBox: true, objectName: `paso-titulo-${k}` });
      body(s, pasos[k][2], { x: 9.55, y: y + 0.5, w: 3.2, h: 1.2, objectName: `paso-texto-${k}` });
    }
    s.addNotes("Expone: Nehemias Morales.\nEl conjunto tiene un canal de acrílico con el agua y las partículas, el electroimán montado en un brazo y una bandeja colectora. Funciona en tres pasos: se energiza la bobina y las partículas suben hasta la cara del núcleo; el brazo se desplaza sobre la bandeja; y al cortar la corriente las partículas caen. La profundidad del agua, 25 mm, es menor que el alcance de captura a 2 A.");
  }

  // 10. METODOLOGÍA -------------------------------------------------------
  {
    const s = S("CONTENIDO", "Metodología");
    title(s, "Simulamos sin COMSOL, con software libre");
    const flujo = [["FaSquareRootAlt", "Modelo analítico", "Biot–Savart para el núcleo de aire"], ["FaLaptopCode", "FEM en Python", "scikit-fem, 2D axisimétrico, elementos de 2.º orden"], ["FaDesktop", "FEMM 4.2", "Mismo modelo en un segundo software"], ["FaCheckDouble", "Validación", "Analítico vs FEM vs FEMM y convergencia de malla"], ["FaRuler", "Resultados", "Fuerza, distancia de captura y potencia"]];
    for (let k = 0; k < 5; k++) {
      const x = 0.6 + k * 2.47;
      card(s, x, 1.55, 2.2, 3.0, `flujo-${k}`);
      await iconCircle(s, flujo[k][0], x + 0.7, 1.8, 0.8, k === 4 ? C.accent2 : C.accent1, `flujo-${k}`);
      s.addText(flujo[k][1], { x: x + 0.15, y: 2.75, w: 1.9, h: 0.5, fontSize: 16, bold: true, color: C.text2, align: "center", margin: 0, isTextBox: true, objectName: `flujo-titulo-${k}` });
      s.addText(flujo[k][2], { x: x + 0.15, y: 3.3, w: 1.9, h: 1.1, fontSize: 13, color: C.text1, align: "center", valign: "top", margin: 0, isTextBox: true, objectName: `flujo-texto-${k}` });
      if (k < 4) s.addText("›", { x: x + 2.2, y: 2.6, w: 0.27, h: 0.6, fontSize: 28, bold: true, color: C.accent4, align: "center", valign: "middle", margin: 0, isTextBox: true, objectName: `flujo-flecha-${k}` });
    }
    s.addText("3 configuraciones × 3 corrientes (1, 2 y 3 A) = 9 simulaciones en cada software", { x: 0.6, y: 4.85, w: 12.1, h: 0.4, fontSize: 16, bold: true, color: C.text2, margin: 0, isTextBox: true, objectName: "conf-titulo" });
    const conf = [["A", "Núcleo de aire", C.accent4], ["B", "Núcleo de hierro cilíndrico", C.accent5], ["C", "Hierro con punta cónica", C.accent2]];
    for (let k = 0; k < 3; k++) {
      const x = 0.6 + k * 4.1;
      card(s, x, 5.4, 3.8, 1.2, `conf-${k}`);
      numCircle(s, conf[k][0], x + 0.25, 5.65, 0.7, conf[k][2], `conf-letra-${k}`);
      s.addText(conf[k][1], { x: x + 1.15, y: 5.5, w: 2.5, h: 1.0, fontSize: 16, color: C.text1, valign: "middle", margin: 0, isTextBox: true, objectName: `conf-texto-${k}` });
    }
    s.addNotes("Expone: Nehemias Morales.\nNo teníamos acceso a COMSOL, así que usamos el mismo método, elementos finitos, con software libre. Primero el modelo analítico como referencia. Luego programamos la simulación en Python con scikit-fem, en 2D axisimétrico, resolviendo la ecuación de Ampère. Después reprodujimos todo en FEMM 4.2, un software de elementos finitos reconocido, para verificar. Simulamos tres configuraciones de núcleo con tres corrientes cada una.");
  }

  // =====================================================================
  pres.addSection({ title: "Resultados" });
  // 11. VALIDACIÓN --------------------------------------------------------
  {
    const s = S("CONTENIDO", "Resultados");
    title(s, "El modelo es confiable: tres validaciones");
    card(s, 0.6, 1.45, 7.6, 5.35, "val-fondo", C.background1);
    fitImage(s, F("figuras/fig_validacion.png"), 0.7, 1.6, 7.4, 4.6, "val-figura");
    s.addText("Campo en el eje, núcleo de aire, I = 3 A", { x: 0.7, y: 6.3, w: 7.4, h: 0.35, fontSize: 11, italic: true, color: C.accent4, align: "center", margin: 0, isTextBox: true, objectName: "val-caption" });
    const st = [["0.05 %", "FEM vs. fórmula analítica (fuerza)"], ["1.0 %", "FEMM vs. FEM, promedio en 63 puntos"], ["0.17 %", "Cambio de la fuerza al refinar la malla"]];
    for (let k = 0; k < 3; k++) {
      const y = 1.45 + k * 1.83;
      card(s, 8.55, y, 4.15, 1.6, `val-stat-${k}`);
      s.addText(st[k][0], { x: 8.75, y: y + 0.12, w: 3.75, h: 0.85, fontFace: "Cambria", fontSize: 40, bold: true, color: C.accent1, margin: 0, isTextBox: true, objectName: `val-num-${k}` });
      s.addText(st[k][1], { x: 8.75, y: y + 0.98, w: 3.75, h: 0.5, fontSize: 14, color: C.text1, margin: 0, isTextBox: true, objectName: `val-texto-${k}` });
    }
    s.addNotes("Expone: Hammer Querevalú.\nAntes de confiar en los resultados, validamos el modelo de tres formas. Con el núcleo de aire, la simulación coincide con la fórmula analítica con un error de 0.05 % en la fuerza; en la gráfica, la curva y los círculos se superponen. FEMM, que es otro programa con otro solucionador, da en promedio 1 % de diferencia en los 63 puntos. Y al refinar la malla la fuerza solo cambia 0.17 %, o sea que el resultado ya convergió.");
  }

  // 12. MAPAS DE CAMPO ---------------------------------------------------
  {
    const s = S("CONTENIDO", "Resultados");
    title(s, "El núcleo de hierro proyecta el campo hacia el agua");
    fitImage(s, F("figuras/fig_mapas_campo.png"), 0.6, 1.35, 8.6, 5.3, "mapas");
    card(s, 9.55, 1.6, 3.15, 2.4, "mapas-stat", C.text2);
    s.addText("×5.4", { x: 9.75, y: 1.75, w: 2.75, h: 1.0, fontFace: "Cambria", fontSize: 54, bold: true, color: C.accent3, align: "center", margin: 0, isTextBox: true, objectName: "mapas-num" });
    s.addText("B a 10 mm: de 10.1 mT (aire) a 54.5 mT (hierro), con 3 A", { x: 9.75, y: 2.8, w: 2.75, h: 1.05, fontSize: 14, color: C.background1, align: "center", margin: 0, isTextBox: true, objectName: "mapas-num-texto" });
    body(s, "La ganancia es mucho menor que μr = 1000 porque el núcleo es abierto (campo de desmagnetización, L/D = 3.3).", { x: 9.55, y: 4.3, w: 3.15, h: 1.6, fontSize: 14, objectName: "mapas-nota" });
    s.addText("Líneas blancas: líneas de campo. Punto rojo: partícula a 10 mm.", { x: 0.6, y: 6.6, w: 8.6, h: 0.3, fontSize: 11, italic: true, color: C.accent4, margin: 0, isTextBox: true, objectName: "mapas-caption" });
    s.addNotes("Expone: Hammer Querevalú.\nEstos son los mapas de campo de las tres configuraciones a 3 A. En el núcleo de aire, el campo se reparte dentro de la bobina. Con hierro, las líneas se concentran en el núcleo y salen por la cara inferior hacia el agua. A 10 mm de la cara, el campo pasa de 10 a 54 militesla: 5.4 veces más. No son 1000 veces, como la permeabilidad del hierro, porque el núcleo es abierto y aparece el campo de desmagnetización.");
  }

  // 13. FUERZA VS CORRIENTE (gráfico nativo) -----------------------------
  {
    const s = S("CONTENIDO", "Resultados");
    title(s, "Con núcleo de hierro, la fuerza se multiplica por 24");
    const labels = ["1 A", "2 A", "3 A"];
    const data = [
      { name: "A: Núcleo de aire", labels, values: [1.245e-6, 4.979e-6, 1.120e-5] },
      { name: "B: Núcleo de hierro", labels, values: [2.944e-5, 1.178e-4, 2.649e-4] },
      { name: "C: Hierro con punta cónica", labels, values: [3.985e-5, 1.594e-4, 3.586e-4] },
      { name: "Peso aparente", labels, values: [8.30e-6, 8.30e-6, 8.30e-6] },
    ];
    s.addChart(pres.charts.LINE, data, {
      x: 0.6, y: 1.4, w: 8.4, h: 5.3, objectName: "chart-fuerza-corriente",
      chartColors: [HEX.accent4, HEX.accent5, HEX.accent2, HEX.dk1], lineSize: 3, lineDataSymbol: "circle", lineDataSymbolSize: 9,
      valAxisLogScaleBase: 10, valAxisMinVal: 1e-6, valAxisMaxVal: 1e-3, valAxisLabelFormatCode: "0.0E+0",
      valAxisTitle: "Fuerza a 10 mm (N)", showValAxisTitle: true, valAxisTitleFontSize: 12, valAxisTitleColor: HEX.accent4, valAxisTitleFontFace: "+mn-lt",
      catAxisLabelColor: HEX.accent4, valAxisLabelColor: HEX.accent4, catAxisLabelFontSize: 12, valAxisLabelFontSize: 11, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt",
      valGridLine: { color: "DDE5EA", size: 0.75 }, catGridLine: { style: "none" },
      showLegend: true, legendPos: "b", legendFontSize: 12, legendFontFace: "+mn-lt", legendColor: HEX.dk1,
      showTitle: true, title: "Fuerza magnética a 10 mm vs. corriente (escala log)", titleFontSize: 14, titleColor: HEX.dk2, titleFontFace: "+mn-lt",
    });
    const st = [["F ∝ I²", "B y dB/dz crecen con I: duplicar la corriente cuadruplica la fuerza", C.accent1], ["×24", "Núcleo de hierro vs. núcleo de aire (3 A, 10 mm)", C.accent5], ["×32", "Punta cónica vs. núcleo de aire", C.accent2]];
    for (let k = 0; k < 3; k++) {
      const y = 1.45 + k * 1.8;
      card(s, 9.35, y, 3.35, 1.6, `fc-stat-${k}`);
      s.addText(st[k][0], { x: 9.55, y: y + 0.12, w: 2.95, h: 0.7, fontFace: "Cambria", fontSize: 32, bold: true, color: st[k][2], margin: 0, isTextBox: true, objectName: `fc-num-${k}` });
      s.addText(st[k][1], { x: 9.55, y: y + 0.82, w: 2.95, h: 0.7, fontSize: 13, color: C.text1, margin: 0, isTextBox: true, objectName: `fc-texto-${k}` });
    }
    s.addNotes("Expone: Jhasury Salas.\nEsta gráfica está en escala logarítmica. La línea negra es el peso aparente de la partícula: arriba de ella, la partícula sube. Con núcleo de aire, a 10 mm solo se supera el peso con 3 A. Con núcleo de hierro, incluso 1 A supera el peso 3.5 veces. La fuerza crece con el cuadrado de la corriente y, a igual corriente, el núcleo de hierro la multiplica por 24 y la punta cónica por 32.");
  }

  // 14. FUERZA VS DISTANCIA ----------------------------------------------
  {
    const s = S("CONTENIDO", "Resultados");
    title(s, "Alcance contra fuerza: la forma del núcleo importa");
    card(s, 0.6, 1.45, 7.6, 5.35, "fd-fondo", C.background1);
    fitImage(s, F("figuras/fig_fuerza_vs_distancia.png"), 0.7, 1.55, 7.4, 4.75, "fd-figura");
    s.addText("I = 3 A · el cruce con la línea discontinua es la distancia de captura", { x: 0.7, y: 6.35, w: 7.4, h: 0.35, fontSize: 11, italic: true, color: C.accent4, align: "center", margin: 0, isTextBox: true, objectName: "fd-caption" });
    const ins = [["Núcleo cilíndrico (B)", "Cara plana y ancha: el campo es casi uniforme junto a ella y la fuerza es máxima a ≈ 7 mm. Es el de mayor alcance: 40.6 mm.", C.accent5], ["Punta cónica (C)", "Concentra el flujo: a 2.5 mm, la fuerza es 8 veces la del núcleo cilíndrico. Pero el campo decae más rápido: 35.7 mm de alcance.", C.accent2]];
    for (let k = 0; k < 2; k++) {
      const y = 1.45 + k * 2.75;
      card(s, 8.55, y, 4.15, 2.5, `fd-card-${k}`);
      numCircle(s, k === 0 ? "B" : "C", 8.8, y + 0.25, 0.6, ins[k][2], `fd-letra-${k}`);
      s.addText(ins[k][0], { x: 9.55, y: y + 0.25, w: 3.0, h: 0.6, fontSize: 17, bold: true, color: C.text2, valign: "middle", margin: 0, isTextBox: true, objectName: `fd-titulo-${k}` });
      body(s, ins[k][1], { x: 8.8, y: y + 1.0, w: 3.7, h: 1.4, fontSize: 14, objectName: `fd-texto-${k}` });
    }
    s.addNotes("Expone: Jhasury Salas.\nAquí vemos la fuerza en función de la distancia. Un resultado interesante: con el núcleo cilíndrico, la fuerza no es máxima pegada a la cara sino a unos 7 mm, porque junto a una cara plana y ancha el campo es casi uniforme. La punta cónica concentra el flujo y da 8 veces más fuerza muy cerca, pero su campo cae más rápido. Entonces hay un compromiso: el cilindro alcanza más lejos y el cono retiene mejor.");
  }

  // 15. CAPTURA Y ENERGÍA (gráfico nativo) --------------------------------
  {
    const s = S("CONTENIDO", "Resultados");
    title(s, "1 A con hierro alcanza más que 3 A sin hierro");
    const labels = ["1 A (4.2 W)", "2 A (16.7 W)", "3 A (37.6 W)"];
    s.addChart(pres.charts.BAR, [
      { name: "A: Núcleo de aire", labels, values: [0, 5.7, 12.3] },
      { name: "B: Núcleo de hierro", labels, values: [21.5, 33.0, 40.6] },
      { name: "C: Punta cónica", labels, values: [18.5, 28.5, 35.7] },
    ], {
      x: 0.6, y: 1.4, w: 7.9, h: 5.3, barDir: "col", barGrouping: "clustered", barGapWidthPct: 60, objectName: "chart-captura",
      chartColors: [HEX.accent4, HEX.accent5, HEX.accent2],
      showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 11, dataLabelColor: HEX.dk1, dataLabelFontFace: "+mn-lt", dataLabelFormatCode: "0.0",
      valAxisMinVal: 0, valAxisMaxVal: 45, valAxisTitle: "Distancia de captura (mm)", showValAxisTitle: true, valAxisTitleFontSize: 12, valAxisTitleColor: HEX.accent4, valAxisTitleFontFace: "+mn-lt",
      catAxisLabelColor: HEX.accent4, valAxisLabelColor: HEX.accent4, catAxisLabelFontSize: 12, valAxisLabelFontSize: 11, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt",
      valGridLine: { color: "DDE5EA", size: 0.75 }, catGridLine: { style: "none" },
      showLegend: true, legendPos: "b", legendFontSize: 12, legendFontFace: "+mn-lt", legendColor: HEX.dk1,
      showTitle: true, title: "Distancia máxima de captura de una partícula de 1 mm (0 = no captura)", titleFontSize: 14, titleColor: HEX.dk2, titleFontFace: "+mn-lt",
    });
    card(s, 8.9, 1.45, 3.8, 2.65, "ce-card-1", C.text2);
    s.addText("9× menos potencia", { x: 9.1, y: 1.6, w: 3.4, h: 0.65, fontFace: "Cambria", fontSize: 26, bold: true, color: C.accent3, margin: 0, isTextBox: true, objectName: "ce-num" });
    s.addText("Hierro a 1 A (4.2 W): 21.5 mm de alcance. Aire a 3 A (37.6 W): solo 12.3 mm.", { x: 9.1, y: 2.3, w: 3.4, h: 1.65, fontSize: 15, color: C.background1, margin: 0, isTextBox: true, objectName: "ce-texto" });
    card(s, 8.9, 4.35, 3.8, 2.35, "ce-card-2");
    s.addText("Recomendado", { x: 9.1, y: 4.5, w: 3.4, h: 0.4, fontSize: 13, bold: true, color: C.accent2, margin: 0, isTextBox: true, objectName: "ce-rec-kicker" });
    s.addText("Núcleo de hierro a 2 A: 33 mm de alcance con 16.7 W, para canales de hasta 3 cm de profundidad.", { x: 9.1, y: 4.95, w: 3.4, h: 1.6, fontSize: 15, color: C.text1, margin: 0, isTextBox: true, objectName: "ce-rec-texto" });
    s.addNotes("Expone: Jhasury Salas.\nEsta es la distancia de captura: hasta qué profundidad el electroimán logra levantar la partícula. Sin núcleo, con 1 A no captura nada. Lo más importante: el núcleo de hierro con 1 A, que consume 4.2 vatios, alcanza 21.5 mm, más que el núcleo de aire con 3 A y 37.6 vatios. Es decir, la eficiencia viene de la geometría, no de subir la corriente, porque fuerza y potencia crecen ambas con I al cuadrado. Recomendamos núcleo de hierro a 2 A.");
  }

  // 16. DISCUSIÓN ---------------------------------------------------------
  {
    const s = S("CONTENIDO", "Resultados");
    title(s, "Discusión: el tamaño decide cuánto tarda la captura");
    s.addText("Tiempo para recorrer 10 mm (núcleo de hierro, 2 A)", { x: 0.6, y: 1.5, w: 7.4, h: 0.4, fontSize: 16, bold: true, color: C.text2, margin: 0, isTextBox: true, objectName: "disc-sub" });
    const filas = [["50 µm", "0.7 s", 0.06, C.accent1], ["5 µm", "69 s", 0.35, C.accent3], ["0.5 µm", "1.9 h", 1.0, C.accent2]];
    for (let k = 0; k < 3; k++) {
      const y = 2.15 + k * 1.3;
      s.addText(filas[k][0], { x: 0.6, y, w: 1.4, h: 0.9, fontFace: "Cambria", fontSize: 22, bold: true, color: C.text2, valign: "middle", margin: 0, isTextBox: true, objectName: `disc-radio-${k}` });
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 2.1, y: y + 0.2, w: 4.6, h: 0.5, rectRadius: 0.08, fill: { color: C.background2 }, line: { type: "none" }, objectName: `disc-barra-fondo-${k}` });
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 2.1, y: y + 0.2, w: Math.max(0.3, 4.6 * filas[k][2]), h: 0.5, rectRadius: 0.08, fill: { color: filas[k][3] }, line: { type: "none" }, objectName: `disc-barra-${k}` });
      s.addText(filas[k][1], { x: 6.85, y, w: 1.2, h: 0.9, fontSize: 20, bold: true, color: filas[k][3], valign: "middle", margin: 0, isTextBox: true, objectName: `disc-tiempo-${k}` });
    }
    body(s, "Velocidad de Stokes ∝ r²: la partícula se captura igual, pero las más finas tardan mucho más. Coincide con Gaß et al. (2024).", { x: 0.6, y: 6.0, w: 7.4, h: 0.75, fontSize: 14, objectName: "disc-nota" });
    card(s, 8.55, 1.5, 4.15, 5.2, "disc-card");
    await iconCircle(s, "FaBalanceScale", 8.85, 1.8, 0.8, C.accent5, "disc");
    s.addText("vs. Zhang et al. (2023)", { x: 9.85, y: 1.8, w: 2.7, h: 0.8, fontSize: 17, bold: true, color: C.text2, valign: "middle", margin: 0, isTextBox: true, objectName: "disc-card-titulo" });
    s.addText([{ text: "4–8 T", options: { bold: true, color: C.accent2, breakLine: true } }, { text: "en su filtro de alto gradiente", options: { breakLine: true } }, { text: " ", options: { breakLine: true } }, { text: "18–55 mT", options: { bold: true, color: C.accent5, breakLine: true } }, { text: "en nuestro diseño a 10 mm", options: { breakLine: true } }, { text: " ", options: { breakLine: true } }, { text: "Nos alcanza porque la captura depende de B·dB/dz, no de B. Para partículas finas o agua en movimiento, sí se necesita su gradiente mucho mayor." }], { x: 8.85, y: 2.85, w: 3.6, h: 3.7, fontSize: 15, color: C.text1, valign: "top", margin: 0, isTextBox: true, objectName: "disc-card-texto" });
    s.addNotes("Expone: Milagros Varillas.\nVimos que capturar o no, no depende del tamaño. Pero la velocidad con la que llega la partícula sí depende del radio al cuadrado: una de 50 micras tarda menos de un segundo en recorrer 10 mm, una de 5 micras más de un minuto y una de media micra casi dos horas. Eso coincide con Gaß, que encontró que el tamaño afecta la eficiencia. Frente a Zhang, que usó 4 a 8 tesla, nosotros trabajamos con militesla; nos basta para partículas milimétricas en agua quieta, pero para partículas finas o con flujo se necesita un gradiente mucho mayor.");
  }

  // 17. PRESUPUESTO -------------------------------------------------------
  {
    const s = S("CONTENIDO", "Resultados");
    title(s, "Presupuesto estimado del dispositivo");
    const head = (t, al = "right") => ({ text: t, options: { bold: true, color: C.background1, fill: { color: C.text2 }, fontSize: 13, align: al } });
    const rows = [
      [head("Material o instrumento", "left"), head("Cant."), head("S/")],
      ["Alambre esmaltado AWG 20 (≈ 126 m)", "0.6 kg", "45.00"], ["Barra de acero SAE 1020 Ø30 × 110 mm", "1", "20.00"],
      ["Carrete impreso en 3D (PLA)", "1", "15.00"], ["Fuente DC regulable 0–30 V / 5 A", "1", "180.00"],
      ["Multímetro digital", "1", "50.00"], ["Acrílico 4 mm (canal y bandeja)", "2", "60.00"],
      ["Perfil de aluminio 20×20 y escuadras", "1", "35.00"], ["Polvo de magnetita Fe₃O₄", "100 g", "25.00"],
      ["Plástico PE/PS para ensayo", "1 bolsa", "10.00"], ["Cables, borneras e interruptor", "1 juego", "20.00"],
    ].map((r, i) => (i === 0 ? r : r.map((c, j) => ({ text: c, options: { fontSize: 13, color: C.text1, fill: { color: i % 2 ? C.background1 : C.background2 }, align: j === 0 ? "left" : "right" } }))));
    s.addTable(rows, { x: 0.6, y: 1.45, w: 7.9, colW: [5.3, 1.2, 1.4], rowH: 0.42, border: { type: "none" }, margin: [0.04, 0.12, 0.04, 0.12], objectName: "tabla-presupuesto" });
    card(s, 8.9, 1.45, 3.8, 2.4, "pres-total", C.text2);
    s.addText("S/ 460", { x: 9.1, y: 1.65, w: 3.4, h: 1.1, fontFace: "Cambria", fontSize: 54, bold: true, color: C.accent3, align: "center", margin: 0, isTextBox: true, objectName: "pres-total-num" });
    s.addText("costo total estimado", { x: 9.1, y: 2.8, w: 3.4, h: 0.4, fontSize: 15, color: C.background1, align: "center", margin: 0, isTextBox: true, objectName: "pres-total-texto" });
    card(s, 8.9, 4.1, 3.8, 2.55, "pres-soft");
    await iconCircle(s, "FaCode", 9.15, 4.35, 0.75, C.accent1, "pres-soft");
    s.addText("S/ 0 en software", { x: 10.05, y: 4.35, w: 2.55, h: 0.75, fontSize: 17, bold: true, color: C.text2, valign: "middle", margin: 0, isTextBox: true, objectName: "pres-soft-titulo" });
    body(s, "Python, scikit-fem y FEMM 4.2 son libres. Precios referenciales de Lima (2026).", { x: 9.15, y: 5.3, w: 3.35, h: 1.2, fontSize: 14, objectName: "pres-soft-texto" });
    s.addNotes("Expone: Milagros Varillas.\nEste es el presupuesto estimado para construir el dispositivo diseñado: unos 460 soles. El componente más caro es la fuente de corriente continua. Todo el software que usamos es libre, así que la simulación no tuvo costo. Los precios son referenciales del mercado de Lima.");
  }

  // 18. DEMOSTRACIÓN EN FEMM ---------------------------------------------
  {
    const s = S("CONTENIDO", "Resultados");
    title(s, "Demostración: el modelo en FEMM 4.2");
    card(s, 0.6, 1.45, 7.9, 5.35, "demo-fondo", C.background1);
    fitImage(s, F("figuras/femm_mapa_C.png"), 0.7, 1.55, 7.7, 5.15, "demo-captura");
    const pasos = ["Abrir escenario_B_2A.ans (simulacion/femm)", "View → Density Plot → |B|", "Clic sobre el agua: leer B en cada punto", "Contour → Plot: B a lo largo del eje"];
    s.addText("En vivo / en el video", { x: 8.9, y: 1.5, w: 3.8, h: 0.45, fontSize: 18, bold: true, color: C.text2, margin: 0, isTextBox: true, objectName: "demo-titulo" });
    for (let k = 0; k < 4; k++) {
      const y = 2.2 + k * 1.1;
      numCircle(s, k + 1, 8.9, y, 0.6, C.accent1, `demo-num-${k}`);
      body(s, pasos[k], { x: 9.7, y: y - 0.05, w: 3.0, h: 0.9, fontSize: 14, objectName: `demo-paso-${k}`, valign: "middle" });
    }
    s.addNotes("Expone: Milagros Varillas.\nAhora mostramos el modelo funcionando en FEMM. Abrimos la solución del núcleo de hierro a 2 A, activamos el mapa de densidad de flujo, hacemos clic en el agua para leer el campo en distintos puntos y graficamos B a lo largo del eje para ver cómo decae con la distancia. Si no hay tiempo para hacerlo en vivo, se muestra el video del Anexo B.");
  }

  // =====================================================================
  pres.addSection({ title: "Cierre" });
  // 19. CONCLUSIONES ------------------------------------------------------
  {
    const s = S("OSCURO", "Cierre");
    title(s, "Conclusiones");
    const con = [
      ["Validado", "El modelo FEM coincide con la teoría (0.05 %) y con FEMM (1.0 %): F = (χV/2μ0)∇(B²) describe el dispositivo."],
      ["Alcance", "Con hierro, la captura llega a 21.5, 33.0 y 40.6 mm con 1, 2 y 3 A; sin núcleo, solo 12.3 mm con 3 A."],
      ["Energía", "Fuerza y potencia crecen con I²: la eficiencia se gana con la geometría, no con más corriente."],
      ["Viable", "Bajo costo (≈ S/ 460), sin químicos durante la separación y escalable con bobinas en serie."],
    ];
    for (let k = 0; k < 4; k++) {
      const x = 0.6 + (k % 2) * 6.2, y = 1.5 + Math.floor(k / 2) * 2.65;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 5.9, h: 2.4, rectRadius: 0.12, fill: { color: "13304D" }, line: { type: "none" }, objectName: `con-card-${k}` });
      numCircle(s, k + 1, x + 0.3, y + 0.3, 0.7, [C.accent1, C.accent5, C.accent3, C.accent2][k], `con-num-${k}`);
      s.addText(con[k][0], { x: x + 1.2, y: y + 0.3, w: 4.4, h: 0.7, fontFace: "Cambria", fontSize: 22, bold: true, color: C.background1, valign: "middle", margin: 0, isTextBox: true, objectName: `con-titulo-${k}` });
      s.addText(con[k][1], { x: x + 0.3, y: y + 1.1, w: 5.3, h: 1.15, fontSize: 17, color: "D5E3EA", valign: "top", margin: 0, isTextBox: true, objectName: `con-texto-${k}` });
    }
    s.addNotes("Expone: Gabriel Espinoza.\nConcluimos cuatro cosas, una por objetivo. Primero, el modelo está validado. Segundo, con núcleo de hierro el alcance de captura llega a 33 mm con 2 A, frente a 12 mm sin núcleo con 3 A. Tercero, como la fuerza y la potencia crecen con la corriente al cuadrado, la eficiencia se mejora con la geometría. Y cuarto, en lo cualitativo, el diseño es viable, barato, sin químicos durante la separación y escalable.");
  }

  // 20. RECOMENDACIONES ---------------------------------------------------
  {
    const s = S("CONTENIDO", "Cierre");
    title(s, "Recomendaciones y trabajo futuro");
    const rec = [
      ["FaTools", "Construir y medir", "Fabricar el prototipo de los planos y medir B con un teslámetro para validar experimentalmente."],
      ["FaWaveSquare", "Hierro no lineal", "Incluir la curva B-H y la saturación del acero para corrientes mayores a 3 A."],
      ["FaMagnet", "Imanes permanentes", "Evaluar imanes de NdFeB: campo sin consumo continuo."],
      ["FaWater", "Agua en movimiento", "Acoplar dinámica de fluidos y partículas irregulares (fibras, películas)."],
      ["FaFlask", "Medir χ real", "Determinar la susceptibilidad del compuesto plástico + magnetita: la fuerza es proporcional a ella."],
      ["FaGripLines", "Varias bobinas", "Arreglo de bobinas con polaridad alternada para más gradiente y más área."],
    ];
    for (let k = 0; k < 6; k++) {
      const x = 0.6 + (k % 3) * 4.1, y = 1.5 + Math.floor(k / 3) * 2.65;
      card(s, x, y, 3.8, 2.4, `rec-card-${k}`);
      await iconCircle(s, rec[k][0], x + 0.3, y + 0.3, 0.7, k === 0 ? C.accent2 : C.accent1, `rec-${k}`);
      s.addText(rec[k][1], { x: x + 1.15, y: y + 0.3, w: 2.5, h: 0.7, fontSize: 17, bold: true, color: C.text2, valign: "middle", margin: 0, isTextBox: true, objectName: `rec-titulo-${k}` });
      body(s, rec[k][2], { x: x + 0.3, y: y + 1.15, w: 3.25, h: 1.15, fontSize: 14, objectName: `rec-texto-${k}` });
    }
    s.addNotes("Expone: Jasselin Gonzaga.\nLa recomendación principal es construir el prototipo con estos planos y medir el campo real con un teslámetro. También proponemos incluir la saturación del hierro, evaluar imanes permanentes de neodimio, simular el agua en movimiento, medir la susceptibilidad real del compuesto y probar varias bobinas en serie para aumentar el gradiente.");
  }

  // 21. CIERRE ------------------------------------------------------------
  {
    const s = S("PORTADA", "Cierre");
    s.addImage({ path: F("presentacion/hero.png"), x: 7.333, y: 0, w: 6.0, h: 7.5, objectName: "cierre-imagen" });
    s.addText("Gracias", { x: 0.6, y: 2.0, w: 6.4, h: 1.3, fontFace: "Cambria", fontSize: 60, bold: true, color: C.background1, margin: 0, isTextBox: true, objectName: "cierre-titulo" });
    s.addText("¿Preguntas?", { x: 0.6, y: 3.3, w: 6.4, h: 0.8, fontSize: 28, italic: true, color: C.accent1, margin: 0, isTextBox: true, objectName: "cierre-sub" });
    s.addText("La fuerza depende del gradiente, no de la intensidad: con un núcleo de hierro, 4.2 W bastan para capturar a 21.5 mm.", { x: 0.6, y: 4.6, w: 6.2, h: 1.2, fontSize: 17, color: "D5E3EA", margin: 0, isTextBox: true, objectName: "cierre-mensaje" });
    s.addText("Grupo 7 · Fundamentos de electromagnetismo · UTP", { x: 0.6, y: 6.6, w: 6.4, h: 0.35, fontSize: 12, color: C.accent4, margin: 0, isTextBox: true, objectName: "cierre-pie" });
    s.addNotes("Expone: Roy Cerdan (cierre) y todo el grupo para preguntas.\nGracias por su atención. Si tuviéramos que resumir el proyecto en una idea: la fuerza magnética depende del gradiente del campo, y por eso un núcleo de hierro bien diseñado logra con 4 vatios lo que una bobina sin núcleo no logra con 37. Quedamos atentos a sus preguntas.");
  }

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("OK:", OUT);
})().catch((e) => { console.error(e); process.exit(1); });
