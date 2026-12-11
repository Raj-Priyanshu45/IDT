import { defineConfig } from "vite";

const server = { port: 5172, strictPort: true, proxy: { "/api": "http://127.0.0.1:8082" } };
export default defineConfig({ server, preview: server });
