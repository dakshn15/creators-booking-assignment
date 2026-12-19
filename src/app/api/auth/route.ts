import { NextRequest, NextResponse } from "next/server";
import { createAccount, createSession, deleteSession, findAccount, getAccountWithPassword, sessionAccount, verifyPassword } from "@/lib/server/store";


function validPhoto(value: string) {
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || value.length > 500_000) return false;
  const bytes = Buffer.from(match[2], "base64");
  if (match[1] === "jpeg") return bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (match[1] === "png") return bytes.length > 8 && bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  return bytes.length > 12 && bytes.toString("ascii",0,4) === "RIFF" && bytes.toString("ascii",8,12) === "WEBP";
}
function reply(data: unknown, status = 200) { return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } }); }
const validEmail = (value: unknown): value is string => typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const validPassword = (value: unknown): value is string => typeof value === "string" && value.length >= 8 && value.length <= 128 && /[A-Za-z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value);
export async function GET() { try { return reply({ user: await sessionAccount() }); } catch { return reply({ error: "Database unavailable" }, 503); } }
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try { body = await request.json(); if (!body || typeof body !== "object" || Array.isArray(body)) return reply({error:"Invalid request"},400); } catch { return reply({ error: "Invalid request" }, 400); }
  try {
    if (body.action === "check") {
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      if (!validEmail(email)) return reply({ error: "Enter a valid email address" }, 400);
      return reply({ exists: Boolean(await findAccount("email", email)) });
    }
    if (body.action === "username") {
      const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
      if (!/^[a-z0-9_]{3,20}$/.test(username)) return reply({error:"Invalid username"},400);
      const exists = Boolean(await findAccount("username", username));
      const suggestions: string[] = [];
      if (exists) {
        const base = username.slice(0,15);
        for (const candidate of [base+"_k",base+"_01",base+"_creator",base+"2026",base+"24",base+"_live"]) {
          if (candidate.length <= 20 && !await findAccount("username",candidate)) suggestions.push(candidate);
          if (suggestions.length === 3) break;
        }
      }
      return reply({exists,suggestions});
    }
    if (body.action === "login") {
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const record = validEmail(email) ? await getAccountWithPassword(email) : null;
      if (!record || typeof body.password !== "string" || body.password.length > 128 || !verifyPassword(body.password, record.passwordHash)) return reply({ error: "Incorrect password. Please try again." }, 401);
      await createSession(record.account.id);
      return reply({ user: record.account });
    }
    if (body.action === "demo") {
      if (!["Google", "Apple", "phone"].includes(String(body.provider))) return reply({ error: "Unknown demo provider" }, 400);
      if (body.provider === "phone") {
        if (body.code !== "123456" || typeof body.phone !== "string" || !/^\+\d{10,13}$/.test(body.phone)) return reply({error:"That code didn't match. Try again."},401);
        const user = await findAccount("phone",body.phone);
        if (!user) return reply({user:null});
        // Fixed-code demo login never authenticates a non-demo email/password account.
        if (user.email && user.email !== "aanya@example.com") return reply({error:"Use your email and password to sign in."},401);
        await createSession(user.id);
        return reply({user});
      }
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
      if ((email && phone) || (!(email && validEmail(email) && validPassword(body.password)) && !(phone && /^\+\d{10,13}$/.test(phone) && body.code === "123456"))) return reply({ error: "Invalid account credentials" }, 400);
      if (!firstName || firstName.length > 60 || !lastName || lastName.length > 60 || !/^[a-z0-9_]{3,20}$/.test(username)) return reply({ error: "Enter a valid name and username" }, 400);
      if (!validPhoto(photo)) return reply({ error: "Upload a valid profile photo under 5 MB" }, 400);
      if (await findAccount("username", username)) return reply({ error: "That username is taken. Try another one." }, 409);
      if (email && await findAccount("email", email)) return reply({ error: "Email already registered" }, 409);
      if (phone && await findAccount("phone",phone)) return reply({error:"Mobile number already registered"},409);
      const user = await createAccount({ email, phone, password: email ? String(body.password) : undefined, firstName, lastName, username, photo, theme: ["#5932ff","#090909","#ff4d00","#ef2028"].includes(String(body.theme)) ? String(body.theme) : "#5932ff", font: ["Geist","Figtree","DM Sans","Urbanist"].includes(String(body.font)) ? String(body.font) : "Geist" });
      await createSession(user.id);
      return reply({ user }, 201);
    }
    if (body.action === "logout") { await deleteSession(); return reply({ ok: true }); }
    return reply({ error: "Unknown action" }, 400);
  } catch { return reply({ error: "Could not complete account request" }, 503); }
}
