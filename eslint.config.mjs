import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['node_modules/', '**/out/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  // A field that is taken off a record on purpose: ({ privateNote: _, ...rest }) => rest
  { rules: { '@typescript-eslint/no-unused-vars': ['error', { varsIgnorePattern: '^_', argsIgnorePattern: '^_' }] } },
);
