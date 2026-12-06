import { readFile } from "node:fs/promises";
import type { LoadHook } from "node:module";
import { transform } from "esbuild";

export const load: LoadHook = async (url, context, next) => {
  if (!url.startsWith("file:") || !url.endsWith(".tsx")) return next(url, context);
  const source = await readFile(new URL(url), "utf8");
  const { code } = await transform(source, { loader: "tsx", jsx: "automatic", format: "esm" });
  return { format: "module", source: code, shortCircuit: true };
};
