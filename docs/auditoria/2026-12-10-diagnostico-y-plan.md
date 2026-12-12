# Auditoría de Finti para el lanzamiento: diagnóstico y plan por fases

Fecha: 10 de diciembre de 2026. Rama: `claude/project-thread-0m892o`, a partir de `main` en `86e0486`.

Este documento responde al pedido de auditoría y rediseño integral. Cubre las fases 0 a 3 (protección, descubrimiento,
diagnóstico y plan) y lo hecho de la fase 4 en esta rama. Todo lo que dice "verificado" se comprobó en el código o con
una prueba; lo que no se pudo comprobar está marcado como pendiente.

## 1. Resumen ejecutivo

Finti es una app de presupuesto personal para Colombia, madura y bien probada, con una arquitectura poco común pero
coherente: todo se calcula en el dispositivo, el servidor solo guarda copias cifradas, licencias y buzones, y no hay
IA externa. No es (todavía) la "plataforma integral" del pedido: no hay inversiones, comparador de productos
financieros, educación financiera estructurada ni conexión bancaria por API.

- **Lo más grave que encontré:** en el plan para salir de deudas, un saldo escrito con puntos de miles ("1.500.000") se
  guardaba como 1,5 pesos. El plan decía "Libre de deudas en 1 mes" para cualquier deuda escrita así. Está corregido
  en esta rama, con una prueba que falla en `main` y pasa con el arreglo.
- **Exactitud financiera:** las fórmulas estaban bien salvo el fondo de solidaridad pensional, que cobraba 1 % fijo
  aunque desde 16 salarios mínimos la tarifa sube hasta 2 %. Corregido. Ninguna fórmula tenía pruebas propias; ahora
  hay 100 verificaciones contra valores calculados aparte.
- **Seguridad:** sin vulnerabilidades críticas ni altas conocidas en producción. La revisión del 8 de diciembre ya
  cerró las importantes. Quedan mejoras de defensa en profundidad (sección 6).
- **Diseño:** la app se ve bien y tiene identidad propia, pero el CSS creció por capas (132 archivos, 140 colores,
  115 sombras y 51 tamaños de letra distintos, solo 46 variables). Ese es el obstáculo real para un sistema de diseño
  de nivel internacional, más que la falta de 3D.
- **Decisión de lanzamiento:** CONDITIONAL GO para el alcance actual (presupuesto personal); NO-GO para el alcance del
  pedido completo, porque varios módulos no existen. Detalle en la sección 10.

## 2. Inventario (fase 1)

| Parte | Tecnología | Dónde |
|---|---|---|
| App web (PWA) | HTML, CSS y JavaScript sin frameworks, un solo `index.html` + `app.js` | `fuente/` → `public/` con `herramientas/construir.py` |
| Servidor | 21 funciones (Node, módulos ES) en un trabajador de Cloudflare | `netlify/functions/`, `netlify/lib/`, `cloudflare/src/worker.mjs` |
| Datos | D1 con una tabla clave-valor (`blobs`) que imita Netlify Blobs | `cloudflare/esquema.sql`, `cloudflare/src/blobs-d1.mjs` |
| Pagos | Wompi (redirección + webhook firmado), pago único | `netlify/lib/pagos.mjs` |
| Android | TWA en Java con lector de notificaciones, widgets y Robolectric | `android/` |
| iPhone | Atajo que envía avisos al buzón cifrado | guía dentro de la app |
| Correo entrante | Cloudflare Email Worker | `correo-worker/` |
| Pruebas | 25 del servidor, 72 del navegador (Playwright), humo de Cloudflare, ortografía | `pruebas/` |

Tamaño: `app.js` 1.026 KB (317 KB con gzip), `index.html` 556 KB (148 KB con gzip; 275 KB son CSS, 55 KB la
plantilla de Excel en base64 y 51 KB el modelo de Pregúntale).

### Mapa de módulos frente a la visión del producto

| Módulo del pedido | Estado | Qué hay |
|---|---|---|
| Finanzas personales | Existe, maduro | Plan contra real, categorías, movimientos, cuentas, 50/30/20, pronóstico, quincena, búsqueda |
| Deudas | Existe | Plan avalancha o bola de nieve, deudas con amigos, cuentas por pagar; desde esta rama, mes a mes por deuda y conversor de tasas |
| Inversiones | No existe | Nada de acciones, ETF, cripto ni portafolios |
| IA | Existe, en el dispositivo | Pregúntale (clasificador propio de 1.349 rasgos), asesor predictivo, alertas, lector de avisos de 58 formatos. Sin modelo de lenguaje externo, por regla del dueño |
| Educación financiera | Mínima | Solo guías de uso de la app |
| Metas | Existe | Metas con alcancía, ¿Y si…?, retos de ahorro |
| Productos financieros | No existe | Solo la lista de bancos conocidos |
| Analítica | Existe | Análisis, Tu mes contado, Tu año, informe PDF, Excel con fórmulas |
| Integraciones | Parcial | Notificaciones de Android, correo, atajo de iPhone, extracto CSV/Excel, Wompi, Google, DANE SIPSA. Ninguna API bancaria |
| Herramientas | Existe, amplio | Prima, renta, 4x1000, independientes, cuenta de cobro, dividir, lista de mercado, ¿Dónde compro?, logros, rachas |

No encontré botones decorativos ni datos simulados presentados como reales: el presupuesto de ejemplo se anuncia con
"Estás viendo un ejemplo" y se puede poner en cero. "Conectar bancos" no promete una conexión por API: lee
notificaciones, correos o el extracto, y así lo dice.

## 3. Arquitectura encontrada

- **Local primero.** El presupuesto vive en IndexedDB (con copia en localStorage). La nube es opcional y guarda un
  JSON cifrado con AES-256-GCM, con escritura condicional por versión (409 si dos dispositivos chocan).
- **Servidor delgado.** No hay base de datos relacional: D1 se usa como almacén clave-valor. Para este modelo
  (un documento cifrado por persona) es la elección correcta; normalizar en tablas obligaría a descifrar en el
  servidor y rompería la promesa de privacidad. No recomiendo migrar.
- **Sin frameworks.** Un solo cierre de JavaScript de 1 MB, 69 módulos que se extienden unos a otros reemplazando
  funciones (`renderAll = function () { _renderAll0(); … }`). Funciona y es rápido de cambiar, pero cuesta probar
  piezas aisladas. Recomiendo seguir sacando lógica pura a módulos propios (como se hizo hoy con los cálculos) en vez
  de migrar a React: una migración no aporta valor al usuario y pondría en riesgo 72 pruebas de navegador.

## 4. Hallazgos priorizados (fase 2)

| # | Hallazgo | Impacto | Prioridad | Estado |
|---|---|---|---|---|
| H1 | Plan de deudas: "1.500.000" se leía como 1,5 (`num()` toma el punto como decimal) | Resultado financiero falso ("1 mes") | Alta | **Corregido** |
| H2 | Fondo de solidaridad pensional fijo en 1 % (la ley sube a 1,2 % – 2 % desde 16 SMMLV) | Subestima aportes de ingresos altos | Media | **Corregido** |
| H3 | Ninguna fórmula financiera tenía pruebas unitarias propias | Errores como H1 y H2 pasan desapercibidos | Alta | **Corregido** (85 verificaciones) |
| H4 | Dividir una cuenta: en totales muy pequeños tu parte podía quedar negativa | Cifra absurda en un caso raro | Baja | **Corregido** |
| H5 | CSS sin sistema de tokens: 132 archivos, 140 colores, 115 sombras, 51 tamaños de letra, 29 `!important` | Pantallas inconsistentes, cada cambio visual cuesta más | Alta para el rediseño | **En curso:** letra y radios con tokens (51 → 13 tamaños); sombras y colores, siguiente paso |
| H6 | Inicio en el celular: cuatro avisos (ejemplo, temporada, saludo, prima) antes de "Hoy puedes gastar" | La cifra principal queda bajo el pliegue | Media | **Corregido** |
| H7 | Próximos pagos en el computador: la tercera tarjeta queda cortada a media palabra | Parece un error | Baja | **Corregido** (scroll-snap y borde que se desvanece) |
| H8 | 1,5 MB de HTML y JS en la primera carga (465 KB comprimidos) | Lento en celulares modestos con datos móviles | Media | Plan, fase 7 |
| H9 | `wrangler` (solo herramienta de publicación, no producción) arrastra `ws` con una falla alta de denegación de servicio; también en `correo-worker` | Sin impacto en producción | Baja | Dependabot o `npm audit fix` en esas carpetas |
| H10 | Webhook de Wompi sin ventana de tiempo para eventos repetidos | Bajo: el registro es idempotente y el aprobado no se pisa | Baja | Plan, fase 7 |
| H11 | Premium se decide en el navegador (licencia en localStorage revisada una vez al día) | Quien edite el JS desbloquea Premium | Aceptable para un pago único; documentado | Decisión de negocio |
| H13 | Inflación (IPC a septiembre) y tasa de usura (noviembre) del asesor predictivo, escritas a mano, ya estaban viejas; nada avisaba | El asesor simulaba con cifras de hace uno y tres meses | Media | **Corregido** (IPC 6,62 % a noviembre, usura 29,27 % de diciembre) y `pruebas/vigencia.test.mjs` avisa cuando vuelven a envejecer (el dueño prefirió aviso a falla) |
| H12 | UVT 2027: la DIAN publicó el proyecto ($ 55.673) el 25 de noviembre, pero aún no la resolución final | Los topes de renta de 2027 usarán 2026 hasta actualizar | Baja | Actualizar `COL_UVT` cuando salga la resolución |

## 5. Exactitud financiera

### Convenciones (ahora escritas en `fuente/logica/00-calculos-financieros.js` y en ARQUITECTURA.md)

- **Moneda:** pesos colombianos sin centavos. Se calcula con decimales y se redondea al peso solo el resultado final.
  Con pesos enteros y montos de hasta miles de millones, el doble de JavaScript es exacto (2^53 ≈ 9 × 10^15), así que
  no hace falta una librería decimal.
- **Tasas:** en porcentaje; las deudas usan efectiva anual (como la publica la Superfinanciera) y la mensual
  equivalente es (1 + EA)^(1/12) - 1, no EA / 12.
- **Fechas:** meses de 30 días para prestaciones; zona horaria la del dispositivo.

### Fórmulas revisadas

| Cálculo | Fórmula | Resultado de la revisión |
|---|---|---|
| Plan de deudas | Interés mensual compuesto, cuota, sobrante al método | Correcto; con la cuota de la tabla francesa termina en el mes exacto |
| Cuota fija | P·r / (1 - (1 + r)^-n) | Nueva, probada contra la tabla (1 millón, 2 %, 12 meses = 94.559,60) |
| Prima y cesantías | base × días / 360, base con auxilio hasta 2 SMMLV | Correcto |
| Intereses de cesantías | 12 % × cesantías × días / 360 | Correcto |
| Seguridad social independientes | IBC 40 % entre 1 y 25 SMMLV; 12,5 % + 16 % + ARL | Correcto salvo solidaridad (H2) |
| ¿Declaro renta? | 1.400 y 4.500 UVT del año gravable | Correcto, incluidos los límites "igual o superior" y "superior" |
| 4x1000 | 0,4 %, exención de 350 UVT al mes | Correcto |
| Dividir | partes múltiplos de 50, la tuya absorbe la diferencia | Suma siempre el total; H4 corregido |
| Cifras en letras | — | Correcto (probado con 12 casos difíciles: 21, 101, 21.000, 31 millones…) |

Valores legales usados: SMMLV 2026 $ 1.750.905, auxilio $ 249.095, UVT 2025 $ 49.799 y 2026 $ 52.374. La reforma
pensional (Ley 2381 de 2024) sigue suspendida por la Corte Constitucional, así que rigen las tarifas de la Ley 797.

## 6. Seguridad

**Controles implementados y verificados en el código:** sesiones con token aleatorio guardado con hash y vencimiento
de 180 días; aislamiento de datos (cada ruta lee solo la clave de la sesión; no hay identificadores de usuario en la
URL, así que no hay IDOR posible por manipular un id); consultas a D1 con parámetros; webhook de Wompi con firma,
monto y moneda; precio fijado en el servidor; CSP sin `'unsafe-inline'` en scripts (huellas sha256); HSTS,
`X-Frame-Options: DENY`, `nosniff`; textos ajenos escapados (`esc()`, sin atributos con comilla simple); límites por
IP; panel con bloqueo tras 10 intentos; cifrado en reposo; `npm audit` sin hallazgos en las dependencias de producción.

**Pendientes (defensa en profundidad):** H9, H10; una revisión externa (pentest) antes de manejar volumen alto; doble
factor en las cuentas de Cloudflare, GitHub, Wompi y Google del dueño (fuera del código).

**Certificaciones:** Finti no tiene ni afirma ninguna certificación (PCI, ISO 27001, SOC 2). No maneja datos de
tarjetas: el pago ocurre en Wompi. La Ley 1581 de 2012 se atiende con política, aceptación con versión y borrado de
cuenta; eso es cumplimiento declarado, no auditado por un tercero.

## 7. Choques entre el pedido y las reglas del proyecto

Estas partes del pedido van en contra de `CLAUDE.md`. No las hice; necesitan una decisión del dueño:

1. **IA externa.** El pedido pide un copiloto con IA; la regla dice que nada de Pregúntale ni del asesor sale del
   dispositivo. Un modelo de lenguaje en la nube obligaría a enviar movimientos a un tercero, cambiar la política de
   privacidad y pagar por uso. Alternativa compatible: ampliar el copiloto local (anomalías, proyecciones, escenarios)
   con explicaciones de cada cifra.
2. **Inversiones y datos de mercado.** Requieren un proveedor de cotizaciones (costo, licencia de uso de datos) y
   advertencias legales. Es un módulo nuevo, no una mejora.
3. **Conexión bancaria por API.** En Colombia las finanzas abiertas son voluntarias (Decreto 1297 de 2022) y los
   agregadores cobran y piden contrato. Hoy no hay credenciales; no se debe simular una conexión.
4. **React, Three.js, GSAP.** La app no usa frameworks y ya tiene 3D en CSS y canvas (el sello, el sol, los logros).
   Sumar Three.js agregaría unos 150 KB comprimidos para efectos; recomiendo no hacerlo salvo para una pantalla puntual.

## 8. Plan por fases (fase 3)

| Fase | Qué | Prueba de aceptación | Depende de |
|---|---|---|---|
| 4a (hecha) | Cálculos puros en `FinCalc`, H1–H4, 85 verificaciones (100 con la fase 4b), prueba del plan de deudas | `pruebas/calculos.test.mjs` y `deudas-plan.test.js` en verde; esta última falla en `main` | — |
| 4b (hecha) | Mes a mes de cada deuda con su cuota y conversor de tasas (E. A., N. M. V., mensual) en Deudas. La tasa de usura queda fuera: cambia cada mes | 15 verificaciones más en `calculos.test.mjs` (100 en total) y 9 más en `deudas-plan.test.js` | — |
| 5a | Tokens de diseño: una sola paleta, escala de letra, espacios, radios, sombras y elevaciones en `estilos/00-tokens.css`; las capas viejas pasan a usarlos | Menos de 30 colores, 8 tamaños de letra, 6 radios, 6 sombras; capturas iguales o mejores | Visto bueno visual del dueño |
| 5b | Inicio: un solo aviso a la vez, "Hoy puedes gastar" arriba del pliegue en 390 × 844; Próximos pagos sin cortes | Prueba de navegador que mide la posición de la cifra | 5a |
| 5c | Revisión de todas las pantallas con el sistema nuevo, en celular, tableta y computador | Capturas por pantalla y `accesibilidad.test.js` (axe) sin fallas | 5a |
| 6 | Copiloto local (decidido: sin IA externa). Ya existe más de lo que pedía el plan: cierre del mes con rango p10–p90 (`cierreMes`), 1.000 futuros simulados con inflación, temporadas e imprevistos, y cinco alertas de anomalías (cobro que sube, duplicado, categoría disparada, suscripción nueva, gasto grande), cubiertas por `privado-alertas.test.js`. Falta: sacar esas reglas a funciones puras con pruebas propias, como se hizo con `FinCalc` | Pruebas unitarias con movimientos fijos | — |
| 7 (medido) | Ver sección 9.1. Lo que más pesa en un celular modesto es compilar 1 MB de JS (656 ms de bloqueo con la CPU 4 veces más lenta). Minificar `app.js` lo baja a 739 KB (252 KB con gzip, 21 % menos), pero los errores que llegan al panel traerían pilas ilegibles; conviene hacerlo con mapa de fuente | Medición antes y después | **Hecho** (decidido por el dueño): `cloudflare/construir.mjs` minifica al publicar, con `app.js.map`; `minificado.test.js` |
| 7 | Rendimiento: plantilla de Excel y modelo de Pregúntale a archivos aparte que se piden cuando se usan; presupuesto de 300 KB comprimidos en la primera carga | Medición con Lighthouse en celular simulado | — |
| 8 | Lista de verificación de lanzamiento y decisión final | Esta tabla con evidencia | Todo lo anterior |

Los módulos nuevos (inversiones, productos financieros, educación) van después de decidir los choques de la sección 7.

## 9. Pruebas ejecutadas

| Prueba | Comando | Resultado |
|---|---|---|
| Construcción | `python3 herramientas/construir.py --revisar` | Idénticos |
| Ortografía | `python3 herramientas/ortografia.py` | 0 errores, 9 avisos |
| Servidor (25) | `npm test` | Todas bien |
| Cloudflare (workerd + D1 local) | `npm test` | Bien |
| Cálculos financieros (nueva) | `node pruebas/calculos.test.mjs` | 100 verificaciones bien |
| Cifras vigentes (nueva) | `node pruebas/vigencia.test.mjs` | Bien; probada también con fechas de 2027, donde avisa como debe |
| Plan de deudas (nueva) | prueba de navegador `deudas-plan.test.js` | Bien con el arreglo; 4 fallas en `main` (dice "1 mes") |
| Navegador (72) | `npm test` | Ver el PR: el resultado completo se anota allí |
| Android (Robolectric) | `./gradlew -Psim :app:testReleaseUnitTest` | No corrida: este cambio no toca Android |

### 9.1. Rendimiento medido

Chromium con Playwright contra el servidor de pruebas, en 390 × 844, mediana de 3 cargas. "Cifra lista" es cuando se ve
"Hoy puedes gastar".

| Escenario | FCP | Cifra lista | Bloqueo total (tareas de más de 50 ms) |
|---|---|---|---|
| Computador | 112 ms | 241 ms | 23 ms |
| Celular modesto (CPU 4 veces más lenta), sin límite de red | 328 ms | 1.187 ms | 656 ms |

El servidor de pruebas no comprime; en producción Cloudflare sí, y la primera visita baja unos 465 KB (148 KB del HTML
y 317 KB de `app.js`, con gzip). Con 4G lento (1,6 Mb/s) eso son unos 2,3 s más de red en la primera visita; las
siguientes salen del caché (app.js se guarda un año). Presupuesto propuesto: 300 KB comprimidos en la primera carga y
menos de 300 ms de bloqueo en el celular modesto.

`auditoria.test.js` falla en este contenedor con "gis is not defined": es el script de Google, que no termina de
cargar porque la red del contenedor bloquea `ssl.gstatic.com`. En GitHub Actions la misma prueba pasa (`main`, 10 de
diciembre). No es un error de Finti.

## 10. Evaluación de preparación

### Scorecard (0 a 100)

| Área | Nota | Por qué |
|---|---|---|
| Arquitectura | 78 | Coherente con la privacidad; el JS de un solo cierre cuesta probar por partes |
| Frontend | 72 | Muy completo; módulos que se pisan unos a otros |
| Backend | 82 | Delgado, escrituras atómicas, límites, pruebas con concurrencia |
| Base de datos | 75 | Adecuada para documentos cifrados; respaldos diarios; en esta auditoría no se probó una restauración |
| Experiencia visual | 74 | Identidad propia y cuidada; sin sistema de tokens (H5) |
| Experiencia móvil | 76 | Pensada para celular primero; jerarquía del Inicio (H6) |
| Funcionalidades | 70 | Amplias para presupuesto; faltan inversiones, productos y educación |
| Matemática financiera | 85 (antes 60) | Fórmulas correctas y ahora probadas; H1 era grave |
| IA | 70 | Privada y más completa de lo que parece: cierre con rango, 1.000 futuros simulados, cinco alertas de anomalías. Sin modelo de lenguaje, por decisión del dueño |
| Integraciones | 55 | Ingeniosas (notificaciones, correo), sin API bancaria |
| Seguridad | 82 | Sin críticas ni altas en producción; falta pentest externo |
| Rendimiento | 62 | 465 KB comprimidos en la primera carga (H8) |
| Accesibilidad | 75 | axe en las pruebas; falta revisión manual con lector de pantalla |
| QA | 80 | 97 pruebas automáticas; faltaban pruebas de las fórmulas |
| Documentación | 85 | ARQUITECTURA y LEEME al día |

### Decisión

- **Alcance actual (presupuesto personal para Colombia): CONDITIONAL GO.** Condiciones: unir el arreglo de deudas
  (H1) antes de cualquier campaña de lanzamiento, y actualizar la UVT de 2027 cuando salga la resolución.
- **Alcance del pedido completo (plataforma integral): NO-GO.** Inversiones, productos financieros, educación y
  conexión bancaria no existen, y tres de ellos dependen de decisiones de la sección 7.
