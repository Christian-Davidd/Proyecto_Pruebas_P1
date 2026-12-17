const { test, expect } = require('@playwright/test');
const { iniciarSesion, irASeccion, buscarEnTabla } = require('./helpers/auth');
const { ejecutarLimpieza } = require('./helpers/db');

// Pruebas E2E de interfaz sobre la pestaña Clientes (tabla public.cliente en PostgreSQL).
test.describe('Tabla: cliente', () => {
  // Identificadores únicos por ejecución para no colisionar con registros existentes ni con seed.sql.
  const sufijo = Date.now().toString().slice(-6);
  const cedula = `99${Date.now().toString().slice(-8)}`;
  const correo = `pw.cliente.${sufijo}@test.com`;
  const cedulaAlterna = `98${Date.now().toString().slice(-8)}`;
  const nombreOriginal = `PWCliente${sufijo}`;
  const nombreEditado = `PWClienteEdit${sufijo}`;

  // Inicia sesión y navega a la pestaña Clientes antes de cada caso de prueba.
  test.beforeEach(async ({ page }) => {
    await iniciarSesion(page);
    await irASeccion(page, 'Clientes');
  });

  // Limpia de PostgreSQL únicamente los clientes temporales creados en esta suite.
  test.afterAll(async () => {
    await ejecutarLimpieza(async (client) => {
      await client.query('DELETE FROM cliente WHERE cedula = ANY($1)', [[cedula, cedulaAlterna]]);
    });
  });

  // Crea un cliente desde el modal y comprueba que al repetir su cédula el formulario muestre la alerta.
  test('debe crear un cliente y rechazar cédula duplicada', async ({ page }) => {
    await page.getByRole('button', { name: 'Nuevo cliente' }).click();
    const modal = page.getByRole('dialog');

    await modal.locator('input[name="nombre"]').fill(nombreOriginal);
    await modal.locator('input[name="apellido"]').fill('Prueba');
    await modal.locator('input[name="cedula"]').fill(cedula);
    await modal.locator('input[name="telefono"]').fill('0991112233');
    await modal.locator('input[name="correo"]').fill(correo);
    await modal.locator('input[name="direccion"]').fill('Quito Norte');
    await modal.getByRole('button', { name: 'Guardar' }).click();

    await expect(modal).toBeHidden();
    await buscarEnTabla(page, cedula);
    const fila = page.locator('tbody tr', { hasText: cedula });
    await expect(fila).toHaveCount(1);
    await expect(fila).toContainText(`${nombreOriginal} Prueba`);

    // Intenta registrar otro cliente con la misma cédula para validar el mensaje de error en el modal.
    await page.getByRole('button', { name: 'Nuevo cliente' }).click();
    await modal.locator('input[name="nombre"]').fill('Otro');
    await modal.locator('input[name="apellido"]').fill('Duplicado');
    await modal.locator('input[name="cedula"]').fill(cedula);
    await modal.locator('input[name="correo"]').fill(`otro.${sufijo}@test.com`);
    await modal.getByRole('button', { name: 'Guardar' }).click();

    await expect(modal.getByRole('alert')).toHaveText('La cédula ya está registrada');
    await modal.getByRole('button', { name: 'Cancelar' }).click();
  });

  // Comprueba en el formulario que no se permita registrar un correo ya existente.
  test('debe rechazar correo duplicado al crear cliente', async ({ page }) => {
    await page.getByRole('button', { name: 'Nuevo cliente' }).click();
    const modal = page.getByRole('dialog');

    await modal.locator('input[name="nombre"]').fill('Segundo');
    await modal.locator('input[name="apellido"]').fill('Correo');
    await modal.locator('input[name="cedula"]').fill(cedulaAlterna);
    await modal.locator('input[name="correo"]').fill(correo);
    await modal.getByRole('button', { name: 'Guardar' }).click();

    await expect(modal.getByRole('alert')).toHaveText('El correo ya está registrado');
    await modal.getByRole('button', { name: 'Cancelar' }).click();
  });

  // Recorre las acciones Ver, Editar y Eliminar (borrado lógico: desaparece del listado activo).
  test('debe ver, editar y eliminar lógicamente un cliente', async ({ page }) => {
    await buscarEnTabla(page, cedula);
    const fila = page.locator('tbody tr', { hasText: cedula });
    await expect(fila).toHaveCount(1);

    // Ver detalle (campos en modo solo lectura).
    await fila.getByRole('button', { name: 'Ver' }).click();
    const modal = page.getByRole('dialog');
    await expect(modal.locator('input[name="cedula"]')).toHaveValue(cedula);
    await expect(modal.locator('input[name="cedula"]')).toHaveAttribute('readonly', '');
    await modal.locator('footer').getByRole('button', { name: 'Cerrar' }).click();

    // Editar datos del cliente y validar la actualización en la tabla.
    await fila.getByRole('button', { name: 'Editar' }).click();
    await modal.locator('input[name="nombre"]').fill(nombreEditado);
    await modal.locator('input[name="telefono"]').fill('0980001122');
    await modal.getByRole('button', { name: 'Guardar' }).click();

    await expect(modal).toBeHidden();
    await buscarEnTabla(page, cedula);
    await expect(fila).toContainText(nombreEditado);
    await expect(fila).toContainText('0980001122');

    // Eliminar cliente (soft delete: GET /api/clientes solo retorna estado = true, por lo que desaparece).
    await fila.getByRole('button', { name: 'Eliminar' }).click();
    await expect(modal).toContainText(`¿Eliminar ${nombreEditado} Prueba?`);
    await modal.locator('footer').getByRole('button', { name: 'Eliminar' }).click();

    await expect(modal).toBeHidden();
    await buscarEnTabla(page, cedula);
    await expect(page.locator('tbody tr', { hasText: cedula })).toHaveCount(0);
  });
});
