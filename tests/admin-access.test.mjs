import test from "node:test";
import assert from "node:assert/strict";
import { ADMIN_AUTHORIZATION_POLICY_READY, isLocalProposedAdminPolicyReady } from "../.test-dist/lib/admin/policy.js";

test("admin permission checks fail closed while A-03 and A-05 are pending", () => {
  assert.equal(ADMIN_AUTHORIZATION_POLICY_READY, false);
  const local = {
    NODE_ENV: "development",
    SUPABASE_MODE: "local",
    SPC_LOCAL_PROPOSED_ADMIN_POLICY: "1",
    NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  };
  assert.equal(isLocalProposedAdminPolicyReady(local), true);
  assert.equal(isLocalProposedAdminPolicyReady({ ...local, NODE_ENV: "production" }), false);
  assert.equal(isLocalProposedAdminPolicyReady({ ...local, NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co" }), false);
  assert.equal(isLocalProposedAdminPolicyReady({ ...local, SPC_LOCAL_PROPOSED_ADMIN_POLICY: "0" }), false);
  assert.equal(isLocalProposedAdminPolicyReady({ ...local, NEXT_PUBLIC_SUPABASE_URL: "invalid" }), false);
});
