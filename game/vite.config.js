import { defineConfig } from "vite";

// The old game portfolio is built into the /game folder of the site.
// Relative base so its assets resolve under /game/.
export default defineConfig({
  base: "./",
  build: {
    minify: "terser",
  },
});
