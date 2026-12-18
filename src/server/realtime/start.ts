import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());
void import("./server").catch((error: unknown) => {
  console.error(
    "Could not start CineView realtime server",
    error instanceof Error ? error.message : "unknown error",
  );
  process.exitCode = 1;
});
