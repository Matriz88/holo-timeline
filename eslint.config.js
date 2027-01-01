import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier/flat';
import astro from 'eslint-plugin-astro';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['dist/', '.astro/', '.yarn/', '.tmp/', 'raw/', 'project/']),
  js.configs.recommended,
  tseslint.configs.recommended,
  astro.configs.recommended,
  { rules: { 'no-empty': ['error', { allowEmptyCatch: true }] } },
  prettier,
);
