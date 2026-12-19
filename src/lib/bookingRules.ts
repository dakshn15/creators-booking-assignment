export type Day = { name: string; enabled: boolean; slots: { start: string; end: string }[] };
export type Rules = { break: string; notice: string; advance: string };
export type TimeOff = { start: string; end: string; note: string };
export type Pricing = { video: number; voice: number };
export type BookingRequest = {
  id: number; name: string; handle: string; kind: string; duration: string; price: string; when: string; urgency: string;
  history: string; avatar: string; message?: string; date?: string; start?: string; createdAt?: number;
  declineReason?: string; declineMessage?: string; includeBookingLink?: boolean;
  status: "pending" | "accepted" | "declined" | "cancelled" | "expired";
};
export type BookingState = {
  days: Day[]; rules: Rules; timeOff: TimeOff[]; pricing: Pricing; requests: BookingRequest[];
  setup: boolean; demoUpcomingCancelled: boolean;
};

export const DEFAULT_DAYS: Day[] = [
  { name: "Monday", enabled: true, slots: [{ start: "10:00", end: "13:00" }, { start: "15:00", end: "18:00" }] },
  { name: "Tuesday", enabled: true, slots: [{ start: "10:00", end: "13:00" }, { start: "14:00", end: "18:00" }] },
  { name: "Wednesday", enabled: true, slots: [{ start: "10:00", end: "18:00" }] },
  { name: "Thursday", enabled: true, slots: [{ start: "11:00", end: "13:00" }, { start: "14:00", end: "18:00" }] },
  { name: "Friday", enabled: true, slots: [{ start: "10:00", end: "16:00" }] },
  { name: "Saturday", enabled: true, slots: [{ start: "11:00", end: "14:00" }] },
  { name: "Sunday", enabled: false, slots: [] },
];
export const DEFAULT_RULES: Rules = { break: "15 min", notice: "24 hours", advance: "30 days ahead" };
export const DEFAULT_PRICING: Pricing = { video: 1500, voice: 800 };
export const DEMO_TIME_OFF: TimeOff[] = [{ start: "2026-10-15", end: "2026-10-18", note: "Travelling" }];

export function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export function validTime(value: unknown): value is string {
  return typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}
export function minutes(value: string) { const [h, m] = value.split(":").map(Number); return h * 60 + m; }
export function duration(kind: string) { return kind === "Voice" ? 15 : 30; }
export function callStart(date: string, start: string) { return new Date(date + "T" + start + ":00+05:30").getTime(); }
export function istDate(now: number) { return new Date(now + 330 * 60_000).toISOString().slice(0, 10); }
export function timeLabel(value: string) { const [h,m] = value.split(":").map(Number); return `${h%12||12}:${String(m).padStart(2,"0")} ${h>=12?"PM":"AM"}`; }
export function timeString(value: number) { return `${String(Math.floor(value / 60)).padStart(2,"0")}:${String(value % 60).padStart(2,"0")}`; }

export function validDays(value: unknown): value is Day[] {
  return Array.isArray(value) && value.length === 7 && value.every((day, i) => {
    if (!record(day) || day.name !== DEFAULT_DAYS[i].name || typeof day.enabled !== "boolean" || !Array.isArray(day.slots) || day.slots.length > 10 || (day.enabled && !day.slots.length)) return false;
    if (!day.slots.every(slot => record(slot) && validTime(slot.start) && validTime(slot.end) && slot.start < slot.end)) return false;
    const ordered = [...day.slots].sort((a,b) => a.start.localeCompare(b.start));
    return ordered.every((slot, j) => j === 0 || ordered[j-1].end <= slot.start);
  });
}
export function validRules(value: unknown): value is Rules {
  return record(value) && typeof value.break === "string" && typeof value.notice === "string" && typeof value.advance === "string" && ["0 min","15 min","30 min","60 min"].includes(String(value.break)) && ["2 hours","12 hours","24 hours","48 hours"].includes(String(value.notice)) && ["7 days ahead","14 days ahead","30 days ahead","60 days ahead"].includes(String(value.advance));
}
export function validTimeOff(value: unknown): value is TimeOff[] {
  return Array.isArray(value) && value.length <= 100 && value.every(off => record(off) && validDate(off.start) && validDate(off.end) && off.start <= off.end && typeof off.note === "string" && off.note.length <= 200);
}
export function validPricing(value: unknown): value is Pricing {
  return record(value) && [value.video, value.voice].every(p => typeof p === "number" && Number.isInteger(p) && p >= 1 && p <= 1_000_000);
}
// Compare absolute IST instants: calls can also conflict across midnight.
export function conflicts(a: Pick<BookingRequest,"date"|"start"|"kind">, b: Pick<BookingRequest,"date"|"start"|"kind">, breakMinutes: number) {
  if (!a.date || !a.start || !b.date || !b.start) return false;
  const startA = callStart(a.date,a.start), startB = callStart(b.date,b.start);
  return startA < startB + (duration(b.kind) + breakMinutes) * 60_000 && startB < startA + (duration(a.kind) + breakMinutes) * 60_000;
}
export function isUpcoming(item: BookingRequest, now = Date.now()) {
  return item.status === "accepted" && (!item.date || !item.start || callStart(item.date,item.start) + duration(item.kind) * 60_000 > now);
}
export function requestDeadline(item: BookingRequest) {
  if (!item.date || !item.start) return Infinity; // Static Figma seed requests are not live bookings.
  const createdAt = item.createdAt ?? (item.id > 1e14 ? Math.floor(item.id / 1000) : item.id > 1e12 ? item.id : 0);
  return Math.min(createdAt + 48 * 3_600_000, callStart(item.date,item.start) - 2 * 3_600_000);
}
export function expireRequests(items: BookingRequest[], now = Date.now()): BookingRequest[] {
  return items.map(item => {
    if (item.status !== "pending" || !item.date || !item.start) return item;
    const remaining = requestDeadline(item) - now;
    if (remaining <= 0) return { ...item, status: "expired", urgency: "Expired" };
    return { ...item, urgency: remaining >= 3_600_000 ? "Respond in " + Math.ceil(remaining / 3_600_000) + "h" : "Respond in " + Math.ceil(remaining / 60_000) + "m" };
  });
}
export function available(state: BookingState, date: string, start: string, kind: string, now = Date.now()) {
  if (!validDate(date) || !validTime(start) || !["Video","Voice"].includes(kind)) return false;
  const minute = minutes(start), length = duration(kind);
  if (minute % 30 !== 0) return false;
  const time = callStart(date,start);
  const cutoff = new Date(istDate(now) + "T00:00:00Z");
  cutoff.setUTCDate(cutoff.getUTCDate() + parseInt(state.rules.advance,10));
  const day = state.days[(new Date(date+"T00:00:00Z").getUTCDay()+6)%7];
  if (time < now + parseInt(state.rules.notice,10) * 3_600_000 || date > cutoff.toISOString().slice(0,10) || !day?.enabled || !day.slots.some(slot => minute >= minutes(slot.start) && minute + length <= minutes(slot.end)) || state.timeOff.some(off => date >= off.start && date <= off.end)) return false;
  return !state.requests.some(item => item.status === "accepted" && conflicts(item,{date,start,kind},parseInt(state.rules.break,10)));
}

export type Decision = { action: "accept" | "decline" | "undo" | "cancel"; id: number; reason?: string; message?: string; includeBookingLink?: boolean } | { action: "cancelAll" };
export function validDecision(value: unknown): value is Decision {
  if (!record(value)) return false;
  if (value.action === "cancelAll") return true;
  if (!["accept","decline","undo","cancel"].includes(String(value.action)) || typeof value.id !== "number" || !Number.isSafeInteger(value.id)) return false;
  if (value.action === "decline") return typeof value.reason === "string" && value.reason.length <= 100 && typeof value.message === "string" && value.message.length <= 300 && typeof value.includeBookingLink === "boolean";
  return true;
}
export function applyDecision(state: BookingState, decision: Decision, now = Date.now()): BookingState {
  const requests = expireRequests(state.requests,now);
  if (decision.action === "cancelAll") return { ...state, demoUpcomingCancelled: true, requests: requests.map(item => isUpcoming(item,now) ? {...item,status:"cancelled"} : item) };
  const target = requests.find(item => item.id === decision.id);
  if (!target) throw new Error("Request no longer exists.");
  const clash = (item: BookingRequest) => item.id !== target.id && conflicts(item,target,parseInt(state.rules.break,10));
  if (decision.action === "accept") {
    if (target.status !== "pending") throw new Error("This request is no longer pending.");
    if (requests.some(item => item.status === "accepted" && clash(item))) throw new Error("That time is already booked.");
    return { ...state, requests: requests.map(item => item.id === target.id ? {...item,status:"accepted"} : item.status === "pending" && clash(item) ? {...item,status:"declined",declineReason:"Time already booked"} : item) };
  }
  if (decision.action === "decline") {
    if (target.status !== "pending") throw new Error("This request is no longer pending.");
    return { ...state, requests: requests.map(item => item.id === target.id ? {...item,status:"declined",declineReason:decision.reason,declineMessage:decision.message,includeBookingLink:decision.includeBookingLink} : item) };
  }
  if (decision.action === "undo") {
    if (target.status !== "declined" || requestDeadline(target) <= now || requests.some(item => item.status === "accepted" && clash(item))) throw new Error("This request cannot be restored.");
    return { ...state, requests: requests.map(item => item.id === target.id ? {...item,status:"pending",declineMessage:undefined,declineReason:undefined,includeBookingLink:undefined} : item) };
  }
  if (!isUpcoming(target,now)) throw new Error("This call is no longer upcoming.");
  return { ...state, requests: requests.map(item => item.id === target.id ? {...item,status:"cancelled"} : item) };
}
