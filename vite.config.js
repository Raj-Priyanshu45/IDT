import { defineConfig } from "vite";

const server = { port: 5171, strictPort: true, proxy: { "/api": "http://127.0.0.1:8081" } };
export default defineConfig({ server, preview: server });
