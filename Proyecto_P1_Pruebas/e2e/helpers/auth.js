const { expect } = require('@playwright/test');

const CREDENCIALES = {
  usuario: 'admin',
  clave: 'prueba123',
};

async function iniciarSesion(page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  await page.locator('input[name="usuario"]').fill(CREDENCIALES.usuario);
  await page.locator('input[name="clave"]').fill(CREDENCIALES.clave);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('button', { name: 'Salir' })).toBeVisible();
}

async function irASeccion(page, titulo) {
  await page.locator('header nav').getByRole('button', { name: titulo }).click();
  await expect(page.locator('main h1')).toContainText(titulo);
}

async function buscarEnTabla(page, texto) {
  const buscador = page.getByRole('searchbox', { name: 'Buscar' });
  await buscador.fill(texto);
}

module.exports = {
  CREDENCIALES,
  iniciarSesion,
  irASeccion,
  buscarEnTabla,
};
