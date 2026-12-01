# Cambios respecto al original

Archivos:
- `original.docx`: copia del documento entregado (sin tocar)
- `Proyecto_Electromagnetismo_v2.docx` / `.pdf`: versión mejorada
- `calculos.py`: todos los números del informe (`python calculos.py`)
- `build.js`: genera el .docx (`node build.js`)

## Errores de física corregidos
1. **Factor 1/2 en la fuerza:** para un momento inducido, F = (χV/2μ₀)∇(B²). Sin el 1/2, la fuerza se duplica.
2. **Campo fuera de la bobina:** B = μ₀nI es el campo *dentro* de un solenoide largo, y además es uniforme, así que no produce fuerza. Se reemplazó por el campo en el eje de un solenoide finito, frente a su extremo.
3. **∇(B²) ≈ B²/z** no tiene base física. Ahora el gradiente se calcula a partir de B(z).
4. **Ejercicio 2:** la cuenta daba 2.8×10⁻⁶ N, no 4.2×10⁻⁶ N. Las unidades decían "T²/T" en lugar de "T²/m". El supuesto del 50 % y el 20 % era arbitrario.
5. **Marco teórico:** decía "inducción electromagnética", pero el principio es magnetostática/magnetoforesis.
6. **Unidad de m:** es A·m², no "ampere por metro cuadrado".
7. **Peso:** se afirmaba que la fuerza supera el peso, pero nunca se calculaba. Ahora sí se calcula.

## Contenido nuevo
- Peso aparente, distancia de captura, consumo energético (objetivo específico 2), conclusiones y recomendaciones.
- Índice automático, ecuaciones nativas editables (ya no son imágenes) y citas en el texto.

## Supuestos nuevos (revisar con el grupo)
- Radio de la bobina R = 2 cm, densidad de la partícula 1200 kg/m³, alambre AWG 20.

## PENDIENTE: lo tiene que hacer el grupo
- **Tabla 9 (COMSOL):** los valores "simulados" del original coincidían en menos del 5 % con una fórmula que está unas 20 veces por encima del campo real. Hay que correr la simulación y poner los resultados reales.
- **Referencias por verificar:** Ojeda-López & Martínez-García (2025) y El-Safty et al. (2020). No pude confirmar que existan. Revisen el DOI o el enlace.
- La fecha de la portada sigue siendo "Septiembre 2026".
