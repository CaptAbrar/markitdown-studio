import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores([
    'dist',
    'dist-extension',
    'release',
    'runtime',
    '.agents',
    '.clerk',
    '.wrangler',
    '**/*.min.js',
    'MarkItDown Companion Extension/lib/*.min.js',
    'MarkItDown Companion Extension/lib/o200k_base.js',
    'MarkItDown Companion Extension/preview/katex/**'
  ]),
  {
    files: ['src/**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
  {
    files: ['MarkItDown Companion Extension/**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.webextensions,
        ChatExporter: 'writable',
        ChatGPTEngine: 'writable',
        ClaudeEngine: 'writable',
        GeminiEngine: 'writable',
        TokenCounter: 'writable',
        SummaryPrompts: 'writable',
        Prompts: 'writable',
        JSZip: 'readonly',
        docx: 'readonly',
        html2canvas: 'readonly',
        marked: 'readonly',
        renderMathInElement: 'readonly',
      },
    },
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-redeclare': 'off',
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    files: [
      'scripts/**/*.{js,mjs}',
      'electron/**/*.{js,cjs}',
      'MarkItDown Companion Extension/icons/**/*.js',
      '*.{js,cjs}'
    ],
    extends: [js.configs.recommended],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['worker/**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: {
      globals: {
        ...globals.worker,
      },
    },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
])
