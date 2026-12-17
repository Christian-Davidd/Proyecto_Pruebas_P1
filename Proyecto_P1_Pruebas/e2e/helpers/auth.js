const { expect } = require('@playwright/test');

// Credenciales de demostración definidas en la tabla public.usuario de PostgreSQL.
const CREDENCIALES = {
  usuario: 'admin',
  clave: 'prueba123',
};

// Inicia sesión desde la pantalla de login de React (frontend/app.js) y espera a que cargue la barra del panel.
async function iniciarSesion(page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  await page.locator('input[name="usuario"]').fill(CREDENCIALES.usuario);
  await page.locator('input[name="clave"]').fill(CREDENCIALES.clave);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('button', { name: 'Salir' })).toBeVisible();
}

// Cambia de pestaña en la barra de navegación superior y verifica el título de la sección.
async function irASeccion(page, titulo) {
  await page.locator('header nav').getByRole('button', { name: titulo }).click();
  await expect(page.locator('main h1')).toContainText(titulo);
}

// Escribe en el buscador de la tabla actual (útil cuando hay más de 8 registros paginados).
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
