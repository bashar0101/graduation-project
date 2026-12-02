import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // In development the Spring Boot backend runs on 8080; forward API calls to it.
    proxy: { "/api": process.env.API_PROXY_TARGET || "http://localhost:8080" },
  },
});
