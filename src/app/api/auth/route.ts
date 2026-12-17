import { NextRequest, NextResponse } from "next/server";
import { createAccount, createSession, deleteSession, findAccount, getAccountWithPassword, sessionAccount, verifyPassword } from "@/lib/server/store";


function reply(data: unknown, status = 200) { return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } }); }
const validEmail = (value: unknown): value is string => typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const validPassword = (value: unknown): value is string => typeof value === "string" && value.length >= 8 && value.length <= 128 && /[A-Za-z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value);
export async function GET() { try { return reply({ user: await sessionAccount() }); } catch { return reply({ error: "Database unavailable" }, 503); } }
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return reply({ error: "Invalid request" }, 400); }
  try {
    if (body.action === "check") {
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      if (!validEmail(email)) return reply({ error: "Enter a valid email address" }, 400);
      return reply({ exists: Boolean(await findAccount("email", email)) });
    }
    if (body.action === "username") {
      const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
      return reply({ exists: Boolean(await findAccount("username", username)) });
    }
    if (body.action === "login") {
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const record = validEmail(email) ? await getAccountWithPassword(email) : null;
      if (!record || typeof body.password !== "string" || !verifyPassword(body.password, record.passwordHash)) return reply({ error: "Incorrect password. Please try again." }, 401);
      await createSession(record.account.id);
      return reply({ user: record.account });
    }
    if (body.action === "demo") {
      if (!["Google", "Apple", "phone"].includes(String(body.provider))) return reply({ error: "Unknown demo provider" }, 400);
      if (body.provider === "phone" && (body.code !== "123456" || body.phone !== "+919876543210")) return reply({ error: "That code didn't match. Try again." }, 401);
      const user = await findAccount("email", "aanya@example.com");
      if (!user) return reply({ error: "Demo account unavailable" }, 503);
      await createSession(user.id);
      return reply({ user });
    }
    if (body.action === "register") {
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : undefined;
      const phone = typeof body.phone === "string" ? body.phone.trim() : undefined;
      const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
      const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
      const lastName = typeof body.lastName === "string" ? body.lastName.trim() : "";
      const photo = typeof body.photo === "string" ? body.photo : "";
      if (!(email && validEmail(email) && validPassword(body.password)) && !(phone && /^\+\d{10,13}$/.test(phone) && body.code === "123456")) return reply({ error: "Invalid account credentials" }, 400);
      if (!firstName || firstName.length > 60 || !lastName || lastName.length > 60 || !/^[a-z0-9_]{3,20}$/.test(username)) return reply({ error: "Enter a valid name and username" }, 400);
      if (!/^data:image\/(jpeg|png|webp);base64,/.test(photo) || photo.length > 500_000) return reply({ error: "Upload a valid profile photo under 5 MB" }, 400);
      if (await findAccount("username", username)) return reply({ error: "That username is taken. Try another one." }, 409);
      if (email && await findAccount("email", email)) return reply({ error: "Email already registered" }, 409);
      const user = await createAccount({ email, phone, password: email ? String(body.password) : undefined, firstName, lastName, username, photo, theme: typeof body.theme === "string" ? body.theme : undefined, font: typeof body.font === "string" ? body.font : undefined });
      await createSession(user.id);
      return reply({ user }, 201);
    }
    if (body.action === "logout") { await deleteSession(); return reply({ ok: true }); }
    return reply({ error: "Unknown action" }, 400);
  } catch { return reply({ error: "Could not complete account request" }, 503); }
}
