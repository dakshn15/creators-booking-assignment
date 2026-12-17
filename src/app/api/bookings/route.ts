import { NextRequest, NextResponse } from "next/server";
import { database, sessionAccount } from "@/lib/server/store";
import { withSeedRequests } from "@/lib/bookingSeed";

function reply(data: unknown, status = 200) { return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } }); }
type State = { days?: unknown; rules?: unknown; timeOff?: unknown; requests?: unknown; pricing?: unknown; setup?: boolean; demoUpcomingCancelled?: boolean };
function validState(next: State) {
  if (next.days !== undefined && (!Array.isArray(next.days) || next.days.length !== 7 || next.days.some((day: unknown) => typeof day !== "object" || !day || !Array.isArray((day as {slots?: unknown}).slots) || (day as {slots: unknown[]}).slots.length > 10))) return false;
  if (next.timeOff !== undefined && (!Array.isArray(next.timeOff) || next.timeOff.length > 100)) return false;
  if (next.requests !== undefined && (!Array.isArray(next.requests) || next.requests.length > 100)) return false;
  if (next.pricing !== undefined) {
    const p = next.pricing as {video?: unknown; voice?: unknown};
    if (typeof p !== "object" || !p || !Number.isInteger(p.video) || !Number.isInteger(p.voice) || Number(p.video) < 1 || Number(p.voice) < 1 || Number(p.video) > 1000000 || Number(p.voice) > 1000000) return false;
  }
  if (next.setup !== undefined && typeof next.setup !== "boolean") return false;
  if (next.demoUpcomingCancelled !== undefined && typeof next.demoUpcomingCancelled !== "boolean") return false;
  return JSON.stringify(next).length <= 100000;
}
export async function GET() {
  try {
    const account = await sessionAccount(); if (!account) return reply({ error: "Unauthorized" }, 401);
    const result = await (await database()).execute({ sql: "SELECT state_json FROM booking_state WHERE account_id=?", args: [account.id] });
    const state = result.rows[0] ? JSON.parse(String(result.rows[0].state_json)) : null;
    return reply({ state: state ? { ...state, requests: withSeedRequests(state.requests || []) } : null });
  } catch { return reply({ error: "Could not load bookings" }, 503); }
}
export async function PUT(request: NextRequest) {
  try {
    const account = await sessionAccount(); if (!account) return reply({ error: "Unauthorized" }, 401);
    const next = await request.json() as State;
    if (!next || typeof next !== "object" || Array.isArray(next) || !validState(next)) return reply({ error: "Invalid booking data" }, 400);
    const client = await database();
    const previous = await client.execute({ sql: "SELECT state_json FROM booking_state WHERE account_id=?", args: [account.id] });
    const oldState = previous.rows[0] ? JSON.parse(String(previous.rows[0].state_json)) as State : {};
    const state = { ...oldState, ...next, requests: withSeedRequests((next.requests || oldState.requests || []) as {id:number}[]) };
    await client.execute({ sql: "INSERT INTO booking_state (account_id,state_json) VALUES (?,?) ON CONFLICT(account_id) DO UPDATE SET state_json=excluded.state_json", args: [account.id, JSON.stringify(state)] });
    if (next.setup) await client.execute({ sql: "UPDATE accounts SET bookings_started=1 WHERE id=?", args: [account.id] });
    return reply({ state });
  } catch { return reply({ error: "Could not save bookings" }, 503); }
}
