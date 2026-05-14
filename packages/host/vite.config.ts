import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { federation } from '@module-federation/vite'

export default defineConfig(({ mode }) => ({
  base: mode === 'production' ? '/verifykit/' : '/',
  plugins: [
    react(),
    federation({
      name: 'verifykit_host',
      remotes: {
        verifykit_sdk: {
          type: 'module',
          name: 'verifykit_sdk',
          entry:
            mode === 'production'
              ? '/verifykit/sdk/remoteEntry.js'
              : 'http://localhost:5174/remoteEntry.js',
        },
      },
      shared: {
        react: { singleton: true, requiredVersion: '^19.0.0' },
        'react-dom': { singleton: true, requiredVersion: '^19.0.0' },
        '@tanstack/react-query': { singleton: true },
      },
    }),
  ],
  build: { target: 'esnext', modulePreload: false, minify: false },
  server: { port: 5173, strictPort: true, host: '127.0.0.1' },
  preview: { port: 4173, strictPort: true, host: '127.0.0.1' },
}))
