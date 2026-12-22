import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: { stdio: "src/stdio.ts" },
    format: ["esm"],
    target: "node20",
    platform: "node",
    noExternal: [/^@flux\//],
    banner: { js: "#!/usr/bin/env node" },
    clean: true,
    sourcemap: true,
  },
  {
    entry: { http: "src/http.ts" },
    format: ["esm"],
    target: "node20",
    platform: "node",
    noExternal: [/^@flux\//],
    clean: false,
    sourcemap: true,
  },
]);
