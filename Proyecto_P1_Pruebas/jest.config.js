module.exports = {
  testEnvironment: 'node',
  maxWorkers: 1, // Ejecuta los tests uno por uno para no chocar en PostgreSQL
  testPathIgnorePatterns: ['/node_modules/', '/e2e/'],
  coveragePathIgnorePatterns: ['/node_modules/', 'src/server.js'],
  coverageThreshold: {
    global: {
      statements: 70,
      branches: 70,
      functions: 70,
      lines: 70
    }
  },
  testTimeout: 30000
};