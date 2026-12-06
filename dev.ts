import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const children = [
  spawn(process.execPath, [fileURLToPath(import.meta.resolve("pairz/gen")), "gen", "--watch"], {
    stdio: "inherit",
  }),
  spawn(
    process.execPath,
    [
      "--import",
      "./tsx.ts",
      "--import",
      "./front.ts",
      // SQLite (node:sqlite) is still experimental on Node 24, and says so at every start.
      "--disable-warning=ExperimentalWarning",
      "--watch",
      "server.ts",
    ],
    {
      stdio: "inherit",
    },
  ),
];
function stop() {
  for (const child of children) child.kill();
}
process.once("SIGINT", stop);
process.once("SIGTERM", stop);
for (const child of children) {
  child.once("exit", (code) => {
    if (code) process.exitCode = code;
    stop();
  });
}
