"use client";

import { useMemo, useState } from "react";
import type { DemoUser } from "./AuthFlow";
import FigmaIcon from "./FigmaIcon";

type Day = { name: string; enabled: boolean; slots: { start: string; end: string }[] };
type TimeOff = { start: string; end: string; note: string };
export type BookingDraft = { name: string; email: string; kind: "Video" | "Voice"; date: string; start: string; message: string };

function minutes(value: string) {
  const [hours, mins] = value.split(":").map(Number);
  return hours * 60 + mins;
}
function timeString(value: number) {
  return String(Math.floor(value / 60)).padStart(2, "0") + ":" + String(value % 60).padStart(2, "0");
}
function displayTime(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
}

export default function BookingPreview({ user, days, timeOff, pricing, notice, advance, breakTime, reserved, onClose, onRequest }: {
  user: DemoUser;
  days: Day[];
  timeOff: TimeOff[];
  pricing: { video: number; voice: number };
  notice: string;
  advance: string;
  breakTime: string;
  reserved: { date?: string; start?: string; status: string; kind?: string }[];
  onClose: () => void;
  onRequest: (draft: BookingDraft) => void | Promise<void>;
}) {
  const [kind, setKind] = useState<"Video" | "Voice">("Video");
  const [date, setDate] = useState("");
  const [start, setStart] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const noticeHours = Number.parseInt(notice, 10) || 24;
  const advanceDays = Math.min(Number.parseInt(advance, 10) || 30, 60);
  const breakMinutes = Number.parseInt(breakTime, 10) || 0;
  const duration = kind === "Video" ? 30 : 15;
  const dates = useMemo(() => {
    const today = new Date();
    const istToday = new Date(today.getTime() + 5.5 * 3_600_000);
    const options: { value: string; label: string; slots: string[] }[] = [];
    for (let offset = 0; offset <= advanceDays; offset++) {
      const candidate = new Date(Date.UTC(istToday.getUTCFullYear(), istToday.getUTCMonth(), istToday.getUTCDate() + offset));
      const value = `${candidate.getUTCFullYear()}-${String(candidate.getUTCMonth() + 1).padStart(2, "0")}-${String(candidate.getUTCDate()).padStart(2, "0")}`;
      const day = days[(candidate.getUTCDay() + 6) % 7];
      if (!day?.enabled || timeOff.some((item) => value >= item.start && value <= item.end)) continue;
      const slots: string[] = [];
      for (const window of day.slots) {
        for (let minute = Math.ceil(minutes(window.start) / 30) * 30; minute + duration <= minutes(window.end); minute += 30) {
          const startTime = new Date(value + "T" + timeString(minute) + ":00+05:30");
          if (startTime.getTime() >= today.getTime() + noticeHours * 3_600_000 && !reserved.some((item) => { if (item.status !== "accepted" || item.date !== value || !item.start) return false; const bookedStart = minutes(item.start); const bookedDuration = item.kind === "Video" ? 30 : 15; return minute < bookedStart + bookedDuration + breakMinutes && bookedStart < minute + duration + breakMinutes; })) slots.push(timeString(minute));
        }
      }
      if (slots.length) options.push({ value, label: candidate.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }), slots });
    }
    return options;
  }, [days, timeOff, advanceDays, duration, noticeHours, breakMinutes, reserved]);
  const selectedDate = dates.find((item) => item.value === date);
  const price = (kind === "Video" ? pricing.video : pricing.voice).toLocaleString("en-IN");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || name.trim().length > 80 || email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !date || !start || !selectedDate?.slots.includes(start)) {
      setError("Enter your name, a valid email, and an available date and time.");
      return;
    }
    if (submitting) return;
    setSubmitting(true); setError("");
    try { await onRequest({ name: name.trim(), email: email.trim().toLowerCase(), kind, date, start, message: message.trim() }); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not send request. Please retry."); }
    finally { setSubmitting(false); }
  }

  return <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Booking page preview"><div className="booking-preview-modal" style={{ "--booking-accent": user.theme || "#18171d", fontFamily: `var(--font-${(user.font || "Geist").toLowerCase().replaceAll(" ","-")}, var(--font-geist-sans)), sans-serif` } as React.CSSProperties}><header><div><small>BOOKING PAGE</small><h2>Book a call with {user.firstName}</h2><p>Choose a time in IST and send a request for approval.</p></div><button type="button" onClick={onClose} disabled={submitting} aria-label="Close"><FigmaIcon name="close" /></button></header><div className="booking-preview-note">Your request goes to the creator for approval. No payment is collected in this demo.</div><form onSubmit={submit} noValidate><div className="booking-type-row"><button type="button" className={kind === "Video" ? "selected" : ""} aria-pressed={kind === "Video"} onClick={() => { setKind("Video"); setDate(""); setStart(""); }}>Video · 30 min <strong>₹{pricing.video.toLocaleString("en-IN")}</strong></button><button type="button" className={kind === "Voice" ? "selected" : ""} aria-pressed={kind === "Voice"} onClick={() => { setKind("Voice"); setDate(""); setStart(""); }}>Voice · 15 min <strong>₹{pricing.voice.toLocaleString("en-IN")}</strong></button></div><div className="booking-form-grid"><label>Date<select aria-label="Date" value={date} onChange={(event) => { setDate(event.target.value); setStart(""); }}><option value="">Select a day</option>{dates.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><label>Time<select aria-label="Time" value={start} onChange={(event) => setStart(event.target.value)} disabled={!selectedDate}><option value="">Select a time</option>{selectedDate?.slots.map((slot) => <option key={slot} value={slot}>{displayTime(slot)}</option>)}</select></label><label>Your name<input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} autoComplete="name" placeholder="Your name" /></label><label>Email<input value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} autoComplete="email" inputMode="email" placeholder="you@example.com" /></label></div><label className="booking-message">Message (optional)<textarea value={message} maxLength={500} onChange={(event) => setMessage(event.target.value)} placeholder="What would you like to discuss?" /></label>{error && <p className="booking-form-error" role="alert">{error}</p>}<footer><span>Request amount: <strong>₹{price}</strong><small>No charge in this demo</small></span><button type="submit" disabled={!dates.length || submitting}>{submitting ? "Sending…" : "Send request"}</button></footer></form></div></div>;
}
