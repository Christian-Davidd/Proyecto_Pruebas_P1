const { defineConfig, devices } = require('@playwright/test');

// Configuración E2E de Playwright para el panel web del restaurante (Chromium y Firefox).
module.exports = defineConfig({
  testDir: './e2e',
  // Los specs comparten la base de datos PostgreSQL, por lo que se ejecutan secuencialmente en 1 worker.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30000,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  // Navegadores donde se ejecuta cada archivo .spec.js
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
  ],
  // Reutiliza el servidor si ya está levantado en el puerto 3000; si no, lo inicia automáticamente.
  webServer: {
    command: 'node server.js',
    url: 'http://localhost:3000/sesion',
    reuseExistingServer: true,
    timeout: 30000,
  },
});
