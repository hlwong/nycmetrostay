var _a;
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
var backendTarget = (_a = process.env.VITE_BACKEND_TARGET) !== null && _a !== void 0 ? _a : "http://localhost:8000";
export default defineConfig({
    plugins: [react(), tailwindcss()],
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src")
        }
    },
    server: {
        host: "0.0.0.0",
        proxy: {
            "/api": {
                target: backendTarget,
                changeOrigin: true
            }
        }
    },
    test: {
        environment: "jsdom",
        setupFiles: "./src/setupTests.ts"
    }
});
