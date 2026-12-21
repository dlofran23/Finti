// Para pruebas viejas: el menú ⋮ ya no se ve; sus opciones viven en Herramientas, Ajustes o Movimientos (menú corto).
require('./sin-bienvenida.js');
const { abrirOpcion, pantallaDe } = require('./abrir-opcion.js');
const pw = require('playwright'); const orig = pw.chromium.launch.bind(pw.chromium);
const MENU = ['btn-bandeja-menu','btn-fuentes-menu','btn-avisos-menu','btn-copy','btn-xlsx','btn-export'];
pw.chromium.launch = async (...a) => {
  const b = await orig(...a), nc = b.newContext.bind(b);
  b.newContext = async (...x) => { const c = await nc(...x); const np = c.newPage.bind(c);
    c.newPage = async () => { const p = await np(); const click = p.click.bind(p);
      const movil = () => (p.viewportSize() || {width: 1280}).width <= 760;
      const abrir = async () => { if (!(await p.$eval('#lateral', e => e.classList.contains('abierta')))) { await click((await p.isVisible('#btn-menu')) ? '#btn-menu' : '#barra-mas'); await p.waitForTimeout(300); } };
      p.click = async (sel, o) => {
        const id0 = sel.replace(/^#/, '');
        // Desde el menú corto, estas opciones viven en Herramientas, Ajustes o Movimientos: se llega como la persona
        if (['btn-bandeja-menu','btn-fuentes-menu','btn-avisos-menu'].includes(id0) && !movil()) return abrirOpcion(p, id0, click);
        if (movil()) {
          if (sel === '#btn-mas') return;
          if (sel === '#fab-add') return click('#barra-registrar', o);
          if (sel === '#btn-menu' || sel === '#btn-registrar-top') return click(sel === '#btn-menu' ? '#barra-mas' : '#barra-registrar', o);
          if (sel === '#btn-crear-buzon') await p.evaluate(() => { const d = document.getElementById('mas-formas'); if (d) d.open = true; });
          if (sel.startsWith('#tabs')) { await abrir(); return click(sel, o); }
          const id = sel.replace(/^#/, '');
          if (MENU.includes(id) && pantallaDe(id)) return abrirOpcion(p, id, click);
        }
        return click(sel, o);
      };
      return p; };
    return c; };
  b.newPage = async (...x) => (await b.newContext(...x)).newPage();
  return b;
};
