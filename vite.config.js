import { defineConfig } from "vite";

const server = { port: 5174, strictPort: true };
export default defineConfig({ server, preview: server });
