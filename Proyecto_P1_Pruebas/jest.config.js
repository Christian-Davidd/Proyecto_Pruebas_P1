module.exports = {
  testEnvironment: 'node',
  maxWorkers: 1, // Ejecuta los tests uno por uno para no chocar en PostgreSQL
  testPathIgnorePatterns: ['/node_modules/', '/e2e/'],
  collectCoverageFrom: ['src/**/*.js'],
  coverageThreshold: {
    global: {
      statements: 99,
      branches: 99,
      functions: 99,
      lines: 99
    }
  },
  testTimeout: 30000
};
