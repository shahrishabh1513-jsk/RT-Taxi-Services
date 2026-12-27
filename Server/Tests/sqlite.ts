import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { adapter } from "../Backend/database";
export function setup() {
  const sql = new DatabaseSync(":memory:");
  sql.exec(readFileSync("Database/schema.sql", "utf8"));
  return { sql, db: adapter(sql) };
}
