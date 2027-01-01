import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// 手元の API サーバーと同じ PORT を見て、転送先を決める。
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: { proxy: { '/api': `http://localhost:${loadEnv(mode, process.cwd(), 'PORT').PORT ?? 8787}` } },
}));
