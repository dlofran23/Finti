# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Finti: instrucciones para Claude Code

App de finanzas personales para Colombia (antes Fintelligente). Web (PWA) en Cloudflare Workers
(finti.francisco-jzx14.workers.dev; Netlify se eliminó el 22 de noviembre de 2026), app de Android (TWA,
`co.fintelligente.app`) y atajo de iPhone. Premium es un pago único con Wompi. El detalle técnico está en
`ARQUITECTURA.md` y los pasos del dueño en `LEEME.md`: léelos antes de cambiar algo grande.

## Comandos

```bash
# Preparar (una vez). Las pruebas del navegador importan correo-worker/, así que también necesita sus dependencias.
npm ci && npm ci --prefix correo-worker && npx playwright install chromium
npm install --prefix cloudflare          # opcional: activa la prueba de humo con workerd en npm test

python3 herramientas/construir.py        # fuente/ → public/index.html y public/app.js (npm run construir)
python3 herramientas/construir.py --revisar
python3 herramientas/legal.py            # legal/ → páginas legales publicadas (--revisar para comprobar)
python3 herramientas/ortografia.py       # --todo muestra también las advertencias

npm test                                 # ortografía, servidor, humo de Cloudflare (si está wrangler) y navegador
npm run test:servidor                    # solo pruebas/*.test.mjs
npm run test:navegador                   # solo pruebas/navegador/*.test.js

# Una sola prueba del servidor (se corren desde pruebas/)
cd pruebas && node pagos.test.mjs

# Una sola prueba del navegador: levanta el servidor de prueba y pasa BASE (desde pruebas/)
cd pruebas && node navegador/servidor.mjs 8799 &
BASE=http://localhost:8799 node -r ./navegador/acepto-previo.js -r ./navegador/inicio-visto.js navegador/sello.test.js
# acepto.test.js va sin acepto-previo, inicio.test.js sin inicio-visto, y pagos, cuentas-por-pagar, bandeja y
# traslados llevan además -r ./navegador/menu-lateral.js (ver pruebas/correr.mjs).

cd cloudflare && node pruebas/humo.mjs   # el trabajador real (workerd) con D1 local
cd android && ./gradlew -Psim :app:testReleaseUnitTest   # Robolectric
```

GitHub Actions (`.github/workflows/pruebas.yml`) corre en cada push: `construir.py --revisar`, `legal.py --revisar`,
`ortografia.py`, `npm audit --omit=dev --audit-level=high`, `npm test` y la simulación de Android.

## Cómo se edita la app

- La página es un solo archivo, `public/index.html`, pero **se edita en `fuente/`** (estilos/, pantallas/, logica/,
  datos/). Nunca edites `public/index.html` ni `public/app.js` a mano; después de cambiar `fuente/`, corre `construir.py`.
- `fuente/plantilla.html` lista cada archivo con `{{ruta}}`: un archivo nuevo de `fuente/` no entra hasta que lo
  agregues ahí. El número del nombre solo ordena; los estilos de más abajo pisan a los de arriba.
- Todo `fuente/logica/*.js` se une en un solo `<script>` clásico, así que comparten el ámbito global y el orden importa.
  `construir.py` saca ese último `<script>` sin atributos a `public/app.js?v=<huella>`; `lector-de-avisos.js` va aparte.
- Páginas legales: se editan en `legal/` y se generan con `python3 herramientas/legal.py`.
- Android: `android/` (Java). La dirección del sitio está en `android/app/src/main/res/values/strings.xml`.

## Cómo encaja el servidor

- Cada ruta de la API es un archivo de `netlify/functions/` (el nombre de la carpeta es histórico) que exporta un
  manejador estilo Netlify y `config = { path }` o `config = { schedule }`. La lógica va en `netlify/lib/`, sin
  dependencias de la plataforma, y recibe los almacenes por parámetro para poder probarla sola.
- `cloudflare/src/worker.mjs` importa cada función a mano (lista `FUNCIONES`) y arma las rutas con su `config.path`.
  **Una función nueva** necesita: el archivo en `netlify/functions/`, su import en `worker.mjs`, su ruta en el servidor
  de prueba `pruebas/navegador/servidor.mjs` (que reimplementa `/api/*` a mano con almacenes en memoria) y, si es
  programada, su cron también en `triggers.crons` de `cloudflare/wrangler.jsonc` (`@hourly` equivale a `0 * * * *`).
- `cloudflare/wrangler.jsonc` sustituye `@netlify/blobs`, `nodemailer` y `web-push` por `cloudflare/src/blobs-d1.mjs`,
  `smtp.mjs` y `web-push.mjs`. Los datos van en D1 (binding `DATOS`), siempre a través de `netlify/lib/almacen.mjs`, y
  las escrituras con `netlify/lib/atomico.mjs`.
- `netlify.toml` sigue siendo la fuente de los encabezados y la CSP: `cloudflare/construir.mjs` arma con él el
  `_headers` de Cloudflare (y firma los scripts en línea) y el servidor de prueba lo lee para usar la misma CSP.
- `correo-worker/` es otro trabajador de Cloudflare, para el correo entrante (avisos del banco y facturas electrónicas): extrae el texto y lo entrega al servidor.

## Pruebas

- No hay marco de pruebas: cada archivo es un script que imprime `ok - …` o `FALLA - …`. `pruebas/correr.mjs` marca
  una prueba como fallida si sale con código distinto de 0 o si su salida contiene `FALLA` o `not ok`.
- Servidor: `pruebas/*.test.mjs` (ESM) prueban `netlify/lib/` con `pruebas/memoria.mjs` (`memStore`);
  `funciones.test.mjs` prueba las funciones reales contra un Netlify Blobs local (`blobs-local.mjs`).
- Navegador: `pruebas/navegador/*.test.js` (CommonJS, Playwright) abren la app completa contra un servidor de prueba
  nuevo por archivo, con Wompi y Google simulados. Las capturas quedan en `pruebas/navegador/capturas/`.

## Antes de dar algo por terminado

1. `python3 herramientas/ortografia.py` sin errores.
2. `npm test` en verde (servidor y navegador con Playwright). Agrega una prueba para cada función nueva.
3. Actualiza `ARQUITECTURA.md` y, si cambia lo que hace el dueño, `LEEME.md`.
4. Si la app guarda o envía un dato nuevo, actualiza `legal/privacidad.html`.

## Textos (el dueño lo exige)

- Normas de la RAE: ortografía, tildes, puntuación y mayúsculas. Las preguntas y exclamaciones llevan los dos signos
  (¿…?, ¡…!), también en títulos y botones. Un título que empieza con palabra interrogativa se escribe como pregunta.
- Después de dos puntos va mayúscula en toda la app ("Diferencia positiva: Gastaste menos"), también en los textos que se
  arman con variables (usa `cap()`). Es decisión del dueño y se aparta de la RAE; `ortografia.py` lo exige.
- `ortografia.py` revisa lo construido (`public/`), `legal/`, `netlify/`, `correo-worker/` y los textos de Android.
- La app tutea (nunca "usted"). Montos como `$ 50.000`; con millones, `4,9 millones`. Comillas dobles "…",
  nunca « ». Nada de caracteres que parezcan de IA (rayas largas decorativas, emojis de relleno).
- El asesor y las preguntas son positivos: orientan, nunca regañan.

## Seguridad (no negociable)

- Las llaves secretas (Wompi, VAPID, Resend, `ENTRADA_SECRET`, `LICENSE_SECRET`, `SMTP_PASS`, `PANEL_CLAVE`) viven
  solo en los secretos del trabajador de Cloudflare (y `PRECIOS_CLAVE` también en GitHub). Nunca en el código, en
  commits ni en la conversación. El repositorio es público.
- No cambies `LICENSE_SECRET` (invalidaría las licencias Premium).
- Nunca subas `fintelligente.jks` ni `llave.txt` (firma de Android). Están en `.gitignore`.
- En Cloudflare la CSP no lleva `'unsafe-inline'` en `script-src`: `cloudflare/construir.mjs` firma cada script en
  línea con su huella. Los estilos en línea siguen permitidos.
- Nada de "Pregúntale" o del asesor sale del dispositivo: no hay IA externa. La única excepción es una frase que Finti no
  entendió y que la persona decide enviar con "Sí, enviarla" (sin cifras, correos ni nombres; `/api/frase`).
- Cada diciembre, cuando salgan los decretos, agrega el año que viene a `SMMLV_TABLA` (`fuente/logica/54-para-independientes.js`:
  salario mínimo y auxilio de transporte; la app usa solo el del año en curso, así que se puede publicar antes del 1 de enero),
  y en `fuente/logica/65-prima-renta-y-4x1000.js` `COL_UVT` con la resolución de la DIAN de fin de año.
- Los premios de "Invita y gana" se entregan en `trasAprobar` (`netlify/lib/referidos.mjs`); nunca pueden hacer fallar un pago.

## Publicar

- Cloudflare publica solo y gratis cada push a `main` (Workers Builds: carpeta `cloudflare`, `npm ci && node
  construir.mjs`, `npx wrangler deploy`).
- `main` es producción. Trabaja en una rama corta y abre un PR contra `main`: GitHub Actions corre las pruebas en el PR.
  **No hagas push a `main` ni unas un PR** salvo que el dueño pida publicar, porque unir es publicar. (La rama
  `desarrollo` quedó atrás de `main` el 10 de diciembre de 2026 y ya no se usa.)
- Al publicar: pruebas en verde, unir el PR en `main`, y revisar después que `/api/salud` responda.
- Las compilaciones de vista previa de Cloudflare (Settings → Build → Previews Base) están apagadas a propósito: una
  versión de vista previa usa la misma base D1 y las mismas llaves, y como no tiene `ENTORNO`, `worker.mjs` la trata como
  producción (`netlify/lib/almacen.mjs` no le pone el prefijo `pruebas-`). Tocaría datos reales.
- El nombre del trabajador (`finti`) debe ser igual al de `cloudflare/wrangler.jsonc`, o la publicación falla.
