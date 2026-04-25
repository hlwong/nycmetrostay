var _a;
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
var backendTarget = (_a = process.env.VITE_BACKEND_TARGET) !== null && _a !== void 0 ? _a : 'http://localhost:8000';
export default defineConfig({
    plugins: [react()],
    server: {
        host: '0.0.0.0',
        proxy: {
            '/api': {
                target: backendTarget,
                changeOrigin: true,
            },
        },
    },
    test: {
        environment: 'jsdom',
        setupFiles: './src/setupTests.ts',
    },
});
