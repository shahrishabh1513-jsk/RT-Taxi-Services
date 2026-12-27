import {
  randomBytes,
  scrypt,
  timingSafeEqual,
  createHash,
  randomUUID,
} from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { z } from "zod";
const schema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(12).max(128),
  register: z.boolean(),
  name: z.string().trim().min(2).max(70).optional(),
});
const hash = (v: string) => createHash("sha256").update(v).digest("hex");
function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (err, key) => (err ? reject(err) : resolve(key)),
    ),
  );
}
export function accounts(sql: DatabaseSync) {
  sql.exec(`CREATE TABLE IF NOT EXISTS accounts (userId TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,fullName TEXT NOT NULL,salt TEXT NOT NULL,password BLOB NOT NULL,operator INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY,userId TEXT NOT NULL,expires INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS session_user ON sessions(userId);
 CREATE TABLE IF NOT EXISTS attempts (bucket TEXT PRIMARY KEY,window INTEGER NOT NULL,total INTEGER NOT NULL);`);
  function get(token: string) {
    return sql
      .prepare(
        "SELECT a.userId,a.email,a.fullName,a.operator FROM accounts a JOIN sessions s ON a.userId=s.userId WHERE s.token=? AND s.expires>?",
      )
      .get(hash(token), Date.now()) as
      | { userId: string; email: string; fullName: string; operator: number }
      | undefined;
  }
  function logout(token: string) {
    sql.prepare("DELETE FROM sessions WHERE token=?").run(hash(token));
  }
  function limit(value: string, maximum: number) {
    const window = Math.floor(Date.now() / 600000);
    const result = sql
      .prepare(
        "INSERT INTO attempts VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET total=CASE WHEN window=excluded.window THEN total+1 ELSE 1 END,window=excluded.window RETURNING total",
      )
      .get(hash(value), window);
    return Number(result!.total) <= maximum;
  }
  async function login(data: unknown, ip: string) {
    const input = schema.safeParse(data);
    if (!input.success)
      throw Error(
        "Check your email and use a password with at least 12 characters.",
      );
    const { register, name, password } = input.data;
    const email = input.data.email.toLowerCase();
    sql
      .prepare("DELETE FROM attempts WHERE window<?")
      .run(Math.floor(Date.now() / 600000) - 2);
    if (!limit("network:" + ip, 60) || !limit("account:" + email, 10))
      throw Error("Try again in ten minutes.");
    const record = sql
      .prepare("SELECT userId,password,salt FROM accounts WHERE email=?")
      .get(email) as
      | { userId: string; password: Uint8Array; salt: string }
      | undefined;
    const salt = record?.salt || randomBytes(16).toString("hex");
    const key = await derive(password, salt);
    let uid;
    if (register) {
      if (!name || record)
        throw Error("Unable to create account. Try logging in.");
      uid = randomUUID();
      const stored = sql
        .prepare(
          "INSERT OR IGNORE INTO accounts(userId,email,fullName,password,salt) VALUES(?,?,?,?,?)",
        )
        .run(uid, email, name, key, salt);
      if (!stored.changes) throw Error("Unable to create account.");
    } else {
      if (!record || !timingSafeEqual(record.password, key))
        throw Error("Incorrect email or password.");
      uid = record.userId;
    }
    const token = randomBytes(32).toString("hex");
    sql.prepare("DELETE FROM sessions WHERE expires<?").run(Date.now());
    sql
      .prepare("INSERT INTO sessions VALUES(?,?,?)")
      .run(hash(token), uid, Date.now() + 7 * 86400000);
    return token;
  }
  return { login, logout, get };
}
