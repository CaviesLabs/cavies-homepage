// Lets a node test import the page's TypeScript as the app does: "@/..." from studio/, imports without an
// extension (".ts", then "/index.ts"), and JSON without an import attribute. Node strips the types.
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = new URL("../", import.meta.url);
const tryFile = (url) => {
  for (const ext of ["", ".ts", ".tsx", "/index.ts"]) {
    const u = new URL(url.href + ext);
    if (existsSync(fileURLToPath(u)) && (ext || /\.\w+$/.test(u.pathname))) return u.href;
  }
  return null;
};
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith("@/")) {
      const hit = tryFile(new URL(spec.slice(2), root));
      if (hit) return { url: hit, shortCircuit: true };
    }
    if ((spec.startsWith("./") || spec.startsWith("../")) && ctx.parentURL?.startsWith("file:") && !ctx.parentURL.includes("/node_modules/")) {
      const hit = tryFile(new URL(spec, ctx.parentURL));
      if (hit) return { url: hit, shortCircuit: true };
    }
    return next(spec, ctx);
  },
  load(url, ctx, next) {
    if (url.endsWith(".json") && url.startsWith("file:") && !url.includes("/node_modules/"))
      return { format: "module", source: `export default ${readFileSync(fileURLToPath(url), "utf8")};`, shortCircuit: true };
    if (/\.tsx?$/.test(url) && url.startsWith("file:") && !url.includes("/node_modules/"))
      return { format: "module-typescript", source: readFileSync(fileURLToPath(url), "utf8"), shortCircuit: true };
    return next(url, ctx);
  },
});
export const studio = fileURLToPath(root);
export { pathToFileURL };
