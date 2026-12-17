import { NextRequest, NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { database, findAccount } from "@/lib/server/store";
import { withSeedRequests } from "@/lib/bookingSeed";
function reply(data: unknown, status = 200) { return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } }); }
const defaultDays = [
  { name: "Monday", enabled: true, slots: [{ start: "10:00", end: "13:00" }, { start: "15:00", end: "18:00" }] },
  { name: "Tuesday", enabled: true, slots: [{ start: "10:00", end: "13:00" }, { start: "14:00", end: "18:00" }] },
  { name: "Wednesday", enabled: true, slots: [{ start: "10:00", end: "18:00" }] },
  { name: "Thursday", enabled: true, slots: [{ start: "11:00", end: "13:00" }, { start: "14:00", end: "18:00" }] },
  { name: "Friday", enabled: true, slots: [{ start: "10:00", end: "16:00" }] },
  { name: "Saturday", enabled: true, slots: [{ start: "11:00", end: "14:00" }] },
  { name: "Sunday", enabled: false, slots: [] },
];
type Day = typeof defaultDays[number];
type Request = { id: number; name: string; handle: string; kind: "Video" | "Voice"; duration: string; price: string; when: string; urgency: string; history: string; avatar: string; message: string; date: string; start: string; status: "pending" | "accepted" | "declined" };
type State = { days?: Day[]; timeOff?: {start:string;end:string}[]; rules?: {notice:string;advance:string;break?:string}; pricing?: {video:number;voice:number}; requests?: Request[]; setup?: boolean };
async function getPublic(username: string) {
  const account = await findAccount("username", username);
  if (!account) return null;
  const result = await (await database()).execute({ sql: "SELECT state_json FROM booking_state WHERE account_id=?", args: [account.id] });
  const state = result.rows[0] ? JSON.parse(String(result.rows[0].state_json)) as State : {};
  return { account, state };
}
export async function GET(request: NextRequest) {
  try {
    const username = new URL(request.url).searchParams.get("username") || "";
    const record = await getPublic(username);
    if (!record || (!record.state.setup && !record.account.bookingsStarted)) return reply({ error: "Booking page unavailable" }, 404);
    const { account, state } = record;
    return reply({ creator: { firstName: account.firstName, lastName: account.lastName, username: account.username, photo: account.photo, theme: account.theme }, days: state.days || defaultDays, timeOff: state.timeOff || [], pricing: state.pricing || { video: 1500, voice: 800 }, notice: state.rules?.notice || "24 hours", breakTime: state.rules?.break || "15 min", advance: state.rules?.advance || "30 days ahead", reserved: (state.requests || []).filter(item => item.status === "accepted").map(item => ({ date: item.date, start: item.start, status: item.status, kind: item.kind })) });
  } catch { return reply({ error: "Could not load booking page" }, 503); }
}
export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as {username?:unknown;name?:unknown;email?:unknown;kind?:unknown;date?:unknown;start?:unknown;message?:unknown};
    const username = typeof body.username === "string" ? body.username : "";
    const record = await getPublic(username);
    if (!record || (!record.state.setup && !record.account.bookingsStarted)) return reply({ error: "Booking page unavailable" }, 404);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const kind = body.kind;
    const date = typeof body.date === "string" ? body.date : "";
    const start = typeof body.start === "string" ? body.start : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!name || name.length > 80 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !["Video","Voice"].includes(String(kind)) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(start) || message.length > 500) return reply({ error: "Enter valid booking details" }, 400);
    const state = record.state;
    const dayDate = new Date(date + "T00:00:00Z");
    if (Number.isNaN(dayDate.getTime()) || dayDate.toISOString().slice(0, 10) !== date) return reply({ error: "Enter a valid date" }, 400);
    const [hour, minute] = start.split(":").map(Number);
    const startMinutes = hour * 60 + minute;
    if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59 || startMinutes % 30 !== 0) return reply({ error: "Select an available start time" }, 400);
    const duration = kind === "Video" ? 30 : 15;
    const noticeHours = Number.parseInt(state.rules?.notice || "24", 10);
    const advanceDays = Number.parseInt(state.rules?.advance || "30", 10);
    const now = Date.now();
    const callTime = new Date(date + "T" + start + ":00+05:30").getTime();
    const day = (state.days || defaultDays)[(dayDate.getUTCDay() + 6) % 7];
    if (Number.isNaN(callTime) || callTime < now + noticeHours * 3600000 || callTime > now + (advanceDays + 1) * 86400000 || !day?.enabled || !day.slots.some(slot => startMinutes >= Number(slot.start.slice(0,2)) * 60 + Number(slot.start.slice(3)) && startMinutes + duration <= Number(slot.end.slice(0,2)) * 60 + Number(slot.end.slice(3))) || state.timeOff?.some(off => date >= off.start && date <= off.end)) return reply({ error: "That time is not available" }, 409);
    const breakMinutes = Number.parseInt(state.rules?.break || "15", 10) || 0;
    if ((state.requests || []).some(item => { if (item.status !== "accepted" || item.date !== date || !item.start) return false; const bookedStart = Number(item.start.slice(0, 2)) * 60 + Number(item.start.slice(3)); const bookedDuration = item.kind === "Video" ? 30 : 15; return startMinutes < bookedStart + bookedDuration + breakMinutes && bookedStart < startMinutes + duration + breakMinutes; })) return reply({ error: "That time is already booked" }, 409);
    const endMinutes = startMinutes + duration;
    const end = `${String(Math.floor(endMinutes / 60)).padStart(2,"0")}:${String(endMinutes % 60).padStart(2,"0")}`;
    const displayTime = (value:string) => { const [h,m] = value.split(":").map(Number); return `${h%12||12}:${String(m).padStart(2,"0")} ${h>=12?"PM":"AM"}`; };
    const label = dayDate.toLocaleDateString("en-US", {weekday:"short",month:"short",day:"numeric"});
    const price = kind === "Video" ? state.pricing?.video || 1500 : state.pricing?.voice || 800;
    const item: Request = { id: Date.now() * 1000 + randomInt(1000), name, handle: email, kind: kind as "Video" | "Voice", duration: duration + " min", price: "₹" + price.toLocaleString("en-IN"), when: `${label} · ${displayTime(start)} – ${displayTime(end)}`, urgency: "Awaiting response", history: "Booking page request", avatar: name[0].toUpperCase(), message, date, start, status: "pending" };
    const next = { ...state, requests: [item, ...withSeedRequests(state.requests || [])] };
    await (await database()).execute({ sql: "INSERT INTO booking_state (account_id,state_json) VALUES (?,?) ON CONFLICT(account_id) DO UPDATE SET state_json=excluded.state_json", args: [record.account.id, JSON.stringify(next)] });
    return reply({ request: item }, 201);
  } catch { return reply({ error: "Could not create booking request" }, 503); }
}
