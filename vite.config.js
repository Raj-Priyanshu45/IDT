import { defineConfig } from "vite";

const server = { port: 5173, strictPort: true };
export default defineConfig({ server, preview: server });
