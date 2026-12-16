const { test, expect } = require('@playwright/test');
const { CREDENCIALES, iniciarSesion } = require('./helpers/auth');

test.describe('Autenticación y sesión del panel', () => {
  test('debe bloquear el acceso a /api/clientes sin sesión iniciada (401)', async ({ request }) => {
    const res = await request.get('/api/clientes');
    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error).toMatch(/Inicia sesión/i);
  });

  test('debe validar campos vacíos en el formulario de inicio de sesión', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page.locator('#error-usuario')).toHaveText('Ingresa el usuario.');
    await expect(page.locator('#error-clave')).toHaveText('Ingresa la contraseña.');
  });

  test('debe rechazar credenciales incorrectas', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[name="usuario"]').fill(CREDENCIALES.usuario);
    await page.locator('input[name="clave"]').fill('clave_erronea');
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page.locator('.login-error')).toHaveText('Usuario o contraseña incorrectos.');
  });

  test('debe iniciar sesión, mostrar las 4 secciones y cerrar sesión correctamente', async ({ page }) => {
    await iniciarSesion(page);

    const nav = page.locator('header nav');
    await expect(nav.getByRole('button', { name: 'Clientes' })).toBeVisible();
    await expect(nav.getByRole('button', { name: 'Platos' })).toBeVisible();
    await expect(nav.getByRole('button', { name: 'Facturas' })).toBeVisible();
    await expect(nav.getByRole('button', { name: 'Métodos de pago' })).toBeVisible();

    await page.getByRole('button', { name: 'Salir' }).click();
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  });
});
