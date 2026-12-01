// Genera "Proyecto_Electromagnetismo_v2.docx" (versión mejorada del avance).
// Ejecutar:  node build.js
const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, ImageRun,
  Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle, LevelFormat,
  PageBreak, TableOfContents, Footer, PageNumber,
  Math: OMath, MathRun, MathFraction, MathSubScript, MathSuperScript, MathRadical,
  MathSubSuperScript,
} = require("docx");

const FONT = "Arial";
const PAGE_W = 11906, MARGIN = 1440, CONTENT_W = PAGE_W - 2 * MARGIN; // A4

// ---------- helpers de texto ----------
const r = (text, o = {}) => new TextRun({ text, font: FONT, ...o });
const b = (text, o = {}) => r(text, { bold: true, ...o });
const i = (text, o = {}) => r(text, { italics: true, ...o });

function P(children, o = {}) {
  if (typeof children === "string") children = [r(children)];
  return new Paragraph({ children, alignment: AlignmentType.JUSTIFIED, spacing: { after: 120, line: 300 }, ...o });
}
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [r(t)] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [r(t)] });
const H3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [r(t)] });
const bullet = (children) => P(typeof children === "string" ? [r(children)] : children, { numbering: { reference: "bullets", level: 0 } });
const numbered = (ref, children) => P(typeof children === "string" ? [r(children)] : children, { numbering: { reference: ref, level: 0 } });
const labeled = (label, text, ref = "bullets") => P([b(label + ": "), r(text)], { numbering: { reference: ref, level: 0 } });

// ---------- helpers de ecuaciones (OMML nativo, editable en Word) ----------
const m = (t) => new MathRun(t);
const frac = (num, den) => new MathFraction({ numerator: arr(num), denominator: arr(den) });
const sub = (base, s) => new MathSubScript({ children: arr(base), subScript: arr(s) });
const sup = (base, s) => new MathSuperScript({ children: arr(base), superScript: arr(s) });
const sqrt = (x) => new MathRadical({ children: arr(x) });
function arr(x) { return (Array.isArray(x) ? x : [x]).map((e) => (typeof e === "string" ? m(e) : e)); }
const EQ = (...parts) => new Paragraph({
  alignment: AlignmentType.CENTER, spacing: { before: 120, after: 160 },
  children: [new OMath({ children: arr(parts) })],
});
const chiV = () => [sub("χ", "m"), m("V")];
const mu0 = () => sub("μ", "0");

// ---------- helpers de tablas ----------
const border = { style: BorderStyle.SINGLE, size: 4, color: "8C8C8C" };
const borders = { top: border, bottom: border, left: border, right: border };
function cell(content, w, { head = false, shade, align = AlignmentType.CENTER } = {}) {
  const runs = typeof content === "string" ? [head ? b(content, { size: 20 }) : r(content, { size: 20 })] : content;
  return new TableCell({
    borders, width: { size: w, type: WidthType.DXA },
    shading: head ? { fill: "D9E2F3", type: ShadingType.CLEAR } : shade ? { fill: shade, type: ShadingType.CLEAR } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ alignment: align, children: runs })],
  });
}
function table(header, rows, widths, opts = {}) {
  const total = widths.reduce((a, c) => a + c, 0);
  return new Table({
    width: { size: total, type: WidthType.DXA }, columnWidths: widths, alignment: AlignmentType.CENTER,
    rows: [
      new TableRow({ tableHeader: true, children: header.map((h, k) => cell(h, widths[k], { head: true })) }),
      ...rows.map((row, ri) => new TableRow({
        children: row.map((c, k) => cell(c, widths[k], { shade: opts.shade && opts.shade(ri, k) })),
      })),
    ],
  });
}
const caption = (t) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 80, after: 200 }, children: [i(t, { size: 18, color: "404040" })] });
const tblTitle = (t) => new Paragraph({ alignment: AlignmentType.LEFT, spacing: { before: 160, after: 80 }, keepNext: true, children: [b(t, { size: 20 })] });
const note = (t) => new Paragraph({
  spacing: { before: 120, after: 160 }, shading: { fill: "FFF2CC", type: ShadingType.CLEAR },
  border: { left: { style: BorderStyle.SINGLE, size: 18, color: "BF9000", space: 6 } },
  indent: { left: 120 },
  children: [b("Nota: ", { size: 20 }), r(t, { size: 20 })],
});

// =====================================================================
// PORTADA
// =====================================================================
const logo = fs.readFileSync("media/image4.png");
const portada = [
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 600 }, children: [new ImageRun({ type: "png", data: logo, transformation: { width: 330, height: 69 } })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 600 }, children: [b("Fundamentos de electromagnetismo (100000S2I4)", { size: 28 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [b("AVANCE DEL PROYECTO FINAL", { size: 26, color: "1F3864" })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 600 }, children: [r("Diseño y simulación de un dispositivo de flotación electromagnética para la remoción de microplásticos en agua", { size: 26, italics: true })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [b("Grupo N.° 7", { size: 22 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80 }, children: [b("Integrantes:", { size: 22 })] }),
  ...[
    "Cerdan Diaz, Roy", "Espinoza Quijano, Gabriel Antony", "Gonzaga Mautino, Jasselin Milley",
    "Mamani Arriola, Gabriel Alexis", "Morales Vilchez, Nehemias Esteban", "Querevalú Temoche, Hammer Santiago",
    "Salas Janampa, Jhasury Cecilia", "Varillas Sanchez, Milagros Roxanna",
  ].map((n) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 20 }, children: [r(n, { size: 22 })] })),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 400, after: 80 }, children: [b("Docente:", { size: 22 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [r("Cruz Olano, Willians Cristhian", { size: 22 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 800 }, children: [r("Perú – Septiembre 2026", { size: 22 })] }),
  new Paragraph({ children: [new PageBreak()] }),
  new Paragraph({ spacing: { after: 200 }, children: [b("Índice", { size: 28 })] }),
  new TableOfContents("Índice", { hyperlink: true, headingStyleRange: "1-2" }),
  new Paragraph({ children: [new PageBreak()] }),
];

// =====================================================================
// CUERPO
// =====================================================================
const cuerpo = [
  H1("1. Introducción"),
  P("La contaminación por microplásticos se ha convertido en una de las problemáticas ambientales más críticas del siglo XXI debido a su persistencia, tamaño reducido y amplia distribución en los ecosistemas acuáticos. Estas partículas, menores a 5 mm, ingresan al ambiente principalmente por la fragmentación de plásticos de mayor tamaño y por el uso cotidiano de productos que los liberan de forma directa. Su presencia en ríos, lagos y océanos amenaza la biodiversidad, ya que pueden ser ingeridos por múltiples especies, acumularse a lo largo de la cadena trófica y alcanzar incluso al ser humano."),
  P("Los métodos convencionales de remoción, como la filtración mecánica o la sedimentación, presentan limitaciones importantes debido al tamaño reducido de estas partículas y a su comportamiento dinámico en el agua. En consecuencia, se requieren soluciones que permitan una separación eficiente, sostenible y escalable."),
  P("El electromagnetismo surge como una alternativa prometedora, especialmente cuando los microplásticos son recubiertos previamente con nanopartículas magnéticas como la magnetita (Fe₃O₄) (Zhang et al., 2023; Gaß et al., 2024). Un campo magnético no uniforme permite atraer y desplazar estas partículas sin contacto físico y sin procesos químicos invasivos."),
  P("En este contexto, el proyecto propone el diseño y la simulación de un dispositivo de flotación electromagnética capaz de atraer y recolectar microplásticos magnetizados dentro de un volumen de agua. Mediante cálculo analítico y simulación en COMSOL Multiphysics se evalúan la distribución del campo magnético, el gradiente necesario para vencer el peso aparente de las partículas y el consumo energético del sistema. El estudio busca validar teóricamente la viabilidad del dispositivo y sentar las bases para futuras implementaciones experimentales."),

  H2("1.1. Descripción del problema"),
  P("El proyecto consiste en diseñar y simular un dispositivo que atraiga microplásticos recubiertos con material magnético hacia una zona de recolección, usando electroimanes dispuestos estratégicamente. El modelo se valida mediante simulaciones en software especializado (COMSOL Multiphysics o ANSYS Maxwell), en las que se analizan:"),
  bullet("La configuración óptima de las bobinas."),
  bullet("La magnitud del campo magnético B."),
  bullet("El gradiente de campo necesario para generar una fuerza de levitación mayor que el peso aparente de la partícula."),
  bullet("El comportamiento de las partículas bajo un campo no uniforme."),
  P("El proyecto se desarrolla en cinco fases:", { spacing: { before: 120, after: 80 } }),
  numbered("fases", "Revisión teórica de los principios electromagnéticos aplicables."),
  numbered("fases", "Diseño conceptual del dispositivo."),
  numbered("fases", "Modelado fisicomatemático del sistema."),
  numbered("fases", "Simulación digital del dispositivo."),
  numbered("fases", "Análisis de eficiencia y recomendaciones."),

  H2("1.2. Alcances y limitaciones"),
  H3("Alcances"),
  labeled("Diseño y simulación del prototipo", "Se desarrollará el diseño conceptual de un sistema de flotación electromagnética que aprovecha la fuerza magnética para recolectar microplásticos. La validación se realizará mediante simulaciones en COMSOL Multiphysics, lo que permite optimizar el diseño sin construir un prototipo físico inicial."),
  labeled("Evaluación de la capacidad de remoción", "Se determinará, en función de la corriente y de la geometría, la región del espacio en la que la fuerza magnética supera el peso aparente de la partícula (zona de captura)."),
  labeled("Evaluación energética", "Se estimará la potencia eléctrica que requiere la bobina para cada condición de operación."),
  H3("Limitaciones"),
  labeled("Entorno idealizado", "La simulación considera agua en reposo y no incluye corrientes de agua, variaciones de salinidad, presencia de otros contaminantes ni interferencias electromagnéticas externas."),
  labeled("Análisis económico", "No se incluye un análisis detallado de costos de fabricación ni de implementación a gran escala."),
  labeled("Proceso de recubrimiento", "No se aborda el proceso químico o físico para recubrir los microplásticos con material magnético; se asume que el recubrimiento ya fue aplicado y que confiere a la partícula una susceptibilidad efectiva conocida."),
  labeled("Geometría de partícula", "Se modelan partículas esféricas de radio único (1 mm). Las partículas reales tienen formas irregulares (fibras, fragmentos y películas) y una distribución de tamaños."),

  H2("1.3. Objetivos"),
  H3("Objetivo general"),
  P("Diseñar y validar, mediante cálculo analítico y simulación numérica, un dispositivo de flotación electromagnética para la remoción de microplásticos recubiertos con material magnético en cuerpos de agua."),
  H3("Objetivos específicos"),
  numbered("objetivos", "Determinar la configuración de la bobina (número de espiras, radio y corriente) que maximiza la fuerza magnética sobre una partícula de 1 mm de radio ubicada a 1 cm del electroimán."),
  numbered("objetivos", "Determinar la distancia máxima de captura, es decir, la distancia a la que la fuerza magnética iguala el peso aparente de la partícula, para corrientes de 1 a 3 A."),
  numbered("objetivos", "Cuantificar la potencia eléctrica requerida por el sistema y relacionarla con la fuerza magnética obtenida."),
  numbered("objetivos", "Evaluar cualitativamente la escalabilidad y la sostenibilidad del diseño frente a los métodos de remoción actuales."),

  H2("1.4. Antecedentes"),
  P([b("Nomura et al. (2022). "), r("Los autores desarrollaron un método para separar microplásticos del agua de mar mediante fuerza electromagnética. Emplearon agua de mar simulada y generaron una fuerza de Lorentz para controlar el movimiento de las partículas plásticas, con lo que comprobaron el principio básico de separación. Este antecedente demuestra que el electromagnetismo puede controlar y separar microplásticos en un medio acuático, aunque mediante un mecanismo distinto (fuerza de Lorentz sobre el medio conductor) al planteado en este proyecto.")]),
  P([b("Zhang et al. (2023). "), r("Los investigadores estudiaron la remoción de microplásticos de PVC con un filtro magnético de alto gradiente. Utilizaron partículas de Fe₃O₄ que se adhirieron a la superficie de los microplásticos, formando agregados magnéticos. El sistema alcanzó campos de 4 a 8 T cerca de las matrices magnéticas y una eficiencia de remoción de hasta 100 % en determinadas condiciones. Este trabajo demuestra que la incorporación de material magnético permite separar microplásticos mediante un campo magnético, y que un gradiente elevado es determinante.")]),
  P([b("Gaß et al. (2024). "), r("Los autores investigaron la remoción magnética de micro y nanoplásticos con nanopartículas superparamagnéticas de óxido de hierro (SPIONs), para tamaños entre 100 nm y 100 µm. Las nanopartículas formaron agregados con los contaminantes que pudieron recuperarse con un imán, y el tamaño de partícula influyó en la eficiencia de separación. Este estudio respalda el uso de recubrimientos magnéticos y justifica analizar, mediante simulación, la fuerza necesaria para atraer las partículas hacia la zona de recolección.")]),

  // ---------------- MARCO TEÓRICO ----------------
  H1("2. Marco teórico"),
  P("El proyecto se sustenta en la magnetostática y, en particular, en la magnetoforesis: el movimiento de una partícula magnetizable producido por un campo magnético no uniforme. Como el dispositivo opera con corriente continua, no intervienen fenómenos de inducción (ley de Faraday). La estrategia consiste en recubrir las partículas plásticas con un material magnético para que puedan ser atraídas por un campo externo."),

  H2("2.1. Fuerza magnética sobre una partícula magnetizable"),
  P("Una partícula de volumen V y susceptibilidad magnética χ_m colocada en un campo B adquiere un momento magnético inducido:"),
  EQ("m=", frac(chiV(), mu0()), "B"),
  P("Como el momento es inducido (crece desde cero a medida que la partícula entra en el campo), su energía potencial es la mitad de la de un dipolo permanente:"),
  EQ("U=-", frac(chiV(), [m("2"), mu0()]), sup("B", "2")),
  P("La fuerza es el gradiente negativo de esta energía:"),
  EQ("F=-∇U=", frac(chiV(), [m("2"), mu0()]), "∇(", sup("B", "2"), ")"),
  P("Esta expresión indica que la fuerza no depende del valor del campo sino de su no uniformidad: un campo intenso pero uniforme no ejerce fuerza neta. Por ello, el diseño debe maximizar el gradiente de B² en la zona donde se encuentran las partículas. Sobre el eje de una bobina, donde el campo solo varía con z, la expresión se reduce a:"),
  EQ(sub("F", "z"), "=", frac(chiV(), mu0()), "B", frac("dB", "dz")),
  note("La versión anterior del informe utilizaba F = (χ_m V/μ₀)∇(B²), sin el factor 1/2. Esa expresión corresponde a un dipolo permanente y duplica la fuerza calculada."),
  P([b("Susceptibilidad efectiva. "), r("El plástico por sí solo es diamagnético (χ ≈ −10⁻⁵), por lo que la susceptibilidad del sistema proviene del recubrimiento de magnetita. En este trabajo se adopta χ_m = 0.5 como susceptibilidad efectiva del compuesto plástico + Fe₃O₄, valor coherente con una fracción volumétrica de magnetita del orden de 10 % a 20 %. Para una esfera con χ_m no despreciable, el campo de desmagnetización reduce la susceptibilidad aparente a χ_ef = 3χ_m/(3 + χ_m) ≈ 0.43; esta corrección (−14 %) se indica en los resultados.")]),

  tblTitle("Tabla 1. Variables de la fuerza magnética"),
  table(["Símbolo", "Descripción", "Unidad (SI)"], [
    ["F", "Fuerza magnética", "newton (N)"],
    ["∇", "Operador gradiente", "1/metro (m⁻¹)"],
    ["m", "Momento magnético inducido", "ampere·metro cuadrado (A·m²)"],
    ["B", "Densidad de flujo magnético", "tesla (T)"],
    ["χ_m", "Susceptibilidad magnética efectiva", "adimensional"],
    ["V", "Volumen de la partícula", "metro cúbico (m³)"],
    ["μ₀", "Permeabilidad magnética del vacío", "henry por metro (H/m)"],
  ], [1600, 4400, 3000]),

  H2("2.2. Campo magnético de un solenoide"),
  P("En un solenoide ideal (infinitamente largo), el campo en su interior es uniforme:"),
  EQ("B=", mu0(), "nI,     n=", frac("N", "L")),
  P("donde n es el número de espiras por unidad de longitud e I la corriente. Sin embargo, este valor solo es válido en el interior y lejos de los extremos; además, al ser uniforme, no produce fuerza. Las partículas se encuentran fuera de la bobina, frente a uno de sus extremos, donde el campo decae. Para un solenoide finito de longitud L y radio R, el campo sobre el eje a una distancia z de su extremo es:"),
  EQ("B(z)=", frac([mu0(), m("nI")], "2"), "[", frac("z+L", sqrt([sup("(z+L)", "2"), m("+"), sup("R", "2")])), "-", frac("z", sqrt([sup("z", "2"), m("+"), sup("R", "2")])), "]"),
  P("Este modelo describe tanto la intensidad como el gradiente del campo en la zona de trabajo, y es el que se utiliza en los ejercicios siguientes."),

  tblTitle("Tabla 2. Variables del electroimán"),
  table(["Símbolo", "Descripción", "Unidad (SI)"], [
    ["B", "Densidad de flujo magnético", "tesla (T)"],
    ["μ₀", "Permeabilidad magnética del vacío", "henry por metro (H/m)"],
    ["n", "Densidad de espiras", "1/metro (m⁻¹)"],
    ["N", "Número de espiras", "adimensional"],
    ["L, R", "Longitud y radio de la bobina", "metro (m)"],
    ["I", "Corriente eléctrica", "ampere (A)"],
    ["z", "Distancia al extremo de la bobina", "metro (m)"],
  ], [1600, 4400, 3000]),

  H2("2.3. Condición de captura"),
  P("Para que la bobina, ubicada sobre la superficie del agua, levante una partícula, la fuerza magnética debe superar su peso aparente (peso menos empuje):"),
  EQ(sub("F", "m"), "≥", sub("P", "ap"), "=(", sub("ρ", "p"), "-", sub("ρ", "w"), ")Vg"),
  P("La distancia a la que se cumple la igualdad define el alcance o distancia de captura del dispositivo. Una vez superado el peso, la partícula se acelera hacia la bobina, frenada por la resistencia viscosa del agua."),

  // ---------------- SIMULACIÓN ----------------
  H1("3. Modelado y simulación"),
  P("Las simulaciones electromagnéticas son el núcleo analítico del proyecto, ya que permiten estudiar virtualmente el comportamiento del dispositivo. Se emplea COMSOL Multiphysics, que resuelve las ecuaciones de Maxwell bajo condiciones de frontera definidas y modela la distribución del campo magnético y la fuerza sobre las partículas."),
  H2("3.1. Objetivo de la simulación"),
  P("Determinar el campo magnético y su gradiente frente a una bobina alimentada con corriente continua, evaluar su variación con la corriente y la distancia, y verificar si la fuerza magnética supera el peso aparente de una partícula de microplástico recubierta."),
  H2("3.2. Modelo físico"),
  P("Se plantea un modelo tridimensional (o 2D axisimétrico, que reduce el costo computacional) compuesto por:"),
  bullet("Un solenoide de cobre con núcleo de aire, con su eje vertical."),
  bullet("Un dominio de agua bajo la bobina."),
  bullet("Una partícula esférica de radio 1 mm sobre el eje de la bobina."),
  P("El análisis es estacionario: se considera que el flujo de agua y la turbulencia no alteran el campo magnético, pues el agua es prácticamente no magnética (χ ≈ −9×10⁻⁶)."),

  tblTitle("Tabla 3. Parámetros del sistema"),
  table(["Parámetro", "Símbolo", "Valor", "Unidad", "Observación"], [
    ["Longitud del solenoide", "L", "0.1", "m", "Bobina de laboratorio"],
    ["Número de espiras", "N", "1000", "—", "n = 10 000 m⁻¹"],
    ["Radio medio de la bobina", "R", "0.02", "m", "Supuesto nuevo"],
    ["Corriente", "I", "1 – 3", "A", "Corriente continua"],
    ["Radio de la partícula", "r_p", "1", "mm", "V = 4.19×10⁻⁹ m³"],
    ["Susceptibilidad efectiva", "χ_m", "0.5", "—", "Plástico + Fe₃O₄"],
    ["Densidad de la partícula", "ρ_p", "1200", "kg/m³", "Supuesto nuevo"],
    ["Densidad del agua", "ρ_w", "998", "kg/m³", "20 °C"],
    ["Permeabilidad del vacío", "μ₀", "4π×10⁻⁷", "H/m", "Constante"],
    ["Distancia de referencia", "z", "0.01", "m", "Partícula – extremo de bobina"],
    ["Alambre", "—", "AWG 20 (0.81 mm)", "—", "Supuesto nuevo"],
  ], [2500, 900, 1700, 1000, 2900], { shade: (ri) => ([2, 6, 10].includes(ri) ? "FFF2CC" : undefined) }),
  caption("Las filas resaltadas son supuestos nuevos, necesarios para cerrar el modelo."),

  P("Volumen de la partícula y peso aparente:"),
  EQ("V=", frac("4", "3"), "π", sup(sub("r", "p"), "3"), "=", frac("4", "3"), "π", sup("(0.001)", "3"), "=4.19×", sup("10", "-9"), " ", sup("m", "3")),
  EQ(sub("P", "ap"), "=(1200-998)(4.19×", sup("10", "-9"), ")(9.81)=8.30×", sup("10", "-6"), " N"),

  // ---------------- EJERCICIO 1 ----------------
  H2("3.3. Ejercicio 1: influencia de la corriente"),
  P("Este ejercicio establece la relación entre la corriente del solenoide y la fuerza sobre la partícula ubicada a z = 1 cm del extremo de la bobina."),
  P([b("Paso 1. Densidad de espiras: "), r("n = N/L = 1000/0.1 = 10 000 espiras/m.")]),
  P([b("Paso 2. Campo en z = 1 cm. "), r("Con la ecuación del solenoide finito (R = 0.02 m, L = 0.1 m) para I = 1 A:")]),
  EQ("B=", frac(["(4π×", sup("10", "-7"), ")(10000)(1)"], "2"), "[", frac("0.11", sqrt("0.11²+0.02²")), "-", frac("0.01", sqrt("0.01²+0.02²")), "]=3.37 mT"),
  P([b("Paso 3. Gradiente. "), r("Se obtiene derivando B(z) (numéricamente o con la expresión analítica): dB/dz = −0.223 T/m para I = 1 A. El signo negativo indica que el campo disminuye al alejarse de la bobina, de modo que la fuerza apunta hacia ella.")]),
  P([b("Paso 4. Fuerza magnética. "), r("F_m = (χ_m V/μ₀)·B·|dB/dz|.")]),
  EQ(sub("F", "m"), "=", frac(["(0.5)(4.19×", sup("10", "-9"), ")"], ["4π×", sup("10", "-7")]), "(3.37×", sup("10", "-3"), ")(0.223)=1.25×", sup("10", "-6"), " N"),

  tblTitle("Tabla 4. Resultados en z = 1 cm (modelo de solenoide finito)"),
  table(["I (A)", "B (mT)", "|dB/dz| (T/m)", "d(B²)/dz (T²/m)", "F_m (N)", "F_m / P_ap"], [
    ["1", "3.37", "0.223", "1.50×10⁻³", "1.25×10⁻⁶", "0.15"],
    ["2", "6.74", "0.446", "6.01×10⁻³", "5.01×10⁻⁶", "0.60"],
    ["3", "10.12", "0.669", "1.35×10⁻²", "1.13×10⁻⁵", "1.36"],
  ], [1100, 1300, 1600, 1800, 1700, 1500], { shade: (ri, k) => (k === 5 ? (ri === 2 ? "E2EFDA" : "FCE4D6") : undefined) }),
  caption("Con la corrección de desmagnetización (χ_ef = 0.43), las fuerzas se reducen un 14 %; a 3 A se obtiene F_m/P_ap = 1.16."),
  P([b("Análisis. "), r("La fuerza crece con el cuadrado de la corriente (F_m ∝ I²): al pasar de 1 A a 3 A aumenta 9 veces. Sin embargo, a 1 cm de la bobina solo la condición de 3 A supera el peso aparente de la partícula. Con 1 A y 2 A la partícula no sería capturada a esa distancia.")]),
  P([b("Comparación con la estimación simplificada. "), r("La versión anterior del informe aproximaba B = μ₀nI (campo en el interior del solenoide) y ∇(B²) ≈ B²/z. Esa estimación sobrestima la fuerza unas 10 veces, porque fuera de la bobina el campo es mucho menor que en su interior y el gradiente real es más suave:")]),
  tblTitle("Tabla 5. Estimación simplificada frente a modelo de solenoide finito (z = 1 cm)"),
  table(["I (A)", "F_m informe anterior (N)", "F_m simplificada corregida ×½ (N)", "F_m solenoide finito (N)"], [
    ["1", "2.64×10⁻⁵", "1.32×10⁻⁵", "1.25×10⁻⁶"],
    ["2", "1.05×10⁻⁴", "5.26×10⁻⁵", "5.01×10⁻⁶"],
    ["3", "2.36×10⁻⁴", "1.18×10⁻⁴", "1.13×10⁻⁵"],
  ], [1100, 2600, 2800, 2500]),

  // ---------------- EJERCICIO 2 ----------------
  H2("3.4. Ejercicio 2: influencia de la distancia"),
  P("Este ejercicio evalúa cómo disminuye la fuerza conforme la partícula se aleja de la bobina. En lugar de suponer un porcentaje de reducción del campo, este se calcula directamente con el modelo del solenoide finito para I = 2 A."),
  tblTitle("Tabla 6. Campo y fuerza en función de la distancia (I = 2 A)"),
  table(["z (cm)", "B (mT)", "F_m (N)", "F_m / P_ap", "¿Captura?"], [
    ["0.25", "10.78", "1.10×10⁻⁵", "1.32", "Sí"],
    ["0.50", "9.30", "8.83×10⁻⁶", "1.06", "Sí"],
    ["0.75", "7.94", "6.78×10⁻⁶", "0.82", "No"],
    ["1.00", "6.74", "5.01×10⁻⁶", "0.60", "No"],
    ["1.50", "4.84", "2.57×10⁻⁶", "0.31", "No"],
    ["2.00", "3.51", "1.28×10⁻⁶", "0.15", "No"],
    ["3.00", "1.96", "3.44×10⁻⁷", "0.04", "No"],
  ], [1500, 1600, 2000, 1800, 1600], { shade: (ri, k) => (k === 4 ? (ri < 2 ? "E2EFDA" : "FCE4D6") : undefined) }),
  P([b("Análisis. "), r("Entre 1 cm y 1.5 cm la fuerza se reduce en 49 %, y a 3 cm ya es 15 veces menor que a 1 cm. Esta caída rápida se debe a que tanto B como su gradiente disminuyen con la distancia. Resolviendo F_m(z) = P_ap se obtiene la distancia máxima de captura:")]),
  tblTitle("Tabla 7. Distancia máxima de captura"),
  table(["I (A)", "z de captura", "Potencia (W)"], [
    ["1", "No se alcanza", "4.2"],
    ["2", "5.6 mm", "16.7"],
    ["3", "12.3 mm", "37.6"],
  ], [2000, 3000, 2500]),
  P("En conclusión, la bobina debe ubicarse a pocos milímetros del flujo de partículas, o bien debe aumentarse el gradiente del campo (ver Recomendaciones)."),

  // ---------------- EJERCICIO 3 ----------------
  H2("3.5. Ejercicio 3: consumo energético"),
  P("Este ejercicio responde al tercer objetivo específico. La bobina se construye con alambre de cobre AWG 20 (diámetro de 0.81 mm):"),
  EQ(sub("ℓ", "alambre"), "=N·2πR=1000·2π(0.02)=125.7 m"),
  EQ(sub("R", "bobina"), "=", frac([sub("ρ", "Cu"), m("ℓ")], "A"), "=", frac(["(1.72×", sup("10", "-8"), ")(125.7)"], ["π", sup(["(0.406×", sup("10", "-3"), ")"], "2")]), "=4.17 Ω"),
  EQ("P=", sup("I", "2"), sub("R", "bobina")),
  tblTitle("Tabla 8. Requerimiento eléctrico de la bobina"),
  table(["I (A)", "Tensión (V)", "Potencia (W)", "Energía en 1 h (kWh)", "F_m a 1 cm (N)"], [
    ["1", "4.2", "4.2", "0.004", "1.25×10⁻⁶"],
    ["2", "8.3", "16.7", "0.017", "5.01×10⁻⁶"],
    ["3", "12.5", "37.6", "0.038", "1.13×10⁻⁵"],
  ], [1300, 1600, 1700, 2300, 2100]),
  P([b("Análisis. "), r("Tanto la potencia (P = I²R) como la fuerza (F ∝ I²) crecen con el cuadrado de la corriente, por lo que la relación fuerza/potencia se mantiene constante (≈ 3×10⁻⁷ N/W). Aumentar la corriente no mejora la eficiencia energética; para mejorarla hay que modificar la geometría (más gradiente por ampere). Además, a 3 A un alambre AWG 20 en bobinado compacto se calienta, por lo que conviene verificar la disipación térmica o usar un calibre mayor.")]),

  // ---------------- EJERCICIO 4 ----------------
  H2("3.6. Ejercicio 4: validación con COMSOL Multiphysics"),
  P("Se compararán los resultados analíticos con los obtenidos numéricamente en COMSOL Multiphysics, módulo Magnetic Fields (mf), estudio estacionario. En COMSOL, la fuerza sobre la partícula se obtiene a partir de la expresión de F_m evaluada con el campo simulado, o con el tensor de esfuerzos de Maxwell sobre la superficie de la partícula."),
  tblTitle("Tabla 9. Comparación analítico vs. simulación (z = 1 cm)"),
  table(["I (A)", "F_m analítica (N)", "F_m COMSOL (N)", "Error (%)"], [
    ["1", "1.25×10⁻⁶", "[completar]", "[completar]"],
    ["2", "5.01×10⁻⁶", "[completar]", "[completar]"],
    ["3", "1.13×10⁻⁵", "[completar]", "[completar]"],
  ], [1500, 2700, 2700, 2100], { shade: (ri, k) => (k >= 2 ? "FFF2CC" : undefined) }),
  note("Los valores simulados del informe anterior (2.55×10⁻⁵ N, 1.01×10⁻⁴ N y 2.30×10⁻⁴ N) coincidían en menos de 5 % con la fórmula simplificada, que a su vez difiere unas 20 veces del campo real fuera de la bobina. Deben reemplazarse por los valores que entregue la simulación con la geometría de la Tabla 3. El error se calcula como |F_COMSOL − F_analítica| / F_analítica × 100. Se considera validado el modelo si el error es menor a 10 %."),

  // ---------------- PROCEDIMIENTO ----------------
  H1("4. Procedimiento"),
  P("El procedimiento metodológico se organiza en siete etapas que garantizan la coherencia entre el modelo teórico, la simulación y la validación:"),
  labeled("Definición de parámetros", "Se fijan la susceptibilidad efectiva (χ_m), la densidad de la partícula, la geometría de la bobina (N, L, R) y el rango de corriente (1 a 3 A), considerando condiciones seguras de laboratorio.", "pasos"),
  labeled("Construcción del modelo geométrico", "Se modela en COMSOL un solenoide de cobre de 0.1 m de longitud y 0.02 m de radio con núcleo de aire, un dominio de agua bajo la bobina y una partícula esférica sobre el eje. Se recomienda un modelo 2D axisimétrico, rodeado de un dominio de aire suficientemente grande (radio ≥ 5 veces el tamaño de la bobina).", "pasos"),
  labeled("Configuración del análisis numérico", "Se emplea el módulo Magnetic Fields (mf) en régimen estacionario, con la bobina definida como Coil (Homogenized multi-turn) de 1000 espiras. El mallado se refina cerca de la bobina y de la partícula para obtener un gradiente preciso, y se verifica que el resultado no cambie al refinar la malla.", "pasos"),
  labeled("Cálculo del campo y del gradiente", "Se obtiene el mapa de B y se evalúa d(B²)/dz a lo largo del eje, lo que identifica las zonas de mayor atracción.", "pasos"),
  labeled("Evaluación de la fuerza", "Se calcula F_m = (χ_m V/2μ₀)∇(B²) en cada punto y se compara con el peso aparente para delimitar la zona de captura.", "pasos"),
  labeled("Validación", "Se comparan los valores simulados con los analíticos (Ejercicios 1 y 2). Si el error relativo es menor a 10 %, el modelo se considera validado.", "pasos"),
  labeled("Optimización geométrica", "Se varían el número de espiras, el radio de la bobina, el material del núcleo y la separación entre bobinas para maximizar el gradiente por ampere, evaluando también el consumo energético asociado.", "pasos"),

  // ---------------- CONCLUSIONES ----------------
  H1("5. Conclusiones del avance"),
  numbered("concl", "La fuerza sobre una partícula magnetizable depende del gradiente de B², no del valor de B. El modelo de solenoide finito muestra que, a 1 cm de una bobina con núcleo de aire de 1000 espiras, el campo es de 3.4 a 10 mT para 1 a 3 A."),
  numbered("concl", "Con esos parámetros, solo la condición de 3 A (37.6 W) genera a 1 cm una fuerza mayor que el peso aparente de una partícula de 1 mm (F_m/P_ap = 1.36). La distancia de captura es de 5.6 mm a 2 A y de 12.3 mm a 3 A."),
  numbered("concl", "La aproximación B = μ₀nI con ∇(B²) ≈ B²/z sobrestima la fuerza unas 20 veces (10 veces por el campo y 2 veces por omitir el factor ½). El modelo corregido es la referencia para validar la simulación."),
  numbered("concl", "El dispositivo es físicamente viable, pero con núcleo de aire su alcance es de apenas 1 cm. Para un equipo funcional es necesario aumentar el gradiente magnético."),

  H1("6. Recomendaciones y próximos pasos"),
  bullet([b("Núcleo ferromagnético: "), r("un núcleo de hierro dulce o acero al silicio multiplica el campo en el extremo de la bobina sin aumentar la corriente, por lo que mejora directamente la relación fuerza/potencia.")]),
  bullet([b("Pieza polar en punta: "), r("terminar el núcleo en forma cónica concentra las líneas de campo y eleva el gradiente local, el mismo principio que usan los filtros magnéticos de alto gradiente (Zhang et al., 2023).")]),
  bullet([b("Imanes permanentes: "), r("evaluar imanes de NdFeB (≈ 0.3–0.5 T en superficie) como alternativa sin consumo energético continuo, utilizando la bobina solo para liberar las partículas en la zona de recolección.")]),
  bullet([b("Flujo controlado: "), r("hacer circular el agua por un canal delgado (menor que la distancia de captura) bajo la bobina para que todas las partículas pasen dentro de la zona de captura.")]),
  bullet([b("Simulación pendiente: "), r("completar la Tabla 9 con los resultados de COMSOL y añadir capturas del mapa de B y de ∇(B²).")]),

  // ---------------- BIBLIOGRAFÍA ----------------
  H1("Referencias"),
  ...[
    [["El-Safty, S. A., El-Safty, E., & Taha, M. (2020). Magnetic nanomaterials for environmental cleanup and wastewater treatment. En A. H. G. Al-Othman & A. H. M. Al-Othman (Eds.), "], ["Nanomaterials and the environment"], [" (pp. 1–28). Springer."]],
    [["Gaß, H., Kloos, T. M., Höfling, A., Müller, L., Rockmann, L., Schubert, D. W., & Halik, M. (2024). Magnetic removal of micro- and nanoplastics from water—From 100 nm to 100 µm debris size. "], ["Small, 20"], ["(10), 2305467."]],
    [["Nomura, N., Mishima, F., & Nishijima, S. (2022). Separation of microplastics from sea water by means of electromagnetic force. "], ["IEEE Transactions on Applied Superconductivity, 32"], ["(6)."]],
    [["Ojeda-López, R., & Martínez-García, A. (2025). Microplásticos y nanoplásticos: Remoción por coagulación y flotación magnética. "], ["Revista Internacional de Contaminación Ambiental, 41"], [", 10–22."]],
    [["Zhang, S., Shi, C., Nie, Y., Xing, B., Wen, X., & Cheng, S. (2023). Separation experiment and mechanism study on PVC microplastics removal from aqueous solutions using high-gradient magnetic filter. "], ["Journal of Water Process Engineering, 51"], [", 103495."]],
  ].map(([a, it, c]) => new Paragraph({
    spacing: { after: 160, line: 300 }, indent: { left: 720, hanging: 720 },
    children: [r(a[0]), i(it[0]), r(c[0])],
  })),
];

// =====================================================================
const numCfg = (ref, fmt, text) => ({
  reference: ref,
  levels: [{ level: 0, format: fmt, text, alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }],
});

const doc = new Document({
  creator: "Grupo 7",
  title: "Diseño y simulación de un dispositivo de flotación electromagnética",
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 30, bold: true, color: "1F3864" }, paragraph: { spacing: { before: 360, after: 160 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 26, bold: true, color: "2F5496" }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 23, bold: true, color: "404040" }, paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: {
    config: [
      { reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      numCfg("fases", LevelFormat.DECIMAL, "%1."),
      numCfg("objetivos", LevelFormat.DECIMAL, "%1."),
      numCfg("pasos", LevelFormat.DECIMAL, "%1."),
      numCfg("concl", LevelFormat.DECIMAL, "%1."),
    ],
  },
  sections: [{
    properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } }, titlePage: true },
    footers: {
      default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 18 })] })] }),
      first: new Footer({ children: [new Paragraph({ children: [] })] }),
    },
    children: [...portada, ...cuerpo],
  }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync("Proyecto_Electromagnetismo_v2.docx", buf);
  console.log("OK: Proyecto_Electromagnetismo_v2.docx");
});
