const js = require('@eslint/js');

module.exports = [
  // 1. Archivos que ESLint no debe analizar
  {
    ignores: ['node_modules/**', 'coverage/**']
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
        module: 'readonly',
        require: 'readonly',
        exports: 'writable',
        console: 'readonly',
        // Variables globales de Jest para que no den error en las pruebas
        describe: 'readonly',
        it: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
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

      // 3. Exige usar 'const' o 'let' en lugar de 'var' para un código moderno
      'no-var': 'error',

      // 4. Exige usar 'const' en variables que nunca cambian de valor
      'prefer-const': 'error',

      // 5. Exige igualdad estricta (=== y !==) para evitar conversiones inesperadas de tipos
      'eqeqeq': ['error', 'always'],

      // 6. Prohíbe el uso de eval() por seguridad (previene inyección de código)
      'no-eval': 'error',

      // 7. Estandariza el uso de comillas simples ('') en los textos
      'quotes': ['error', 'single', { avoidEscape: true }],

      // 8. Exige el uso obligatorio de punto y coma (;) al final de cada sentencia
      'semi': ['error', 'always'],

      // 9. Permite usar console.log y console.error en el servidor backend
      'no-console': 'off'
    }
  }
];