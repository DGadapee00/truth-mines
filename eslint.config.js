import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/dist/', 'cathedral/.iwsdk/', 'data/', 'node_modules/', 'pipeline/', 'test-results/', 'playwright-report/', 'e2e/output/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  // Node scripts (the secret scan, the grounding copy) run outside the browser and the Worker.
  {
    files: ['scripts/**/*.mjs', 'worker/scripts/**/*.mjs'],
    languageOptions: { globals: { process: 'readonly', console: 'readonly', URL: 'readonly' } },
  },
  // The shore's places are drawings, carried over as they were approved and not typed line by line. What goes
  // in and out of them is typed in cathedral/src/shore/kit.ts.
  {
    files: ['cathedral/src/shore/scenes/*.ts', 'e2e/shore-plays.ts'],
    rules: { '@typescript-eslint/ban-ts-comment': 'off' },
  },
  // CLAUDE.md rule 1: core/ is pure graph logic. No three.js, nothing from app/.
  {
    files: ['core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['three', 'three/*', 'troika-three-text'], message: 'core/ must not import rendering code (CLAUDE.md rule 1).' },
            { group: ['**/app/**', '../app/*', '../../app/*'], message: 'core/ must not import from app/ (CLAUDE.md rule 1).' },
          ],
        },
      ],
    },
  },
);
