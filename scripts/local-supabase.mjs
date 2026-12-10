import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const configPath = resolve(root, "supabase/config.toml");
const remoteLinkPath = resolve(root, ".supabase/project-ref");

export function assertLocalProject() {
  if (!existsSync(configPath)) throw new Error("supabase/config.toml is missing.");
  const config = readFileSync(configPath, "utf8");
  if (!/^project_id\s*=\s*"sagunto-padel-cup-local"\s*$/m.test(config)) {
    throw new Error("The Supabase config is not the fixed SPC local project.");
  }
  if (existsSync(remoteLinkPath)) {
    throw new Error("This checkout contains a Supabase remote link; local-only helper stopped without contacting it.");
  }
}

export function parseSupabaseEnv(output) {
  const values = {};
  for (const line of output.split(/\r?\n/)) {
    const match = line.match(/^([A-Z][A-Z0-9_]*)=(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    values[match[1]] = value;
  }
  return values;
}

export function getLocalSupabaseStatus() {
  assertLocalProject();
  const env = {
    ...process.env,
    SUPABASE_TELEMETRY_DISABLED: "1",
    SUPABASE_NO_UPDATE_NOTIFIER: "1",
  };
  for (const key of ["SUPABASE_PROJECT_ID", "SUPABASE_DB_PASSWORD", "SUPABASE_ACCESS_TOKEN", "SUPABASE_YES"]) {
    delete env[key];
  }
  let output;
  try {
    output = execFileSync("npx.cmd", ["supabase", "status", "--output", "env"], {
      cwd: root,
      env,
      encoding: "utf8",
      windowsHide: true,
      shell: true,
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    throw new Error("Supabase local is not running. Start Docker Desktop/WSL and run `npm run supabase:start`.");
  }
  const values = parseSupabaseEnv(output);
  const apiUrl = values.API_URL;
  if (!apiUrl) throw new Error("Supabase local status did not return API_URL.");
  const hostname = new URL(apiUrl).hostname.replace(/^\[|\]$/g, "");
  if (!["127.0.0.1", "localhost", "::1"].includes(hostname)) {
    throw new Error("Supabase status returned a non-loopback API URL; local-only operation refused.");
  }
  return values;
}
