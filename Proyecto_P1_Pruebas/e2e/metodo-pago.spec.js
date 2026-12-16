const { test, expect } = require('@playwright/test');
const { iniciarSesion, irASeccion, buscarEnTabla } = require('./helpers/auth');
const { ejecutarLimpieza } = require('./helpers/db');

test.describe('Tabla: metodo_pago', () => {
  const sufijo = Date.now().toString().slice(-6);
  const nombreOriginal = `PW Metodo ${sufijo}`;
  const nombreEditado = `PW Metodo Editado ${sufijo}`;

  test.beforeEach(async ({ page }) => {
    await iniciarSesion(page);
    await irASeccion(page, 'Métodos de pago');
  });

  test.afterAll(async () => {
    await ejecutarLimpieza(async (client) => {
      await client.query('DELETE FROM metodo_pago WHERE nombre = ANY($1)', [[nombreOriginal, nombreEditado]]);
    });
  });

  test('debe crear un método de pago y rechazar nombre duplicado', async ({ page }) => {
    await page.getByRole('button', { name: 'Nuevo método de pago' }).click();
    const modal = page.getByRole('dialog');

    await modal.locator('input[name="nombre"]').fill(nombreOriginal);
    await modal.locator('input[name="descripcion"]').fill('Método creado por Playwright');
    await modal.getByRole('button', { name: 'Guardar' }).click();

    await expect(modal).toBeHidden();
    await buscarEnTabla(page, nombreOriginal);
    await expect(page.locator('tbody tr', { hasText: nombreOriginal })).toHaveCount(1);

    // Rechazar duplicado
    await page.getByRole('button', { name: 'Nuevo método de pago' }).click();
    await modal.locator('input[name="nombre"]').fill(nombreOriginal);
    await modal.getByRole('button', { name: 'Guardar' }).click();

    await expect(modal.getByRole('alert')).toHaveText('El nombre del método de pago ya existe');
    await modal.getByRole('button', { name: 'Cancelar' }).click();
  });

  test('debe ver, editar y eliminar lógicamente un método de pago', async ({ page }) => {
    await buscarEnTabla(page, nombreOriginal);
    const fila = page.locator('tbody tr', { hasText: nombreOriginal });
    await expect(fila).toHaveCount(1);

    // Ver
    await fila.getByRole('button', { name: 'Ver' }).click();
    const modal = page.getByRole('dialog');
    await expect(modal.locator('input[name="nombre"]')).toHaveValue(nombreOriginal);
    await modal.locator('footer').getByRole('button', { name: 'Cerrar' }).click();

    // Editar
    await fila.getByRole('button', { name: 'Editar' }).click();
    await modal.locator('input[name="nombre"]').fill(nombreEditado);
    await modal.locator('input[name="descripcion"]').fill('Descripción actualizada');
    await modal.getByRole('button', { name: 'Guardar' }).click();

    await expect(modal).toBeHidden();
    await buscarEnTabla(page, nombreEditado);
    const filaEditada = page.locator('tbody tr', { hasText: nombreEditado });
    await expect(filaEditada).toContainText('Descripción actualizada');

    // Eliminar (soft delete: desaparece del listado activo)
    await filaEditada.getByRole('button', { name: 'Eliminar' }).click();
    await expect(modal).toContainText(`¿Eliminar ${nombreEditado}?`);
    await modal.locator('footer').getByRole('button', { name: 'Eliminar' }).click();

    await expect(modal).toBeHidden();
    await buscarEnTabla(page, nombreEditado);
    await expect(page.locator('tbody tr', { hasText: nombreEditado })).toHaveCount(0);
  });
});
