// Genera el artículo final (paper) según el Anexo 1 de la rúbrica, con formato APA 7.
// Ejecutar:  node build_paper.js   ->  Paper_Separador_Electromagnetico.docx
const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, ImageRun,
  Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle, LevelFormat,
  PageBreak, Header, PageNumber, TabStopType, PageOrientation, ExternalHyperlink,
  Math: OMath, MathRun, MathFraction, MathSubScript, MathSuperScript, MathRadical,
} = require("docx");

const FONT = "Times New Roman";
const SZ = 24;                                   // 12 pt
const PAGE_W = 11906, PAGE_H = 16838, MARGIN = 1440, CW = PAGE_W - 2 * MARGIN; // A4, 2.54 cm
const DOUBLE = 480;

// ---------------- texto ----------------
const r = (t, o = {}) => new TextRun({ text: t, font: FONT, size: SZ, ...o });
const b = (t, o = {}) => r(t, { bold: true, ...o });
const i = (t, o = {}) => r(t, { italics: true, ...o });
const yellow = (t) => r(t, { highlight: "yellow" });
const runs = (x) => (typeof x === "string" ? [r(x)] : x);

// párrafo APA: sangría de primera línea 1.27 cm, doble espacio, alineado a la izquierda
const P = (x, o = {}) => new Paragraph({ children: runs(x), indent: { firstLine: 720 }, spacing: { line: DOUBLE, before: 0, after: 0 }, ...o });
const P0 = (x, o = {}) => P(x, { indent: undefined, ...o });
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [r(t)] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [r(t)] });
const H3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [r(t)] });
const li = (ref, x) => new Paragraph({ children: runs(x), numbering: { reference: ref, level: 0 }, spacing: { line: DOUBLE } });

// ---------------- ecuaciones numeradas ----------------
const m = (t) => new MathRun(t);
const arr = (x) => (Array.isArray(x) ? x : [x]).map((e) => (typeof e === "string" ? m(e) : e));
const frac = (n, d) => new MathFraction({ numerator: arr(n), denominator: arr(d) });
const sub = (a, s) => new MathSubScript({ children: arr(a), subScript: arr(s) });
const sup = (a, s) => new MathSuperScript({ children: arr(a), superScript: arr(s) });
const sqrt = (x) => new MathRadical({ children: arr(x) });
const mu0 = () => sub("μ", "0");
const chiV = () => [sub("χ", "m"), m("V")];
let eqN = 0;
const EQ = (...parts) => new Paragraph({
  tabStops: [{ type: TabStopType.CENTER, position: CW / 2 }, { type: TabStopType.RIGHT, position: CW }],
  spacing: { before: 120, after: 120 },
  children: [r("\t"), new OMath({ children: arr(parts) }), r(`\t(${++eqN})`)],
});

// ---------------- tablas APA (solo líneas horizontales) ----------------
const NONE = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const LINE = { style: BorderStyle.SINGLE, size: 6, color: "000000" };
let tabN = 0, figN = 0;
function tabla(titulo, header, rows, widths, nota) {
  const n = ++tabN;
  const total = widths.reduce((a, c) => a + c, 0);
  const cell = (t, w, top, bottom, bold = false, align = AlignmentType.CENTER) => new TableCell({
    width: { size: w, type: WidthType.DXA },
    borders: { top: top ? LINE : NONE, bottom: bottom ? LINE : NONE, left: NONE, right: NONE },
    margins: { top: 40, bottom: 40, left: 80, right: 80 },
    children: [new Paragraph({ alignment: align, children: typeof t === "string" ? [r(t, { size: 20, bold })] : t })],
  });
  const out = [
    new Paragraph({ keepNext: true, spacing: { before: 240, line: DOUBLE }, children: [b(`Tabla ${n}`)] }),
    new Paragraph({ keepNext: true, spacing: { line: DOUBLE }, children: [i(titulo)] }),
    new Table({
      width: { size: total, type: WidthType.DXA }, columnWidths: widths,
      rows: [
        new TableRow({ tableHeader: true, children: header.map((h, k) => cell(h, widths[k], true, true, true)) }),
        ...rows.map((row, ri) => new TableRow({ children: row.map((c, k) => cell(c, widths[k], false, ri === rows.length - 1, false, k === 0 && widths.length > 3 && isNaN(+c[0]) ? AlignmentType.LEFT : AlignmentType.CENTER)) })),
      ],
    }),
  ];
  if (nota) out.push(new Paragraph({ spacing: { before: 60, after: 240 }, children: [i("Nota. ", { size: 20 }), r(nota, { size: 20 })] }));
  else out.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
  return { n, out };
}

// ---------------- figuras APA ----------------
function pngSize(f) { const d = fs.readFileSync(f); return [d.readUInt32BE(16), d.readUInt32BE(20)]; }
function figura(archivo, titulo, nota, anchoPx = 600, prefijo = "") {
  const n = prefijo ? prefijo : String(++figN);
  const [w, h] = pngSize(archivo);
  const alto = Math.round((anchoPx * h) / w);
  const out = [
    new Paragraph({ keepNext: true, spacing: { before: 240, line: DOUBLE }, children: [b(`Figura ${n}`)] }),
    new Paragraph({ keepNext: true, spacing: { line: DOUBLE }, children: [i(titulo)] }),
    new Paragraph({ keepNext: true, alignment: AlignmentType.CENTER, children: [new ImageRun({ type: "png", data: fs.readFileSync(archivo), transformation: { width: anchoPx, height: alto } })] }),
  ];
  if (nota) out.push(new Paragraph({ spacing: { before: 60, after: 240 }, children: [i("Nota. ", { size: 20 }), r(nota, { size: 20 })] }));
  return { n, out };
}

// =====================================================================
// TÍTULO Y AUTORES (Anexo 2)
// =====================================================================
const autores = [
  ["Roy", "Cerdan", "D"], ["Gabriel", "Espinoza", "Q"], ["Jasselin", "Gonzaga", "M"], ["Gabriel", "Mamani", "A"],
  ["Nehemias", "Morales", "V"], ["Hammer", "Querevalú", "T"], ["Jhasury", "Salas", "J"], ["Milagros", "Varillas", "S"],
].map(([n, a, s]) => `${n} ${a} ${s}. (1)`).join(", ");

const C = (x, o = {}) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { line: DOUBLE }, children: runs(x), ...o });
const cabecera = [
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [new ImageRun({ type: "png", data: fs.readFileSync("media/image4.png"), transformation: { width: 220, height: 46 } })] }),
  C([b("Diseño y simulación de un electroimán con núcleo ferromagnético que captura microplásticos magnetizados en agua", { size: 28 })]),
  C([r(autores)], { spacing: { before: 240, line: DOUBLE } }),
  C([r("(1) Estudiantes de "), yellow("[X]"), r(" ciclo de ingeniería "), yellow("[carrera]"), r(", Universidad Tecnológica del Perú")]),
  C([r("Curso: Fundamentos de electromagnetismo (100000S2I4) – Docente: Willians Cristhian Cruz Olano")]),
  C([r("Grupo 7 – Lima, noviembre de 2026")], { spacing: { after: 240, line: DOUBLE } }),
];

// =====================================================================
// RESUMEN
// =====================================================================
const resumen = [
  H1("Resumen"),
  P0("Los microplásticos (< 5 mm) son difíciles de retirar del agua con filtración o sedimentación convencionales. Este trabajo diseña y simula un separador electromagnético que captura microplásticos recubiertos con magnetita (Fe₃O₄). Se modeló un electroimán de 1000 espiras y 100 mm de longitud con el método de elementos finitos en 2D axisimétrico, implementado en Python (scikit-fem) y verificado de forma independiente en FEMM 4.2. Se compararon tres configuraciones (núcleo de aire, núcleo de hierro cilíndrico y núcleo de hierro con punta cónica) para corrientes de 1 a 3 A. El modelo se validó con la solución analítica de Biot–Savart (error < 0.1 %) y con FEMM (diferencia media de 1.0 % en la fuerza). La fuerza magnetoforética sobre una partícula de 1 mm de radio se comparó con su peso aparente para obtener la distancia de captura. Con núcleo de aire, la captura solo ocurre a 3 A y hasta 12.3 mm (37.6 W). Con núcleo de hierro, el campo a 10 mm aumenta de 10 a 54 mT, la fuerza se multiplica por 24 y la distancia de captura llega a 21.5 mm con solo 1 A (4.2 W) y a 40.6 mm con 3 A. La punta cónica concentra el gradiente junto a la cara, con una fuerza 8 veces mayor a 2.5 mm, pero reduce el alcance. Se concluye que un electroimán con núcleo ferromagnético operando a 2 A es viable para recolectar microplásticos magnetizados en canales de hasta 3 cm de profundidad."),
  P([i("Palabras clave: "), r("microplásticos, separación magnética, electroimán, magnetoforesis, método de elementos finitos.")]),
  H1("Abstract"),
  P0("Microplastics (< 5 mm) are hard to remove from water through conventional filtration or settling. This work designs and simulates an electromagnetic separator that captures magnetite-coated microplastics. A 1000-turn, 100 mm long electromagnet was modelled with the 2D axisymmetric finite element method in Python (scikit-fem) and independently checked in FEMM 4.2. Three configurations (air core, cylindrical iron core and iron core with a conical tip) were compared for currents from 1 to 3 A. The model was validated against the analytical Biot–Savart solution (error < 0.1 %) and FEMM (mean force difference of 1.0 %). With an air core, a 1 mm particle is captured only at 3 A and up to 12.3 mm (37.6 W). With an iron core, the force increases 24-fold and the capture distance reaches 21.5 mm at 1 A (4.2 W) and 40.6 mm at 3 A. An iron-cored electromagnet operating at 2 A is therefore feasible for collecting magnetized microplastics in channels up to 3 cm deep."),
  P([i("Keywords: "), r("microplastics, magnetic separation, electromagnet, magnetophoresis, finite element method.")]),
];

// =====================================================================
// INTRODUCCIÓN
// =====================================================================
const intro = [
  H1("Introducción"),
  H2("Descripción del problema"),
  P("La contaminación por microplásticos es una de las problemáticas ambientales más críticas del siglo XXI debido a su persistencia, su tamaño reducido y su amplia distribución en los ecosistemas acuáticos. Estas partículas, menores a 5 mm, se originan por la fragmentación de plásticos mayores y por productos que los liberan directamente. Pueden ser ingeridas por múltiples especies, acumularse a lo largo de la cadena trófica y alcanzar al ser humano."),
  P("Los métodos convencionales de remoción, como la filtración mecánica y la sedimentación, tienen limitaciones importantes: los filtros finos se colmatan y la densidad de muchos plásticos es cercana a la del agua, por lo que sedimentan lentamente. Una alternativa es recubrir los microplásticos con nanopartículas de magnetita, que se adhieren a su superficie, y retirarlos después con un campo magnético (Zhang et al., 2023; Gaß et al., 2024). Desde la ingeniería, el problema se reduce a diseñar un electroimán que genere un gradiente de campo suficiente para vencer el peso aparente de las partículas, con un consumo energético razonable."),
  P("Este proyecto aplica el principio de la fuerza magnética sobre materiales magnetizables en campos no uniformes (magnetoforesis) para diseñar y simular un separador electromagnético. Mediante cálculo analítico y simulación por elementos finitos se determina en qué región del agua el dispositivo puede capturar las partículas y cuánta energía requiere."),
  H2("Alcances y limitaciones"),
  P([b("Alcances. "), r("Se diseña el electroimán y el conjunto del separador, con planos técnicos y presupuesto. Se simulan el campo magnético y la fuerza sobre las partículas en tres configuraciones de núcleo y tres corrientes. Se valida el modelo con la solución analítica y con un segundo software (FEMM 4.2). Por último, se determinan la distancia de captura y la potencia requerida.")]),
  P([b("Limitaciones. "), r("El trabajo es exclusivamente computacional: no se construye un prototipo físico. Se asume agua en reposo (sin corrientes ni turbulencia), partículas esféricas de radio único (1 mm) y un recubrimiento de magnetita ya aplicado, con susceptibilidad efectiva χ = 0.5. El hierro del núcleo se modela con permeabilidad lineal (μr = 1000), lo cual es válido mientras no se sature (se verificó B < 0.52 T frente a 1.5 T de saturación). No se incluye un análisis económico de implementación a gran escala ni el proceso químico de recubrimiento.")]),
  H2("Objetivos"),
  P([b("Objetivo general. "), r("Diseñar y validar, mediante simulación por elementos finitos, un electroimán con núcleo ferromagnético capaz de capturar microplásticos recubiertos con magnetita en agua.")]),
  P0([b("Objetivos específicos:")]),
  li("obj", "Calcular el campo magnético B y la fuerza magnetoforética sobre una partícula de 1 mm de radio para corrientes de 1, 2 y 3 A en tres configuraciones de núcleo."),
  li("obj", "Determinar la distancia máxima de captura de cada configuración, definida como la distancia a la que la fuerza magnética iguala el peso aparente de la partícula."),
  li("obj", "Cuantificar la potencia eléctrica requerida y la relación entre el alcance de captura y la potencia consumida."),
  li("obj", "Valorar cualitativamente la viabilidad, la escalabilidad y la sostenibilidad del diseño frente a los métodos convencionales de remoción."),
  H2("Antecedentes"),
  P("Nomura et al. (2022) separaron microplásticos del agua de mar mediante una fuerza electromagnética. Generaron una fuerza de Lorentz sobre el medio conductor y comprobaron que el electromagnetismo puede desplazar y concentrar partículas plásticas en un medio acuático. A diferencia de ese enfoque, que no requiere recubrimiento pero sí campos superconductores intensos, el presente proyecto actúa directamente sobre partículas magnetizadas con un electroimán convencional."),
  P("Zhang et al. (2023) removieron microplásticos de PVC con un filtro magnético de alto gradiente. Adhirieron partículas de Fe₃O₄ a los microplásticos y alcanzaron campos de 4 a 8 T cerca de una matriz de alambres magnéticos, con eficiencias de remoción de hasta 100 %. Este estudio respalda el uso de magnetita como recubrimiento y muestra que el gradiente de campo, más que su intensidad, determina la captura, idea central del presente diseño."),
  P("Gaß et al. (2024) estudiaron la remoción magnética de micro y nanoplásticos de 100 nm a 100 µm con nanopartículas superparamagnéticas de óxido de hierro y encontraron que el tamaño de la partícula influye en la eficiencia de separación. Este resultado se relaciona con el análisis de la velocidad de migración en función del tamaño que se desarrolla en la sección de resultados."),
  H2("Marco teórico"),
  H3("Fuerza sobre una partícula magnetizable"),
  P("El dispositivo opera con corriente continua, por lo que el fenómeno es magnetostático: no intervienen la inducción ni la ley de Faraday. Una partícula de volumen V y susceptibilidad χm adquiere en un campo B un momento magnético inducido (Griffiths, 2017):"),
  EQ("m=", frac(chiV(), mu0()), "B"),
  P0("Como el momento es inducido, su energía es U = −χmVB²/(2μ0) y la fuerza resulta:"),
  EQ("F=", frac(chiV(), [m("2"), mu0()]), "∇(", sup("B", "2"), ")"),
  P0("Un campo intenso pero uniforme no ejerce fuerza: lo que importa es su gradiente. Sobre el eje de una bobina, donde B solo varía con z, la ecuación 2 se reduce a:"),
  EQ(sub("F", "z"), "=", frac(chiV(), mu0()), "B", frac("dB", "dz")),
  H3("Campo de un solenoide y efecto del núcleo"),
  P0("En el interior de un solenoide largo el campo es B = μ0nI, con n = N/L (Serway & Jewett, 2018). Fuera de la bobina, sobre su eje y a una distancia z de su extremo, el campo de un solenoide finito de radio a es:"),
  EQ("B(z)=", frac([mu0(), m("nI")], "2"), "[", frac("z+L", sqrt([sup("(z+L)", "2"), m("+"), sup("a", "2")])), "−", frac("z", sqrt([sup("z", "2"), m("+"), sup("a", "2")])), "]"),
  P0("Un núcleo ferromagnético de permeabilidad relativa μr concentra el flujo (B = μ0μrH). Sin embargo, en un núcleo abierto la ganancia real es mucho menor que μr debido al campo de desmagnetización, que depende de la relación longitud/diámetro del núcleo. Por eso se requiere una simulación numérica para cuantificarla."),
  H3("Condición de captura"),
  P0("Para que el electroimán, ubicado sobre la superficie del agua, levante la partícula, la fuerza magnética debe superar su peso aparente:"),
  EQ(sub("F", "z"), "≥", sub("P", "ap"), "=(", sub("ρ", "p"), "−", sub("ρ", "w"), ")Vg"),
  P0("Al reemplazar la ecuación 3 en la ecuación 5, el volumen V se cancela:"),
  EQ("B", frac("dB", "dz"), "≥", frac([mu0(), m("("), sub("ρ", "p"), m("−"), sub("ρ", "w"), m(")g")], sub("χ", "m")), "=4.98×", sup("10", "−3"), " ", sup("T", "2"), "/m"),
  P("Por tanto, para partículas esféricas el criterio de captura no depende del tamaño, sino solo del producto B·dB/dz. El tamaño sí determina la velocidad con la que la partícula llega a la bobina, porque el arrastre viscoso (ley de Stokes) es proporcional al radio:"),
  EQ("v=", frac([m("2"), sup("r", "2")], "9η"), "(", frac(sub("χ", "m"), mu0()), "B", frac("dB", "dz"), "−Δρg)"),
];

const t1 = tabla("Variables del marco teórico y sus unidades en el SI", ["Símbolo", "Descripción", "Unidad (SI)"], [
  ["F", "Fuerza magnética", "N"], ["m", "Momento magnético inducido", "A·m²"], ["B", "Densidad de flujo magnético", "T"],
  ["χm", "Susceptibilidad magnética efectiva", "adimensional"], ["V", "Volumen de la partícula", "m³"],
  ["μ0", "Permeabilidad del vacío (4π×10⁻⁷)", "H/m"], ["μr", "Permeabilidad relativa del núcleo", "adimensional"],
  ["n, N", "Densidad de espiras / número de espiras", "m⁻¹ / adimensional"], ["I", "Corriente eléctrica", "A"],
  ["L, a", "Longitud y radio de la bobina", "m"], ["z", "Distancia al extremo de la bobina", "m"],
  ["ρp, ρw", "Densidad de la partícula / del agua", "kg/m³"], ["g", "Aceleración de la gravedad", "m/s²"],
  ["η, v", "Viscosidad del agua / velocidad de la partícula", "Pa·s / m/s"],
], [1500, 5000, 2500]);
intro.push(P("Las variables de las ecuaciones 1 a 7 se resumen en la Tabla 1."), ...t1.out);

// =====================================================================
// METODOLOGÍA
// =====================================================================
const t2 = tabla("Parámetros de diseño del electroimán y de la partícula", ["Parámetro", "Símbolo", "Valor", "Unidad"], [
  ["Número de espiras", "N", "1000", "—"], ["Longitud del bobinado", "L", "100", "mm"],
  ["Radio interno / externo del bobinado", "a", "16.5 / 23.5", "mm"], ["Alambre de cobre esmaltado", "AWG 20", "Ø 0.81", "mm"],
  ["Núcleo de acero SAE 1020", "μr", "1000 (Ø 30 mm)", "—"], ["Punta cónica (configuración C)", "—", "Ø 30 → Ø 10, largo 10", "mm"],
  ["Corriente continua", "I", "1, 2, 3", "A"], ["Radio de la partícula", "r", "1", "mm"],
  ["Susceptibilidad efectiva (plástico + Fe₃O₄)", "χm", "0.5", "—"], ["Densidad de la partícula / del agua", "ρp / ρw", "1200 / 998", "kg/m³"],
], [3900, 1300, 2300, 1500]);

const t3 = tabla("Materiales, instrumentos y presupuesto estimado del dispositivo diseñado", ["N.°", "Descripción", "Cant.", "Costo (S/)"], [
  ["1", "Alambre de cobre esmaltado AWG 20 (≈ 126 m)", "0.6 kg", "45.00"],
  ["2", "Barra de acero SAE 1020, Ø 30 × 110 mm (torneado)", "1", "20.00"],
  ["3", "Carrete impreso en 3D (PLA)", "1", "15.00"],
  ["4", "Fuente DC regulable 0–30 V / 5 A", "1", "180.00"],
  ["5", "Multímetro digital", "1", "50.00"],
  ["6", "Planchas de acrílico de 4 mm (canal y bandeja)", "2", "60.00"],
  ["7", "Perfil de aluminio 20×20 mm (0.5 m) y escuadras", "1", "35.00"],
  ["8", "Polvo de magnetita Fe₃O₄", "100 g", "25.00"],
  ["9", "Fragmentos de plástico (PE/PS) para ensayo", "1 bolsa", "10.00"],
  ["10", "Cables, borneras e interruptor", "1 juego", "20.00"],
  ["11", "Software: Python 3, scikit-fem, FEMM 4.2", "—", "0.00"],
  ["", "Total", "", "460.00"],
], [700, 5300, 1300, 1700], "Precios referenciales del mercado local (Lima, 2026). El software empleado es libre y gratuito.");

const metodo = [
  H1("Metodología"),
  H2("Diseño del dispositivo"),
  P("El separador está formado por un electroimán montado sobre un brazo de aluminio, un canal de acrílico por el que circula el agua con las partículas y una bandeja colectora (Anexo A, Figura A2). El electroimán consta de un núcleo de acero SAE 1020 de 30 mm de diámetro, un carrete impreso en 3D y un bobinado de 1000 espiras de alambre AWG 20 (Anexo A, Figura A1). Su cara inferior se ubica al nivel de la superficie del agua. Con la bobina energizada, las partículas suben hacia el núcleo; luego el brazo se desplaza sobre la bandeja y, al cortar la corriente, las partículas caen y se recolectan."),
  P("La geometría de la bobina se definió con las ecuaciones 3 y 4 y se optimizó comparando tres configuraciones: A, núcleo de aire; B, núcleo de hierro cilíndrico; y C, núcleo de hierro con una punta cónica de 10 mm que reduce el diámetro de 30 a 10 mm para concentrar el flujo. Los parámetros se resumen en la Tabla 2."),
  ...t2.out,
  P([b("Software. "), r("La simulación se realizó con el método de elementos finitos en 2D axisimétrico, programado en Python 3 con la librería scikit-fem (Gustafsson & McBain, 2020). Este método es el mismo que emplean COMSOL Multiphysics y ANSYS Maxwell. Los resultados se verificaron de forma independiente en FEMM 4.2 (Meeker, 2015), un software libre de elementos finitos para magnetostática. Los planos técnicos (Anexo A) se elaboraron con Python (Matplotlib) siguiendo las normas ISO 128 de representación y la ISO 7200 para el cajetín, con cotas en milímetros.")]),
  H2("Materiales e instrumentos"),
  P("La Tabla 3 detalla los materiales e instrumentos necesarios para implementar el dispositivo diseñado, junto con su presupuesto estimado."),
  ...t3.out,
  H2("Procedimientos"),
  P0("La simulación se desarrolló en la siguiente secuencia:"),
  li("proc", [b("Modelo analítico. "), r("Se calcularon B(z) y la fuerza con las ecuaciones 3 y 4 para el núcleo de aire, como referencia de validación.")]),
  li("proc", [b("Formulación numérica. "), r("Se resolvió la ecuación de Ampère en 2D axisimétrico, −∇·[1/(μr)∇ψ] = Jφ, con ψ = r·Aφ, cuyas curvas de nivel son las líneas de campo. Se usaron elementos triangulares de segundo orden y un dominio de 0.45 m con ψ = 0 en la frontera.")]),
  li("proc", [b("Geometría y materiales. "), r("Se definieron la bobina como región de densidad de corriente J = NI/(área), el núcleo con μr = 1000 y el agua con μr = 1. La malla tiene 0.5 mm en la zona de trabajo y crece de forma gradual hacia la frontera.")]),
  li("proc", [b("Cálculo del campo y del gradiente. "), r("Se evaluó B en el eje entre 0.5 y 80 mm de la cara del dispositivo. El gradiente dB/dz se obtuvo por diferencia central con un paso de 1 mm.")]),
  li("proc", [b("Fuerza y captura. "), r("Se calculó Fz con la ecuación 3 y se buscó la mayor distancia que cumple la ecuación 5 (distancia de captura).")]),
  li("proc", [b("Validación. "), r("El caso de núcleo de aire se comparó con la solución analítica. Los tres escenarios se reprodujeron en FEMM 4.2 y se realizó un estudio de convergencia de malla (1.0, 0.5 y 0.25 mm).")]),
  li("proc", [b("Evaluación energética. "), r("Se calculó la resistencia de la bobina, R = ρCu·ℓ/A, y la potencia, P = I²R, para cada corriente.")]),
];

// =====================================================================
// RESULTADOS
// =====================================================================
const t4 = tabla("Validación del modelo: núcleo de aire a 10 mm de la cara de la bobina", ["I (A)", "B analítico (mT)", "B FEM (mT)", "B FEMM (mT)", "F analítica (N)", "F FEM (N)", "F FEMM (N)"], [
  ["1", "3.354", "3.355", "3.36", "1.245×10⁻⁶", "1.245×10⁻⁶", "1.250×10⁻⁶"],
  ["2", "6.708", "6.710", "6.72", "4.979×10⁻⁶", "4.976×10⁻⁶", "5.001×10⁻⁶"],
  ["3", "10.062", "10.065", "10.07", "1.120×10⁻⁵", "1.120×10⁻⁵", "1.125×10⁻⁵"],
], [800, 1350, 1200, 1250, 1500, 1450, 1450], "FEM: elementos finitos en Python (este trabajo). Diferencia FEM–analítico: 0.02 % en B y 0.05 % en F. En los 63 puntos simulados (3 configuraciones × 3 corrientes × 7 distancias), FEMM difiere de FEM en 1.1 % como máximo en B y en 1.0 % en promedio en F.");

const t5 = tabla("Campo, gradiente y fuerza a 10 mm de la cara del dispositivo", ["Config.", "I (A)", "B (mT)", "dB/dz (T/m)", "Fz (N)", "Fz / Pap"], [
  ["A", "1", "3.35", "0.223", "1.25×10⁻⁶", "0.15"], ["A", "2", "6.71", "0.445", "4.98×10⁻⁶", "0.60"], ["A", "3", "10.06", "0.668", "1.12×10⁻⁵", "1.35"],
  ["B", "1", "18.16", "0.973", "2.94×10⁻⁵", "3.55"], ["B", "2", "36.32", "1.945", "1.18×10⁻⁴", "14.19"], ["B", "3", "54.48", "2.918", "2.65×10⁻⁴", "31.92"],
  ["C", "1", "16.51", "1.448", "3.99×10⁻⁵", "4.80"], ["C", "2", "33.03", "2.896", "1.59×10⁻⁴", "19.20"], ["C", "3", "49.54", "4.344", "3.59×10⁻⁴", "43.20"],
], [1300, 1000, 1500, 1700, 1900, 1600], "Pap = 8.30×10⁻⁶ N. Para la configuración C, la distancia se mide desde la punta del cono. Fz/Pap > 1 indica captura.");

const t6 = tabla("Distancia máxima de captura y potencia eléctrica", ["Config.", "I (A)", "Potencia (W)", "Distancia de captura (mm)", "Alcance / potencia (mm/W)"], [
  ["A", "1", "4.2", "No captura", "—"], ["A", "2", "16.7", "5.7", "0.34"], ["A", "3", "37.6", "12.3", "0.33"],
  ["B", "1", "4.2", "21.5", "5.12"], ["B", "2", "16.7", "33.0", "1.98"], ["B", "3", "37.6", "40.6", "1.08"],
  ["C", "1", "4.2", "18.5", "4.40"], ["C", "2", "16.7", "28.5", "1.71"], ["C", "3", "37.6", "35.7", "0.95"],
], [1300, 1000, 1700, 2600, 2400], "R = 4.17 Ω (calculada) y 4.18 Ω (FEMM). Inductancia según FEMM: 11.7 mH (A), 92.8 mH (B) y 97.2 mH (C).");

const t7 = tabla("Velocidad de migración según el tamaño de la partícula (configuración B, 2 A, a 10 mm)", ["Radio de la partícula", "Velocidad (ecuación 7)", "Tiempo para recorrer 10 mm"], [
  ["50 µm", "14.5 mm/s", "0.7 s"], ["5 µm", "0.145 mm/s", "69 s"], ["0.5 µm", "1.45 µm/s", "1.9 h"],
], [2800, 3000, 3200], "η = 1.0×10⁻³ Pa·s. La ley de Stokes es válida para número de Reynolds ≲ 1, lo que se cumple en estos tamaños.");


const fVal = figura("figuras/fig_validacion.png", "Campo en el eje de la bobina de núcleo de aire: simulación FEM frente a la solución analítica (I = 3 A)", null, 520);
const fMap = figura("figuras/fig_mapas_campo.png", "Mapas de |B| y líneas de campo para las tres configuraciones (I = 3 A)", "Simulación FEM en Python, sección axisimétrica reflejada. El rectángulo naranja es el bobinado, la línea discontinua el núcleo y el punto rojo la posición de referencia de la partícula (10 mm).", 600);
const fFemm = figura("figuras/femm_mapa_C.png", "Densidad de flujo |B| calculada en FEMM 4.2 para la configuración C (I = 3 A)", "Captura del posprocesador de FEMM (semiplano r ≥ 0). Las líneas negras son líneas de campo.", 520);
const fCor = figura("figuras/fig_fuerza_vs_corriente.png", "Fuerza magnética a 10 mm en función de la corriente", null, 540);
const fDist = figura("figuras/fig_fuerza_vs_distancia.png", "Fuerza magnética en función de la distancia a la cara del electroimán (I = 3 A)", "La línea discontinua es el peso aparente; la intersección de cada curva con ella es la distancia de captura.", 560);

const resultados = [
  H1("Resultados"),
  H2("Validación del modelo"),
  P(`El campo calculado por elementos finitos para el núcleo de aire coincide con la solución analítica en todo el eje (Figura ${fVal.n}), con una diferencia de 0.02 % en B y de 0.05 % en la fuerza (Tabla ${t4.n}). FEMM 4.2, que usa un mallador y un solucionador distintos, reproduce los resultados con una diferencia máxima de 1.1 % en B y una media de 1.0 % en la fuerza. En el estudio de convergencia (configuración B, 3 A, 10 mm), la fuerza fue de 2.667×10⁻⁴, 2.649×10⁻⁴ y 2.645×10⁻⁴ N para mallas de 1.0, 0.5 y 0.25 mm, una variación de solo 0.17 % entre las dos más finas. Además, el campo en el centro del núcleo fue como máximo 0.51 T, por debajo de la saturación del acero (≈ 1.5 T), lo que justifica el modelo lineal.`),
  ...fVal.out,
  ...t4.out,
  H2("Distribución del campo magnético"),
  P(`La Figura ${fMap.n} muestra que el núcleo de hierro concentra las líneas de campo en su interior y las proyecta hacia el agua. A 10 mm de la cara, B pasa de 10.1 mT (núcleo de aire) a 54.5 mT (núcleo cilíndrico) con la misma corriente de 3 A: una ganancia de 5.4 veces, muy inferior a μr = 1000 debido al campo de desmagnetización de un núcleo abierto con L/D = 3.3. La Figura ${fFemm.n} confirma esta distribución en FEMM.`),
  ...fMap.out,
  ...fFemm.out,
  H2("Fuerza magnética y efecto de la corriente"),
  P(`La Tabla ${t5.n} y la Figura ${fCor.n} muestran que la fuerza crece con el cuadrado de la corriente (F ∝ I²), ya que tanto B como dB/dz son proporcionales a I. A 10 mm, el núcleo de aire solo supera el peso aparente con 3 A (Fz/Pap = 1.35), mientras que el núcleo cilíndrico lo supera 3.6 veces con apenas 1 A. La fuerza aumenta 24 veces con el núcleo cilíndrico y 32 veces con la punta cónica respecto al núcleo de aire.`),
  ...t5.out,
  ...fCor.out,
  H2("Distancia de captura y consumo energético"),
  P(`La Figura ${fDist.n} revela un comportamiento distinto en cada configuración. Con el núcleo cilíndrico, la fuerza es máxima a unos 7 mm de la cara y no en contacto con ella: junto a una cara plana y ancha el campo es casi uniforme y su gradiente es pequeño. La punta cónica corrige esto y concentra el gradiente junto a la cara (1.35×10⁻³ N a 2.5 mm, 8 veces más que el núcleo cilíndrico), pero su campo decae más rápido y su alcance es menor. La Tabla ${t6.n} cuantifica este compromiso: el núcleo cilíndrico es el de mayor alcance, y la punta cónica, el de mayor fuerza de retención cerca de la cara.`),
  ...fDist.out,
  ...t6.out,
  P(`En el aspecto energético, la potencia (P = I²R) y la fuerza crecen ambas con I², por lo que aumentar la corriente no mejora la eficiencia: el alcance por vatio disminuye al subir la corriente (Tabla ${t6.n}). La mejora real proviene de la geometría. El núcleo de hierro alcanza con 1 A (4.2 W) una distancia de captura de 21.5 mm, casi el doble que el núcleo de aire con 3 A (12.3 mm, 37.6 W), es decir, con 9 veces menos potencia.`),
  H2("Discusión"),
  P(`Zhang et al. (2023) emplearon campos de 4 a 8 T en un filtro de alto gradiente, mientras que el diseño propuesto opera con solo 18 a 55 mT a 10 mm. Esta diferencia se explica por la ecuación 6: para partículas esféricas, la captura no depende de la intensidad del campo ni del tamaño, sino del producto B·dB/dz, que en este diseño basta para partículas de 1 mm en agua en reposo. Sin embargo, la ecuación 7 indica que la velocidad de migración es proporcional a r² (Tabla ${t7.n}): una partícula de 50 µm recorre 10 mm en 0.7 s, una de 5 µm tarda 69 s y una de 0.5 µm, casi 2 h. Esto coincide con Gaß et al. (2024), quienes observaron que la eficiencia de separación depende del tamaño. Para fracciones finas o con flujo de agua se requieren los gradientes muy superiores de los filtros de alto gradiente (Zhang et al., 2023).`),
  ...t7.out,
  P("En comparación con Nomura et al. (2022), que actúan sobre el medio mediante la fuerza de Lorentz con imanes superconductores, el diseño propuesto requiere el paso previo de recubrimiento con magnetita, pero opera con una fuente de 12 V y menos de 40 W, lo que favorece su implementación en laboratorio y su escalamiento modular mediante varias bobinas en serie a lo largo de un canal."),
];

// =====================================================================
// CONCLUSIONES Y RECOMENDACIONES
// =====================================================================
const concl = [
  H1("Conclusiones y recomendaciones"),
  H2("Conclusiones"),
  li("conc", "Se calcularon el campo y la fuerza magnetoforética en tres configuraciones (objetivo 1). El modelo de elementos finitos coincidió con la solución analítica (0.05 %) y con FEMM 4.2 (1.0 % en promedio), lo que valida la aplicación de F = (χmV/2μ0)∇(B²) a este dispositivo."),
  li("conc", "La distancia de captura de una partícula de 1 mm (objetivo 2) fue de 12.3 mm con núcleo de aire a 3 A, y de 21.5, 33.0 y 40.6 mm con núcleo de hierro a 1, 2 y 3 A. El núcleo ferromagnético multiplica B por 5.4 y la fuerza por 24, porque esta depende del producto B·dB/dz."),
  li("conc", "La potencia requerida (objetivo 3) va de 4.2 a 37.6 W. Como la fuerza y la potencia escalan ambas con I², la eficiencia mejora con la geometría y no con la corriente: el núcleo de hierro a 1 A supera en alcance al núcleo de aire a 3 A con 9 veces menos potencia."),
  li("conc", "En lo cualitativo (objetivo 4), el diseño es viable, de bajo costo (≈ S/ 460), sin químicos durante la separación y escalable mediante módulos en serie. Su principal limitación es la dependencia del recubrimiento de magnetita y la lentitud de captura de partículas menores a 5 µm."),
  li("conc", "Se recomienda el núcleo cilíndrico operando a 2 A (16.7 W, 33 mm de alcance) para canales de hasta 3 cm de profundidad, y la punta cónica cuando se requiera una mayor fuerza de retención junto a la cara."),
  H2("Recomendaciones"),
  li("rec", "Construir el prototipo de los planos del Anexo A y medir B con un teslámetro para validar experimentalmente la simulación."),
  li("rec", "Incluir la curva B-H no lineal del acero y la saturación para corrientes mayores a 3 A, y evaluar imanes permanentes de NdFeB como alternativa sin consumo continuo."),
  li("rec", "Extender el modelo a flujo de agua (acoplamiento con dinámica de fluidos) y a partículas irregulares (fibras y películas) con distribución de tamaños."),
  li("rec", "Estudiar experimentalmente la susceptibilidad efectiva real del compuesto plástico–magnetita, ya que la fuerza es directamente proporcional a χm."),
  li("rec", "Evaluar un arreglo de varias bobinas con polaridades alternadas a lo largo del canal para aumentar el gradiente y el área de captura."),
];

// =====================================================================
// REFERENCIAS (APA 7, sangría francesa)
// =====================================================================
const ref = (parts) => new Paragraph({ indent: { left: 720, hanging: 720 }, spacing: { line: DOUBLE }, children: parts });
const refs = [
  H1("Referencias"),
  ref([r("Gaß, H., Kloos, T. M., Höfling, A., Müller, L., Rockmann, L., Schubert, D. W., & Halik, M. (2024). Magnetic removal of micro- and nanoplastics from water—From 100 nm to 100 µm debris size. "), i("Small, 20"), r("(10), 2305467.")]),
  ref([r("Griffiths, D. J. (2017). "), i("Introduction to electrodynamics"), r(" (4.ª ed.). Cambridge University Press.")]),
  ref([r("Gustafsson, T., & McBain, G. D. (2020). scikit-fem: A Python package for finite element assembly. "), i("Journal of Open Source Software, 5"), r("(52), 2369.")]),
  ref([r("Meeker, D. (2015). "), i("Finite element method magnetics: Version 4.2 user’s manual"), r(". https://www.femm.info")]),
  ref([r("Nomura, N., Mishima, F., & Nishijima, S. (2022). Separation of microplastics from sea water by means of electromagnetic force. "), i("IEEE Transactions on Applied Superconductivity, 32"), r("(6).")]),
  ref([r("Serway, R. A., & Jewett, J. W. (2018). "), i("Física para ciencias e ingeniería"), r(" (Vol. 2, 10.ª ed.). Cengage Learning.")]),
  ref([r("Zhang, S., Shi, C., Nie, Y., Xing, B., Wen, X., & Cheng, S. (2023). Separation experiment and mechanism study on PVC microplastics removal from aqueous solutions using high-gradient magnetic filter. "), i("Journal of Water Process Engineering, 51"), r(", 103495.")]),
  ref([yellow("[Agregar al menos 3 fuentes de la biblioteca virtual UTP — requisito de la rúbrica]")]),
];

// =====================================================================
// ANEXOS
// =====================================================================
const a1 = figura("figuras/plano_01_electroiman.png", "Plano 01: electroimán con núcleo de hierro (escala 1:1 en el PDF original)", null, 570, "A1");
const a2 = figura("figuras/plano_02_conjunto.png", "Plano 02: conjunto del separador (escala 1:4 en el PDF original)", "Las versiones en PDF de ambos planos, imprimibles a escala real en A4, están en la carpeta figuras/.", 700, "A2");
const fC1 = figura("figuras/femm_mapa_A.png", "Modelo en FEMM 4.2: configuración A, núcleo de aire (I = 3 A)", null, 480, "C1");
const fC2 = figura("figuras/femm_mapa_B.png", "Modelo en FEMM 4.2: configuración B, núcleo de hierro cilíndrico (I = 3 A)", null, 480, "C2");

const anexosPlanos = [
  new Paragraph({ heading: HeadingLevel.HEADING_1, children: [r("Anexos")] }),
  H2("Anexo A. Planos del dispositivo"),
  ...a1.out,
  ...a2.out,
];
const anexosResto = [
  H2("Anexo B. Enlace al video de demostración"),
  P0([r("Video de la simulación (modelo, solución y resultados en FEMM 4.2 y Python): "), yellow("[pegar enlace]")]),
  H2("Anexo C. Evidencias del desarrollo de la simulación"),
  P0("El proyecto es exclusivamente computacional, por lo que las evidencias corresponden al modelo de simulación. Los archivos fuente (scripts de Python, modelos .fem de FEMM y resultados en CSV) se incluyen en la carpeta del proyecto."),
  ...fC1.out,
  ...fC2.out,
];

// =====================================================================
const numCfg = (ref, text = "%1.") => ({ reference: ref, levels: [{ level: 0, format: LevelFormat.DECIMAL, text, alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] });
const header = new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: SZ })] })] });
const portrait = { page: { size: { width: PAGE_W, height: PAGE_H }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } } };

const doc = new Document({
  creator: "Grupo 7",
  title: "Diseño y simulación de un electroimán con núcleo ferromagnético que captura microplásticos magnetizados en agua",
  styles: {
    default: { document: { run: { font: FONT, size: SZ } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: SZ, bold: true }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 240, after: 0, line: DOUBLE }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: SZ, bold: true }, paragraph: { spacing: { before: 120, after: 0, line: DOUBLE }, keepNext: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: SZ, bold: true, italics: true }, paragraph: { spacing: { before: 0, after: 0, line: DOUBLE }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [numCfg("obj"), numCfg("proc"), numCfg("conc"), numCfg("rec")] },
  sections: [
    { properties: portrait, headers: { default: header }, children: [...cabecera, ...resumen, ...intro, ...metodo, ...resultados, ...concl, ...refs] },
    { properties: { page: { size: { width: PAGE_W, height: PAGE_H, orientation: PageOrientation.LANDSCAPE }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } } }, headers: { default: header }, children: anexosPlanos },
    { properties: portrait, headers: { default: header }, children: anexosResto },
  ],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync("Paper_Separador_Electromagnetico.docx", buf);
  console.log("OK: Paper_Separador_Electromagnetico.docx");
});
