import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist/', 'dist-single/', 'coverage/', 'node_modules/', '.cache/', 'android/', 'ios/'] },
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.browser } },
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
    },
  },
  { files: ['vite.config.js', 'eslint.config.js', 'scripts/**/*.mjs'], languageOptions: { globals: { ...globals.node } } },
  { files: ['public/sw.js'], languageOptions: { globals: { ...globals.serviceworker } } },
];
