import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { getLocalSupabaseStatus } from "./local-supabase.mjs";

const path = resolve(process.cwd(), ".env.local");
const status = getLocalSupabaseStatus();
if (!status.ANON_KEY) throw new Error("Supabase local status did not return ANON_KEY.");

let lines = existsSync(path) ? readFileSync(path, "utf8").split(/\r?\n/) : [];
const oldUrl = lines.find((line) => line.startsWith("NEXT_PUBLIC_SUPABASE_URL="))?.split("=").slice(1).join("=").trim();
if (oldUrl) {
  try {
    const hostname = new URL(oldUrl).hostname.replace(/^\[|\]$/g, "");
    if (!["127.0.0.1", "localhost", "::1"].includes(hostname)) {
      throw new Error("Existing .env.local points outside loopback; it was left unchanged.");
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes("left unchanged")) throw error;
    throw new Error("Existing .env.local has an invalid Supabase URL; it was left unchanged.");
  }
}

const replacements = new Map([
  ["NEXT_PUBLIC_SUPABASE_URL", status.API_URL],
  ["NEXT_PUBLIC_SUPABASE_ANON_KEY", status.ANON_KEY],
  ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", ""],
  ["NEXT_PUBLIC_SITE_URL", "http://localhost:3000"],
  ["SUPABASE_MODE", "local"],
  ["SPC_LOCAL_PROPOSED_ADMIN_POLICY", "1"],
]);
const written = new Set();
lines = lines.map((line) => {
  const match = line.match(/^([A-Z][A-Z0-9_]*)=/);
  if (!match || !replacements.has(match[1])) return line;
  if (written.has(match[1])) return "";
  written.add(match[1]);
  return `${match[1]}=${replacements.get(match[1])}`;
});
for (const [key, value] of replacements) {
  if (!written.has(key)) lines.push(`${key}=${value}`);
}
writeFileSync(path, `${lines.filter((line, index, all) => line || index < all.length - 1).join("\n")}\n`, { encoding: "utf8", mode: 0o600 });
console.log(".env.local now uses the local API and anon key only. No service-role key was written.");
