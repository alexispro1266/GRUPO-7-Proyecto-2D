# Proyecto final – Separador electromagnético de microplásticos (Grupo 7)

## Entregable
- **`Paper_Separador_Electromagnetico.pdf` / `.docx`**: el artículo final, con la estructura del Anexo 1 y formato APA 7.

## Carpetas
| Carpeta / archivo | Contenido |
|---|---|
| `simulacion/sim_fem.py` | Simulación FEM 2D axisimétrica en Python (scikit-fem): 3 configuraciones × 3 corrientes. Hace también la validación y el estudio de convergencia. |
| `simulacion/femm_bobina.py` | El mismo modelo en FEMM 4.2 (abre FEMM, resuelve y guarda capturas). Los modelos `.fem` quedan en `simulacion/femm/` y se pueden abrir y mostrar en FEMM. |
| `diseno/planos.py` | Genera los planos técnicos (A4, ISO 128 / ISO 7200). |
| `figuras/` | Gráficas, mapas de campo, capturas de FEMM y planos (PNG y PDF a escala). |
| `resultados/` | CSV con todos los valores: `resultados_fem.csv`, `femm_resultados.csv`, `validacion.csv`, `convergencia.csv`. |
| `build_paper.js` | Genera el .docx del paper (`node build_paper.js`). |
| `simulador_web/` | Simulador interactivo para la sustentación (abrir `index.html`). Usa los datos del FEM; ver su README. |
| `Presentacion_Separador_Electromagnetico.pptx` | Diapositivas de la sustentación (`presentacion/build_ppt.js`). |
| `original.docx`, `Proyecto_Electromagnetismo_v2.*` | El avance original y la versión corregida intermedia. |

## Cómo volver a correr todo
```
.venv\Scripts\python simulacion\sim_fem.py      (≈ 3 min)
.venv\Scripts\python simulacion\femm_bobina.py  (abre FEMM, ≈ 2 min)
.venv\Scripts\python diseno\planos.py
node build_paper.js
.venv\Scripts\python simulador_web\exportar_datos.py   (datos del simulador web, ≈ 1 min)
```
Si cambian un parámetro (por ejemplo, el número de espiras), hay que actualizar a mano los números del texto en `build_paper.js`.

## PENDIENTE (lo tiene que hacer el grupo; está resaltado en amarillo en el paper)
1. **Ciclo y carrera** en la filiación (Anexo 2).
2. **3 fuentes de la biblioteca virtual UTP**: es requisito de la rúbrica. Agréguenlas a las referencias y cítenlas en el texto.
3. **Enlace al video (Anexo B)**: sugerencia, grabar la pantalla abriendo `simulacion/femm/escenario_B_2A.fem` en FEMM, mostrar el mapa de campo y explicar las gráficas.
4. Revisar los **precios** de la Tabla 3 (son referenciales).
5. Se quitaron del paper dos referencias del avance que no se pudieron verificar (Ojeda-López & Martínez-García, 2025; El-Safty et al., 2020). Si las encuentran con DOI, se pueden volver a agregar.

## Ojo con la rúbrica
Al omitir el prototipo físico se pierde parte del criterio "Diseño del prototipo" (2 pts) y de la demostración en la sustentación. Conviene confirmar con el docente que una demostración por simulación es aceptable.
