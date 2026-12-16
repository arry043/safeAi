import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

export async function loadUsage(): Promise<unknown> {
  const file = path.join(process.cwd(), "data/service-usage.json");
  return JSON.parse(await readFile(file, "utf8"));
}
