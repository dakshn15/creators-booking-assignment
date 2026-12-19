import "server-only";
import { createClient } from "@libsql/client";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const url = process.env.TURSO_DATABASE_URL || "file:assignment.sqlite";
if (process.env.VERCEL && !process.env.TURSO_DATABASE_URL) throw new Error("TURSO_DATABASE_URL is required on Vercel");
const db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
const COOKIE = "creators_session";
const WEEK = 7 * 24 * 60 * 60;
let initialized: Promise<void> | undefined;

export type Account = { id: string; email?: string; phone?: string; firstName: string; lastName: string; username: string; photo?: string; theme?: string; font?: string; bookingsStarted?: boolean };
function rowAccount(row: Record<string, unknown>): Account {
  return { id: String(row.id), email: row.email ? String(row.email) : undefined, phone: row.phone ? String(row.phone) : undefined, firstName: String(row.first_name), lastName: String(row.last_name), username: String(row.username), photo: row.photo ? String(row.photo) : undefined, theme: row.theme ? String(row.theme) : undefined, font: row.font ? String(row.font) : undefined, bookingsStarted: Boolean(row.bookings_started) };
}
function hashPassword(password: string, salt = randomBytes(16).toString("hex")) { return salt + ":" + scryptSync(password, salt, 64).toString("hex"); }
function verifyPassword(password: string, stored: string) {
  const [salt, expected] = stored.split(":");
  if (!salt || !expected || !/^[a-f0-9]{128}$/.test(expected)) return false;
  return timingSafeEqual(Buffer.from(expected, "hex"), scryptSync(password, salt, 64));
}
function tokenHash(token: string) { return createHash("sha256").update(token).digest("hex"); }
export async function database() {
  initialized ||= (async () => {
    await db.execute("CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, email TEXT UNIQUE, phone TEXT UNIQUE, password_hash TEXT, first_name TEXT NOT NULL, last_name TEXT NOT NULL, username TEXT NOT NULL UNIQUE, photo TEXT, theme TEXT, font TEXT, bookings_started INTEGER NOT NULL DEFAULT 0)");
    await db.execute("CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id), expires_at INTEGER NOT NULL)");
    await db.execute("CREATE TABLE IF NOT EXISTS booking_state (account_id TEXT PRIMARY KEY REFERENCES accounts(id), state_json TEXT NOT NULL)");
    await db.execute({ sql: "INSERT OR IGNORE INTO accounts (id,email,phone,password_hash,first_name,last_name,username,bookings_started) VALUES (?,?,?,?,?,?,?,1)", args: ["demo-aanya", "aanya@example.com", "+919876543210", hashPassword("Demo@1234"), "Aanya", "Kapoor", "aanya"] });
  })().catch(error => { initialized = undefined; throw error; });
  await initialized;
  return db;
}
export async function findAccount(field: "email" | "phone" | "username", value: string): Promise<Account | null> {
  const client = await database();
  const result = await client.execute({ sql: `SELECT * FROM accounts WHERE ${field} = ?`, args: [value] });
  return result.rows[0] ? rowAccount(result.rows[0] as Record<string, unknown>) : null;
}
export async function getAccountWithPassword(email: string) {
  const client = await database();
  const result = await client.execute({ sql: "SELECT * FROM accounts WHERE email = ?", args: [email] });
  return result.rows[0] ? { account: rowAccount(result.rows[0] as Record<string, unknown>), passwordHash: String(result.rows[0].password_hash || "") } : null;
}
export { hashPassword, verifyPassword };
export async function createAccount(input: Omit<Account, "id" | "bookingsStarted"> & { password?: string }) {
  const client = await database();
  const id = randomBytes(16).toString("hex");
  await client.execute({ sql: "INSERT INTO accounts (id,email,phone,password_hash,first_name,last_name,username,photo,theme,font) VALUES (?,?,?,?,?,?,?,?,?,?)", args: [id, input.email || null, input.phone || null, input.password ? hashPassword(input.password) : null, input.firstName, input.lastName, input.username, input.photo || null, input.theme || null, input.font || null] });
  const { password: _password, ...safeInput } = input;
  void _password;
  return { ...safeInput, id, bookingsStarted: false } satisfies Account;
}
export async function createSession(accountId: string) {
  const token = randomBytes(32).toString("hex");
  const client = await database();
  await client.execute({ sql: "INSERT INTO sessions (token_hash,account_id,expires_at) VALUES (?,?,?)", args: [tokenHash(token), accountId, Date.now() + WEEK * 1000] });
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: WEEK });
}
export async function sessionAccount(): Promise<Account | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const client = await database();
  const result = await client.execute({ sql: "SELECT a.* FROM sessions s JOIN accounts a ON a.id=s.account_id WHERE s.token_hash=? AND s.expires_at>?", args: [tokenHash(token), Date.now()] });
  return result.rows[0] ? rowAccount(result.rows[0] as Record<string, unknown>) : null;
}
export async function deleteSession() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (token) await (await database()).execute({ sql: "DELETE FROM sessions WHERE token_hash=?", args: [tokenHash(token)] });
  (await cookies()).delete(COOKIE);
}
