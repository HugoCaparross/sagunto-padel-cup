import { createInterface } from "node:readline";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { getLocalSupabaseStatus } from "./local-supabase.mjs";

if (!process.stdin.isTTY || !process.stdout.isTTY || typeof process.stdin.setRawMode !== "function") {
  throw new Error("Run this local-only account setup in an interactive terminal.");
}

function prompt(question) {
  const readline = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => readline.question(question, (answer) => { readline.close(); resolve(answer.trim()); }));
}

function promptHidden(question) {
  process.stdout.write(question);
  return new Promise((resolve, reject) => {
    let value = "";
    const onData = (chunk) => {
      for (const char of chunk.toString("utf8")) {
        if (char === "\u0003") {
          process.stdin.off("data", onData);
          process.stdin.setRawMode(false);
          process.stdout.write("\n");
          reject(new Error("Cancelled."));
          return;
        }
        if (char === "\r" || char === "\n") {
          process.stdin.off("data", onData);
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdout.write("\n");
          resolve(value);
          return;
        }
        if (char === "\u007f" || char === "\b") value = value.slice(0, -1);
        else if (char >= " ") value += char;
      }
    };
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on("data", onData);
  });
}

const status = getLocalSupabaseStatus();
if (!status.SERVICE_ROLE_KEY) throw new Error("Supabase local status did not return its local service key.");
const email = await prompt("Local administrator email: ");
const displayName = await prompt("Display name: ");
const password = await promptHidden("Password (12+ characters, input hidden): ");
if (!email || !displayName || password.length < 12) throw new Error("Email, display name and a 12-character password are required.");
if ((await prompt('Type LOCAL ONLY to continue: ')) !== "LOCAL ONLY") throw new Error("Local account creation cancelled.");

const supabase = createClient(status.API_URL, status.SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const { data, error } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { display_name: displayName },
});
if (error || !data.user) throw new Error("Supabase local could not create the confirmed Auth account.");

const { error: bootstrapError } = await supabase.rpc("local_bootstrap_first_owner", {
  p_user_id: data.user.id,
  p_operation_id: randomUUID(),
  p_reason: "Owner approved local development account bootstrap",
});
if (bootstrapError) {
  const { error: cleanupError } = await supabase.auth.admin.deleteUser(data.user.id);
  if (cleanupError) throw new Error("Bootstrap failed and local account cleanup also failed; inspect this local Auth user before retrying.");
  throw new Error("Local bootstrap refused; the newly created local Auth user was removed.");
}

console.log("Local development owner created and bootstrap recorded. Credentials were not printed or written to files.");
