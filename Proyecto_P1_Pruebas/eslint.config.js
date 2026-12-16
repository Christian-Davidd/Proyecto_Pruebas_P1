const js = require('@eslint/js');

module.exports = [
  // 1. Archivos que ESLint no debe analizar
  {
    ignores: ['node_modules/**', 'coverage/**', 'frontend/**', 'playwright-report/**', 'test-results/**']
  },

  // 2. Configuración y reglas principales del proyecto
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'commonjs',
      globals: {
        // Variables globales de Node.js
        process: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        module: 'readonly',
        require: 'readonly',
        exports: 'writable',
        console: 'readonly',

        // Variables globales de Jest
        describe: 'readonly',
        it: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
        beforeEach: 'readonly', // Soluciona el error en los tests
        afterEach: 'readonly',  // Soluciona el error en los tests
        jest: 'readonly'
      }
    },
    rules: {
      // Activa las reglas base recomendadas de ESLint
      ...js.configs.recommended.rules,

      // 1. Evita variables sin usar, pero permite 'req', 'res', 'next', 'err' y 'error' de Express/catch
      'no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^(next|req|res|err|error)$',
          caughtErrorsIgnorePattern: '^(err|error)$'
        }
      ],

      // 2. Prohíbe usar variables que no han sido declaradas previamente
      'no-undef': 'error',

      // 3. Exige usar 'const' o 'let' en lugar de 'var'
      'no-var': 'error',

      // 4. Exige usar 'const' en variables que nunca cambian de valor
      'prefer-const': 'error',

      // 5. Exige igualdad estricta (=== y !==)
      'eqeqeq': ['error', 'always'],

      // 6. Prohíbe el uso de eval() por seguridad
      'no-eval': 'error',

      // 7. Estandariza el uso de comillas simples ('')
      'quotes': ['error', 'single', { avoidEscape: true }],

      // 8. Exige el uso obligatorio de punto y coma (;)
      'semi': ['error', 'always'],

      // 9. Permite usar console.log y console.error en el servidor backend
      'no-console': 'off'
    }
  }
];
