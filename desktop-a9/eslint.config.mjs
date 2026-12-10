import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';

// Tiny local rule: core `no-unused-vars` does not understand JSX, so mark every
// JSX element name as "used" (this replaces the eslint-plugin-react dependency).
const jsxUsesVars = {
  meta: { type: 'problem', schema: [] },
  create(context) {
    return {
      JSXOpeningElement(node) {
        if (node.name.type === 'JSXIdentifier' && /^[A-Z]/.test(node.name.name)) {
          context.sourceCode.markVariableAsUsed(node.name.name, node);
        }
      }
    };
  }
};

const unused = ['error', { varsIgnorePattern: '^React$' }];

export default [
  { ignores: ['node_modules/**', 'dist/**', 'release/**', 'coverage/**', 'a11y-report/**'] },
  {
    files: ['a11y/**/*.mjs'],
    languageOptions: { sourceType: 'module', globals: { ...globals.node, ...globals.browser, axe: 'readonly' } },
    rules: { ...js.configs.recommended.rules, 'no-unused-vars': unused }
  },
  {
    files: ['src/**/*.{js,jsx}', 'vite.config.js'],
    plugins: { 'react-hooks': reactHooks, local: { rules: { 'jsx-uses-vars': jsxUsesVars } } },
    languageOptions: {
      sourceType: 'module',
      globals: { ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } }
    },
    rules: {
      ...js.configs.recommended.rules,
      'no-unused-vars': unused,
      'local/jsx-uses-vars': 'error',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error'
    }
  },
  {
    files: ['*.cjs', 'main/**/*.cjs', 'shared/**/*.cjs', 'tests/**/*.cjs', 'babel.config.cjs'],
    languageOptions: { sourceType: 'commonjs', globals: { ...globals.node, ...globals.jest } },
    rules: { ...js.configs.recommended.rules, 'no-unused-vars': unused }
  },
  {
    files: ['tests/**/*.{js,jsx}'],
    plugins: { local: { rules: { 'jsx-uses-vars': jsxUsesVars } } },
    languageOptions: {
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node, ...globals.jest },
      parserOptions: { ecmaFeatures: { jsx: true } }
    },
    rules: { ...js.configs.recommended.rules, 'no-unused-vars': unused, 'local/jsx-uses-vars': 'error' }
  }
];
