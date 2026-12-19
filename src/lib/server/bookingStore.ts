import "server-only";
import { database, type Account } from "./store";
import { DEFAULT_DAYS, DEFAULT_RULES, DEFAULT_PRICING, DEMO_TIME_OFF, expireRequests, type BookingState } from "../bookingRules";
import { withSeedRequests } from "../bookingSeed";

export function normalizeState(account: Account, saved: Partial<BookingState> = {}): BookingState {
  const demo = account.username === "aanya" && account.email === "aanya@example.com";
  const requests = saved.requests ?? [];
  return { days: saved.days ?? DEFAULT_DAYS, rules: saved.rules ?? DEFAULT_RULES, timeOff: saved.timeOff ?? (demo ? DEMO_TIME_OFF : []), pricing: saved.pricing ?? DEFAULT_PRICING, requests: expireRequests(demo ? withSeedRequests(requests) : requests), setup: saved.setup ?? Boolean(account.bookingsStarted), demoUpcomingCancelled: saved.demoUpcomingCancelled ?? false };
}
export async function readBookingState(account: Account) {
  const db = await database();
  const result = await db.execute({ sql: "SELECT state_json FROM booking_state WHERE account_id=?", args: [account.id] });
  return normalizeState(account, result.rows[0] ? JSON.parse(String(result.rows[0].state_json)) : {});
}
// Compare-and-swap retries prevent parallel requests or decisions from overwriting each other.
export async function updateBookingState(account: Account, change: (state: BookingState) => BookingState) {
  const db = await database();
  for (let attempt = 0; attempt < 6; attempt++) {
    const current = await db.execute({ sql: "SELECT state_json FROM booking_state WHERE account_id=?", args: [account.id] });
    const previous = current.rows[0] ? String(current.rows[0].state_json) : null;
    const next = change(normalizeState(account, previous ? JSON.parse(previous) : {}));
    const json = JSON.stringify(next);
    const result = previous === null
      ? await db.execute({ sql: "INSERT OR IGNORE INTO booking_state (account_id, state_json) VALUES (?,?)", args: [account.id,json] })
      : await db.execute({ sql: "UPDATE booking_state SET state_json=? WHERE account_id=? AND state_json=?", args: [json,account.id,previous] });
    if (result.rowsAffected === 1) {
      if (next.setup && !account.bookingsStarted) await db.execute({ sql: "UPDATE accounts SET bookings_started=1 WHERE id=?", args: [account.id] });
      return next;
    }
  }
  throw new Error("Booking data changed. Please retry.");
}
