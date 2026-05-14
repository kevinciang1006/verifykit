import js from '@eslint/js'
import tsParser from '@typescript-eslint/parser'
import tsPlugin from '@typescript-eslint/eslint-plugin'
import reactPlugin from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'

export default [
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true } },
      globals: { window: 'readonly', document: 'readonly', console: 'readonly', URL: 'readonly', fetch: 'readonly', self: 'readonly', navigator: 'readonly', setTimeout: 'readonly', clearTimeout: 'readonly', HTMLElement: 'readonly', HTMLDivElement: 'readonly', HTMLInputElement: 'readonly', HTMLButtonElement: 'readonly', HTMLImageElement: 'readonly', CustomEvent: 'readonly', URLSearchParams: 'readonly', FormData: 'readonly', File: 'readonly', Blob: 'readonly', Worker: 'readonly', Event: 'readonly', AbortSignal: 'readonly', Response: 'readonly', Headers: 'readonly', Request: 'readonly' },
    },
    plugins: { '@typescript-eslint': tsPlugin, react: reactPlugin, 'react-hooks': reactHooks },
    rules: {
      ...tsPlugin.configs.recommended.rules,
      ...reactPlugin.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-explicit-any': 'error',
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
    },
    settings: { react: { version: '19' } },
  },
  {
    files: ['playwright.config.ts', 'tests/**/*.ts'],
    languageOptions: {
      globals: { process: 'readonly', Buffer: 'readonly', __dirname: 'readonly', __filename: 'readonly' },
    },
  },
  { ignores: ['**/dist/**', '**/node_modules/**', 'packages/host/public/mockServiceWorker.js'] },
]
