const { test, expect } = require('@playwright/test');
const { CREDENCIALES, iniciarSesion, irASeccion, buscarEnTabla } = require('./helpers/auth');
const { ejecutarLimpieza } = require('./helpers/db');

// Pruebas E2E de interfaz sobre la pestaña Facturas (tabla public.factura y componente frontend/factura.js).
test.describe('Tabla: factura', () => {
  // Datos únicos por ejecución para aislar las facturas de prueba de los registros existentes.
  const sufijo = Date.now().toString().slice(-6);
  const cedulaCliente = `97${Date.now().toString().slice(-8)}`;
  const nombreCliente = `PWFactCliente${sufijo}`;
  const nombreMetodo = `PWFactMetodo${sufijo}`;
  const nombrePlato1 = `PWFactPlato1_${sufijo}`;
  const nombrePlato2 = `PWFactPlato2_${sufijo}`;

  let idCliente;
  let idMetodo;
  let idPlato1;
  let idPlato2;
  let numeroFacturaCreada;

  // Preparación de datos previos (no es un test de API):
  // frontend/app.js y frontend/factura.js consultan /api/clientes, /api/metodos-pago y /api/platos
  // desde PostgreSQL y bloquean la creación de facturas si no existen registros activos.
  // Se siembran aquí con la API autenticada para que esta suite sea independiente del orden de ejecución.
  test.beforeAll(async ({ playwright }) => {
    const api = await playwright.request.newContext({
      baseURL: process.env.BASE_URL || 'http://localhost:3000',
    });

    const loginRes = await api.post('/sesion', { data: CREDENCIALES });
    expect(loginRes.ok()).toBeTruthy();

    const clienteRes = await api.post('/api/clientes', {
      data: {
        nombre: nombreCliente,
        apellido: 'E2E',
        cedula: cedulaCliente,
        correo: `pw.fact.${sufijo}@test.com`,
      },
    });
    expect(clienteRes.status()).toBe(201);
    idCliente = (await clienteRes.json()).data.id_cliente;

    const metodoRes = await api.post('/api/metodos-pago', {
      data: {
        nombre: nombreMetodo,
        descripcion: 'Método para pruebas de factura',
      },
    });
    expect(metodoRes.status()).toBe(201);
    idMetodo = (await metodoRes.json()).data.id_metodo_pago;

    const plato1Res = await api.post('/api/platos', {
      data: { nombre: nombrePlato1, precio: 10.00, categoria: 'Entradas' },
    });
    expect(plato1Res.status()).toBe(201);
    idPlato1 = (await plato1Res.json()).data.id_plato;

    const plato2Res = await api.post('/api/platos', {
      data: { nombre: nombrePlato2, precio: 5.00, categoria: 'Bebidas' },
    });
    expect(plato2Res.status()).toBe(201);
    idPlato2 = (await plato2Res.json()).data.id_plato;

    await api.dispose();
  });

  // Inicia sesión y abre la pestaña Facturas antes de cada test de interfaz.
  test.beforeEach(async ({ page }) => {
    await iniciarSesion(page);
    await irASeccion(page, 'Facturas');
  });

  // Limpia en orden de claves foráneas (primero factura, luego cliente, método y platos auxiliares).
  test.afterAll(async () => {
    await ejecutarLimpieza(async (client) => {
      if (idCliente) {
        await client.query('DELETE FROM factura WHERE id_cliente = $1', [idCliente]);
        await client.query('DELETE FROM cliente WHERE id_cliente = $1', [idCliente]);
      }
      if (idMetodo) {
        await client.query('DELETE FROM metodo_pago WHERE id_metodo_pago = $1', [idMetodo]);
      }
      const platos = [idPlato1, idPlato2].filter(Boolean);
      if (platos.length > 0) {
        await client.query('DELETE FROM plato WHERE id_plato = ANY($1)', [platos]);
      }
    });
  });

  // Prueba en navegador: alta de factura con 2 líneas, cálculo en vivo de subtotal/IVA/total y modal Ver.
  test('debe crear una factura calculando subtotal, IVA y total y mostrar su detalle', async ({ page }) => {
    await page.getByRole('button', { name: 'Nueva factura' }).click();
    const modal = page.getByRole('dialog');

    await modal.getByLabel('Cliente').selectOption(String(idCliente));
    await modal.getByLabel('Método de pago').selectOption(String(idMetodo));

    // Primera línea: 2 x $10.00 = $20.00
    const lineas = modal.locator('.linea');
    await lineas.nth(0).locator('select').selectOption(String(idPlato1));
    await lineas.nth(0).locator('input[type="number"]').fill('2');

    // Segunda línea: 1 x $5.00 = $5.00 => Subtotal $25.00, IVA $3.75 (15%), Total $28.75
    await modal.getByRole('button', { name: 'Añadir plato' }).click();
    await lineas.nth(1).locator('select').selectOption(String(idPlato2));
    await lineas.nth(1).locator('input[type="number"]').fill('1');

    await expect(modal.locator('.totales')).toContainText('Subtotal $25.00');
    await expect(modal.locator('.totales')).toContainText('IVA $3.75');
    await expect(modal.locator('.totales')).toContainText('Total $28.75');

    await modal.getByRole('button', { name: 'Guardar' }).click();
    await expect(modal).toBeHidden();

    await buscarEnTabla(page, cedulaCliente);
    const fila = page.locator('tbody tr', { hasText: nombreCliente });
    await expect(fila).toHaveCount(1);
    await expect(fila).toContainText('$28.75');
    await expect(fila).toContainText('EMITIDA');

    // Captura el número generado automáticamente (FAC-...) para los siguientes pasos en la UI.
    const textoFila = await fila.locator('td').first().innerText();
    const coincidencia = textoFila.match(/FAC-[A-Z0-9-]+/);
    expect(coincidencia).not.toBeNull();
    numeroFacturaCreada = coincidencia[0];

    // Abre el modal Ver y confirma los detalles guardados.
    await fila.getByRole('button', { name: 'Ver' }).click();
    await expect(modal).toContainText(numeroFacturaCreada);
    await expect(modal).toContainText(`2 × ${nombrePlato1}`);
    await expect(modal).toContainText(`1 × ${nombrePlato2}`);
    await expect(modal.locator('.totales')).toContainText('Total $28.75');
    await modal.locator('footer').getByRole('button', { name: 'Cerrar' }).click();
  });

  // Prueba en navegador: edición de cantidades y recálculo de subtotal, IVA y total.
  test('debe editar los detalles de la factura y recalcular el total', async ({ page }) => {
    await buscarEnTabla(page, numeroFacturaCreada);
    const fila = page.locator('tbody tr', { hasText: numeroFacturaCreada });
    await expect(fila).toHaveCount(1);

    await fila.getByRole('button', { name: 'Editar' }).click();
    const modal = page.getByRole('dialog');

    // Cambiar cantidad del primer plato de 2 a 3 => 3*10 + 1*5 = $35.00; IVA $5.25; Total $40.25
    await modal.locator('.linea').nth(0).getByLabel('Cantidad').fill('3');
    await expect(modal).toContainText('Al cambiar los platos se aplican los precios y el IVA actuales.');
    await expect(modal.locator('.totales')).toContainText('Subtotal $35.00');
    await expect(modal.locator('.totales')).toContainText('IVA $5.25');
    await expect(modal.locator('.totales')).toContainText('Total $40.25');

    await modal.getByRole('button', { name: 'Guardar' }).click();
    await expect(modal).toBeHidden();

    await buscarEnTabla(page, numeroFacturaCreada);
    await expect(fila).toContainText('$40.25');
  });

  // Prueba en navegador: anulación de factura y bloqueo de botones de edición/anulación en la fila.
  test('debe anular la factura y ocultar los botones de edición y anulación', async ({ page }) => {
    await buscarEnTabla(page, numeroFacturaCreada);
    const fila = page.locator('tbody tr', { hasText: numeroFacturaCreada });
    await expect(fila).toHaveCount(1);

    await fila.getByRole('button', { name: 'Anular' }).click();
    const modal = page.getByRole('dialog');
    await expect(modal).toContainText(`¿Anular ${numeroFacturaCreada}?`);
    await modal.locator('footer').getByRole('button', { name: 'Anular' }).click();

    await expect(modal).toBeHidden();
    await buscarEnTabla(page, numeroFacturaCreada);
    await expect(fila).toContainText('ANULADA');
    await expect(fila.getByRole('button', { name: 'Editar' })).toHaveCount(0);
    await expect(fila.getByRole('button', { name: 'Anular' })).toHaveCount(0);
    await expect(fila.getByRole('button', { name: 'Ver' })).toBeVisible();
  });
});
