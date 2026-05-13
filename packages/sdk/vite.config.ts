import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { federation } from '@module-federation/vite'

export default defineConfig(({ mode }) => ({
  base: mode === 'production' ? '/verifykit/sdk/' : '/',
  plugins: [
    react(),
    federation({
      name: 'verifykit_sdk',
      filename: 'remoteEntry.js',
      exposes: {
        './VerifyKit': './src/VerifyKit.tsx',
        './types': './src/types/index.ts',
        './mocks': './src/api/browser.ts',
      },
      shared: {
        react: { singleton: true, requiredVersion: '^19.0.0' },
        'react-dom': { singleton: true, requiredVersion: '^19.0.0' },
        '@tanstack/react-query': { singleton: true },
      },
    }),
  ],
  build: {
    target: 'esnext',
    cssCodeSplit: false,
    modulePreload: false,
    minify: false,
  },
  server: { port: 5174, strictPort: true, cors: true },
  preview: { port: 5174 },
}))
