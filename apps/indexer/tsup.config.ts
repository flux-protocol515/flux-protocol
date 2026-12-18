import { defineConfig } from "tsup";

// Internal @flux/* packages are TypeScript source, so they are bundled into dist.
export default defineConfig({
  entry: ["src/main.ts"],
  format: ["esm"],
  target: "node20",
  platform: "node",
  noExternal: [/^@flux\//],
  clean: true,
  sourcemap: true,
});
