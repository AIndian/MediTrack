// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const globals = require('globals');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'coverage/*'],
  },
  {
    // Every component must declare its props (runtime type checking with PropTypes)
    files: ['src/**/*.js'],
    rules: {
      'react/prop-types': 'error',
      'no-console': ['error', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'smart'],
    },
  },
  {
    // Jest globals for tests, mocks and setup files
    files: ['__tests__/**/*.js', 'test-utils/**/*.js', 'jest.*.js'],
    languageOptions: { globals: { ...globals.jest, ...globals.node } },
  },
]);
