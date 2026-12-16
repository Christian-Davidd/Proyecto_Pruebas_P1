const { test, expect } = require('@playwright/test');
const { iniciarSesion, irASeccion, buscarEnTabla } = require('./helpers/auth');
const { ejecutarLimpieza } = require('./helpers/db');

test.describe('Tabla: plato', () => {
  const sufijo = Date.now().toString().slice(-6);
  const nombreOriginal = `PW Plato ${sufijo}`;
  const nombreEditado = `PW Plato Especial ${sufijo}`;

  test.beforeEach(async ({ page }) => {
    await iniciarSesion(page);
    await irASeccion(page, 'Platos');
  });

  test.afterAll(async () => {
    await ejecutarLimpieza(async (client) => {
      await client.query('DELETE FROM plato WHERE nombre = ANY($1)', [[nombreOriginal, nombreEditado]]);
    });
  });

  test('debe crear, ver y editar un plato', async ({ page }) => {
    await page.getByRole('button', { name: 'Nuevo plato' }).click();
    const modal = page.getByRole('dialog');

    await modal.locator('input[name="nombre"]').fill(nombreOriginal);
    await modal.locator('input[name="categoria"]').fill('Entradas');
    await modal.locator('input[name="precio"]').fill('11.50');
    await modal.locator('input[name="descripcion"]').fill('Plato temporal de prueba E2E');
    await modal.getByRole('button', { name: 'Guardar' }).click();

    await expect(modal).toBeHidden();
    await buscarEnTabla(page, nombreOriginal);
    const fila = page.locator('tbody tr', { hasText: nombreOriginal });
    await expect(fila).toHaveCount(1);
    await expect(fila).toContainText('$11.50');
    await expect(fila).toContainText('Disponible');

    // Ver detalle
    await fila.getByRole('button', { name: 'Ver' }).click();
    await expect(modal.locator('input[name="precio"]')).toHaveValue('11.50');
    await modal.locator('footer').getByRole('button', { name: 'Cerrar' }).click();

    // Editar plato
    await fila.getByRole('button', { name: 'Editar' }).click();
    await modal.locator('input[name="nombre"]').fill(nombreEditado);
    await modal.locator('input[name="precio"]').fill('13.25');
    await modal.getByRole('button', { name: 'Guardar' }).click();

    await expect(modal).toBeHidden();
    await buscarEnTabla(page, nombreEditado);
    const filaEditada = page.locator('tbody tr', { hasText: nombreEditado });
    await expect(filaEditada).toContainText('$13.25');
  });

  test('debe retirar un plato de la carta y reactivarlo al editar', async ({ page }) => {
    await buscarEnTabla(page, nombreEditado);
    const fila = page.locator('tbody tr', { hasText: nombreEditado });
    await expect(fila).toHaveCount(1);

    // Retirar (soft delete: permanece en tabla como "Fuera de carta")
    await fila.getByRole('button', { name: 'Retirar' }).click();
    const modal = page.getByRole('dialog');
    await expect(modal).toContainText(`¿Retirar ${nombreEditado} de la carta?`);
    await modal.locator('footer').getByRole('button', { name: 'Retirar' }).click();

    await expect(modal).toBeHidden();
    await buscarEnTabla(page, nombreEditado);
    await expect(fila).toContainText('Fuera de carta');
    await expect(fila.getByRole('button', { name: 'Retirar' })).toHaveCount(0);
    await expect(fila.getByRole('button', { name: 'Editar' })).toBeVisible();

    // Reactivar disponibilidad desde Editar
    await fila.getByRole('button', { name: 'Editar' }).click();
    await modal.locator('select[name="disponibilidad"]').selectOption('true');
    await modal.getByRole('button', { name: 'Guardar' }).click();

    await expect(modal).toBeHidden();
    await buscarEnTabla(page, nombreEditado);
    await expect(fila).toContainText('Disponible');
  });
});
