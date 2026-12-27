import test from "node:test";
import assert from "node:assert/strict";
import { setup } from "./sqlite";
import { accounts } from "../Backend/identity";
test("Create an account, log out, sign in again and verify the operator role", async () => {
  const { sql } = setup();
  const auth = accounts(sql);
  const input = {
    name: "Dev Mehta",
    email: "rider@example.com",
    password: crypto.randomUUID(),
    register: true,
  };
  const token = await auth.login(input, "127.0.0.1");
  const rider = auth.get(token);
  assert.equal(rider?.fullName, input.name);
  assert.equal(rider?.operator, 0);
  auth.logout(token);
  assert(!auth.get(token));
  const other = await auth.login({ ...input, register: false }, "127.0.0.1");
  assert.equal(auth.get(other)?.userId, rider?.userId);
  sql.prepare("UPDATE accounts SET operator=1 WHERE email=?").run(input.email);
  assert.equal(auth.get(other)?.operator, 1);
  sql.close();
});
test("Account validation, duplicate signups and password checks", async () => {
  const { sql } = setup();
  const auth = accounts(sql);
  const input = {
    name: "Aarav Shah",
    email: "new@example.com",
    password: crypto.randomUUID(),
    register: true,
  };
  await assert.rejects(
    auth.login({ ...input, password: "short" }, "127.0.0.1"),
  );
  await auth.login(input, "127.0.0.1");
  await assert.rejects(auth.login(input, "127.0.0.1"));
  await assert.rejects(
    auth.login(
      { ...input, register: false, password: crypto.randomUUID() },
      "127.0.0.1",
    ),
  );
  assert(!auth.get("other"));
  sql.close();
});
