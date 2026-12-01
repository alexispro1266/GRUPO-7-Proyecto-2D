# Simulador web – Separador electromagnético (Grupo 7)

Demostración interactiva para la sustentación. Es la app web del grupo, pero ahora calcula con **los resultados de la simulación por elementos finitos del proyecto**, así que coincide con el paper.

## Cómo abrirlo
Doble clic en `Abrir_Simulador.bat` o abrir `index.html` en Chrome o Edge. **Funciona sin internet**: Tailwind (compilado en `css/tailwind.css`), Chart.js (`js/vendor/`) y los íconos (Lucide, incrustados) van dentro de la carpeta. Sin conexión solo cambia la fuente tipográfica por la del sistema. No hace falta instalar nada.

Puedes abrirlo directamente en un caso concreto, por ejemplo:
- `index.html?esc=A` → núcleo de aire
- `index.html?esc=C&I=3` → punta cónica a 3 A
- `index.html?tab=tab-validation` → abre la pestaña de validación

## Durante la exposición
- **Sonda:** al pasar el mouse por el agua se ven |B|, la fuerza magnética, F/peso y una flecha con la fuerza neta en ese punto (verde si la partícula sube, roja si se hunde).
- **Pantalla completa:** botón junto a "Cámara lenta", o tecla `F`.
- **Atajos:** `Espacio` pausa · `R` reinicia las partículas · `1` `2` `3` cambian de núcleo.
- Las partículas empiezan siempre en las mismas posiciones, así que las comparaciones entre configuraciones son justas.

## Exportar a Excel
El botón **Exportar Excel** descarga un libro `.xlsx` con los valores actuales del simulador:
| Hoja | Contenido |
|---|---|
| Resumen | Parámetros, resultados en la distancia d (con F/peso y "¿Se captura?" como fórmulas) y comparación de las tres configuraciones. |
| Fuerza vs distancia | B y F sobre el eje de 2 a 40 mm para los tres núcleos. Las celdas en verde indican que la fuerza supera el peso. |
| Fuerza vs corriente | F de 0 a 4 A, más la tensión y la potencia (calculadas con fórmulas). |
| Validación | Comparación del FEM con la solución analítica y con FEMM 4.2, incluida la diferencia media. |

Tiene encabezados de color, bordes, filas alternadas, encabezado fijo al desplazarse y está listo para imprimir en A4 horizontal. Se genera con ExcelJS (`js/vendor/`), sin internet.

## Qué muestra
| Pestaña | Contenido |
|---|---|
| Simulación | Corte del canal (120 mm × 25 mm de agua, como el plano 02) con el electroimán encima. Muestra el mapa de \|B\| y las líneas de campo del FEM, la **zona de captura** (donde F ≥ peso aparente) y 60 partículas que se mueven a su velocidad terminal real. La animación va en cámara lenta. |
| Gráficas | F vs. I y F vs. d para las tres configuraciones, con la línea del peso aparente, y la potencia P = I²R. |
| Validación | FEM vs. solución analítica (error < 0,1 %) y Python vs. FEMM 4.2 (diferencia media de 0,9 %). |
| Ecuaciones | El modelo físico del paper. |

Para la exposición sugiero esta secuencia: núcleo de aire (casi no captura) → núcleo de hierro (captura hasta 33 mm) → punta cónica. Después, cambiar el radio de la partícula para mostrar que la captura no depende del tamaño, solo la velocidad.

## Cómo funciona
- `js/datos_fem.js` contiene el campo (B en el eje y el mapa Br, Bz en el agua) de las tres configuraciones, calculado a 1 A con N = 1000. El modelo es lineal, así que el simulador escala B con (N/1000)·I.
- `js/physics.js` calcula la fuerza F = (χV/2μ₀)∇(B²), la condición de captura, la velocidad terminal (arrastre de Schiller–Naumann) y la potencia. R de la bobina = 4,18 Ω (dato de FEMM).
- Si cambian la geometría en `simulacion/sim_fem.py`, regeneren los datos con:
  ```
  .venv\Scripts\python simulador_web\exportar_datos.py
  ```

## Cambios respecto a la versión anterior
1. **Se quitó la tabla "Validación COMSOL".** Tenía números fijos en el código que no salían de ninguna simulación. En su lugar va la validación real contra la solución analítica y contra FEMM.
2. El campo ya no sale de B = μ₀nI ni de factores de caída puestos a mano, sino del FEM.
3. Se agregó el selector de núcleo (aire, hierro, punta cónica), que es el resultado central del paper.
4. Se unificaron los datos de la partícula con el paper: ρ = 1200 kg/m³, χ = 0,5 y la misma ecuación de fuerza.
5. Se quitó la versión duplicada en Streamlit (`app.py` y `physics.py`), que usaba otros parámetros.
6. El aviso de saturación indica cuándo el campo en el núcleo se acerca a 1,5 T.
