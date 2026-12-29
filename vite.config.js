import { defineConfig } from "vite";

export default defineConfig({
    /* относительные пути — сайт работает и в корне домена, и в подпапке /pointing-test/ */
    base: "./",
    build: {
        target: "es2020",
        outDir: "dist",
        assetsInlineLimit: 4096,
        chunkSizeWarningLimit: 1800,
    },
    server: {
        host: true,
        port: 5173,
    },
    preview: {
        host: true,
        port: 4173,
    },
});
