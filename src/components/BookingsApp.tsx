"use client";

import { useEffect, useMemo, useState } from "react";
import type { DemoUser } from "./AuthFlow";

type Day = { name: string; enabled: boolean; slots: { start: string; end: string }[] };
type Request = { id: number; name: string; handle: string; kind: string; duration: string; price: string; when: string; urgency: string; history: string; avatar: string; status: "pending" | "accepted" | "declined" };
const INITIAL_DAYS: Day[] = [
  { name: "Monday", enabled: true, slots: [{ start: "10:00", end: "13:00" }, { start: "15:00", end: "18:00" }] },
  { name: "Tuesday", enabled: true, slots: [{ start: "10:00", end: "13:00" }, { start: "14:00", end: "18:00" }] },
  { name: "Wednesday", enabled: true, slots: [{ start: "10:00", end: "18:00" }] },
  { name: "Thursday", enabled: true, slots: [{ start: "11:00", end: "13:00" }, { start: "14:00", end: "18:00" }] },
  { name: "Friday", enabled: true, slots: [{ start: "10:00", end: "16:00" }] },
  { name: "Saturday", enabled: true, slots: [{ start: "11:00", end: "14:00" }] },
  { name: "Sunday", enabled: false, slots: [] },
];
const INITIAL_REQUESTS: Request[] = [
  { id: 1, name: "Priya Sharma", handle: "@priya.wellness", kind: "Video", duration: "30 min", price: "₹1,500", when: "Thu, Oct 8 · 4:00 – 4:30 PM", urgency: "Respond in 22h", history: "First-time booking", avatar: "P", status: "pending" },
  { id: 2, name: "Rohan Mehta", handle: "@rohan.lifts", kind: "Voice", duration: "15 min", price: "₹800", when: "Fri, Oct 9 · 11:00 – 11:15 AM", urgency: "Respond in 40h", history: "Booked 2 calls before", avatar: "R", status: "pending" },
];
const STORAGE = "creators-assignment-bookings-v1";
const navGroups = [
  { label: "OVERVIEW", items: [["⌂", "Home"], ["▣", "Bookings"], ["☏", "Messages"], ["▥", "Analytics"]] },
  { label: "MAIN", items: [["◇", "Brands & Work"], ["ϟ", "DM Automation"], ["▧", "Scheduling Posts"]] },
  { label: "MORE", items: [["▤", "Wallet & Earnings"], ["▯", "Learn & Earn"]] },
];
const navPages = ["Home", "Messages", "Analytics", "Brands & Work", "DM Automation", "Scheduling Posts", "Wallet & Earnings", "Learn & Earn"];
function formatTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return String(hours % 12 || 12) + ":" + String(minutes).padStart(2, "0") + " " + (hours >= 12 ? "PM" : "AM");
}
function currentMonth(offset: number) {
  return new Date(2026, 9 + offset, 1);
}

export default function BookingsApp({ user, onLogout }: { user: DemoUser; onLogout: () => void }) {
  const [page, setPage] = useState("Bookings");
  const [screen, setScreen] = useState<"intro" | "availability" | "pricing" | "calls">(user.bookingsStarted ? "calls" : "intro");
  const [days, setDays] = useState<Day[]>(INITIAL_DAYS);
  const [rules, setRules] = useState({ break: "15 min", notice: "24 hours", advance: "30 days ahead" });
  const [timeOff, setTimeOff] = useState<{ start: string; end: string; note: string }[]>([{ start: "2026-10-15", end: "2026-10-18", note: "Travelling" }]);
  const [requests, setRequests] = useState<Request[]>(INITIAL_REQUESTS);
  const [selected, setSelected] = useState<Request | null>(null);
  const [panel, setPanel] = useState<"details" | "decline" | null>(null);
  const [copyDay, setCopyDay] = useState<number | null>(null);
  const [copyTargets, setCopyTargets] = useState<number[]>([]);
  const [calendar, setCalendar] = useState(false);
  const [monthOffset, setMonthOffset] = useState(0);
  const [range, setRange] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [dirty, setDirty] = useState(false);
  const [pricing, setPricing] = useState({ video: 1500, voice: 800 });
  const [pricingDirty, setPricingDirty] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState<null | (() => void)>(null);
  const [more, setMore] = useState(false);
  const [editingSlot, setEditingSlot] = useState<string | null>(null);
  const [declineReason, setDeclineReason] = useState("I’m not available then");
  const [declineMessage, setDeclineMessage] = useState("");
  const [sendLink, setSendLink] = useState(true);
  const [lastDeclined, setLastDeclined] = useState<Request | null>(null);
  const [callReady, setCallReady] = useState(false);
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const storageKey = STORAGE + ":" + (user.email || user.phone);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(storageKey);
        if (!saved) return;
        const data = JSON.parse(saved);
        setDays(data.days || INITIAL_DAYS);
        setRules(data.rules || { break: "15 min", notice: "24 hours", advance: "30 days ahead" });
        setTimeOff(data.timeOff || []);
        setRequests(data.requests || INITIAL_REQUESTS);
        setPricing(data.pricing || { video: 1500, voice: 800 });
        if (data.setup) setScreen("calls");
      } catch { /* use demo defaults */ }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [storageKey]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function persist(next: Partial<{ days: Day[]; rules: typeof rules; timeOff: typeof timeOff; requests: Request[]; setup: boolean; pricing: typeof pricing }>) {
    const old = (() => { try { return JSON.parse(localStorage.getItem(storageKey) || "{}"); } catch { return {}; } })();
    localStorage.setItem(storageKey, JSON.stringify({ ...old, ...next }));
  }
  function discardChanges() {
    let saved: Partial<{ days: Day[]; rules: typeof rules; timeOff: typeof timeOff; pricing: typeof pricing }> = {};
    try { saved = JSON.parse(localStorage.getItem(storageKey) || "{}"); } catch { /* restore defaults */ }
    setDays(saved.days || INITIAL_DAYS);
    setRules(saved.rules || { break: "15 min", notice: "24 hours", advance: "30 days ahead" });
    setTimeOff(saved.timeOff || [{ start: "2026-10-15", end: "2026-10-18", note: "Travelling" }]);
    setPricing(saved.pricing || { video: 1500, voice: 800 });
    setDirty(false);
    setPricingDirty(false);
  }

  function changeDay(index: number, transform: (day: Day) => Day) {
    setDays((old) => old.map((day, i) => i === index ? transform(day) : day));
    setDirty(true);
  }

  function goTo(next: string) {
    if (dirty && screen === "availability") {
      setConfirmLeave(() => () => { setDirty(false); setPage(next); if (next === "Bookings") setScreen("calls"); });
      return;
    }
    if (pricingDirty && screen === "pricing") {
      setConfirmLeave(() => () => { setPricingDirty(false); setPage(next); if (next === "Bookings") setScreen("calls"); });
      return;
    }
    setPage(next);
    if (next === "Bookings") setScreen("calls");
    setMobileNav(false);
  }

  function saveAvailability() {
    setSaving(true);
    window.setTimeout(() => {
      persist({ days, rules, timeOff, setup: true });
      setSaving(false);
      setDirty(false);
      setToast("Availability saved · Your booked calls stay as they are");
    }, 450);
  }
  function savePricing() {
    if (!Number.isInteger(pricing.video) || !Number.isInteger(pricing.voice) || pricing.video < 1 || pricing.voice < 1) {
      setToast("Enter a price above zero for each call");
      return;
    }
    persist({ pricing, setup: true });
    setPricingDirty(false);
    setToast("Pricing saved");
  }
  function switchSetupTab(next: "availability" | "pricing") {
    if (next === screen) return;
    if ((screen === "availability" && dirty) || (screen === "pricing" && pricingDirty)) {
      setConfirmLeave(() => () => { setDirty(false); setPricingDirty(false); setScreen(next); });
      return;
    }
    setScreen(next);
  }

  function accept(request: Request) {
    const updated = requests.map((item) => item.id === request.id ? { ...item, status: "accepted" as const } : item);
    setRequests(updated);
    persist({ requests: updated });
    setPanel(null);
    setToast(request.name + "'s call request accepted");
  }

  function decline() {
    if (!selected) return;
    const updated = requests.map((item) => item.id === selected.id ? { ...item, status: "declined" as const } : item);
    setRequests(updated);
    persist({ requests: updated });
    setPanel(null);
    setLastDeclined(selected);
    setToast("Request declined · " + selected.name + " is refunded " + selected.price);
  }

  function showDetails(request: Request) { setSelected(request); setPanel("details"); }
  function showDecline(request: Request) { setSelected(request); setPanel("decline"); }

  const month = useMemo(() => currentMonth(monthOffset), [monthOffset]);
  const calendarCells = useMemo(() => {
    const start = (month.getDay() + 6) % 7;
    const total = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(start).fill(0), ...Array.from({ length: total }, (_, i) => i + 1)];
  }, [month]);
  function dateKey(day: number) { return month.getFullYear() + "-" + String(month.getMonth() + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0"); }
  function chooseDay(day: number) {
    const key = dateKey(day);
    if (range.length === 0 || range.length === 2) setRange([key]);
    else setRange(key < range[0] ? [key, range[0]] : [range[0], key]);
  }
  function addTimeOff() {
    if (!range.length) return;
    setTimeOff([...timeOff, { start: range[0], end: range[1] || range[0], note }]);
    setDirty(true);
    setCalendar(false);
    setRange([]);
    setNote("");
  }

  return (
    <div className="app-shell">
      <button className="mobile-nav-toggle" onClick={() => setMobileNav(!mobileNav)} aria-label="Toggle navigation">☰</button>
      <aside className={"sidebar " + (mobileNav ? "open" : "")}>
        <div className="app-logo"><span />Creators.app</div>
        <div className="side-website"><small>YOUR WEBSITE</small><button type="button" onClick={() => setToast("Demo website: creators.app/" + user.username)}><b>{user.firstName[0]}{user.lastName[0]}</b><span>creators.app/{user.username}</span><i>›</i></button></div>
        {navGroups.map((group) => <nav key={group.label} aria-label={group.label}><small>{group.label}</small>{group.items.map(([icon, name]) => <button key={name} className={page === name ? "active" : ""} type="button" onClick={() => goTo(name)}><span aria-hidden="true">{icon}</span>{name}{name === "Brands & Work" && <b className="nav-badge">3</b>}</button>)}</nav>)}
        <button className="account-menu" type="button" onClick={onLogout}><b>{user.firstName[0]}{user.lastName[0]}</b><span>{user.firstName} {user.lastName}<small>{user.email || user.phone}<br />Click to log out</small></span><i>⌄</i></button>
      </aside>
      <main className="app-main">
        {navPages.includes(page) ? <div className="placeholder-page"><h1>{page}</h1><p>This page is outside the login and booking assignment.</p><button type="button" onClick={() => { setPage("Bookings"); setScreen("calls"); }}>Go to Bookings</button></div> : null}
        {page === "Bookings" && screen === "intro" && <div className="intro-page">
          <header><h1>Bookings</h1><p>Get booked for 1:1 calls by fans and brands.</p></header>
          <section className="booking-hero"><div><small>BOOKINGS · 1:1 CALLS</small><h2>Get paid for your time,<br />and let brands come to you</h2><p>Fans book paid video or voice calls with you. Brands book calls to talk<br className="wide-only" /> collabs. You set the hours and prices — and approve every request.</p><button type="button" onClick={() => setScreen("availability")}>Set up bookings　↗</button><span>Takes about 3 minutes. Nothing goes live until you share your link.</span></div><div className="hero-art" aria-hidden="true"><div className="hero-ring ring1" /><div className="hero-ring ring2" /><div className="hero-ring ring3" /><div className="hero-request"><b>Priya Sharma</b><small>Video · 30 min · Thu 4:00 PM　 ₹1,500</small><div><span>Decline</span><strong>Accept</strong></div></div><div className="hero-bubble">◇ Nike wants a collab call</div></div></section>
          <section className="setup-steps"><header><small>GET STARTED · 2 STEPS + 2 OPTIONAL</small><span>━━ ━━　0 of 2 done</span></header><div><article><b>1</b><h3>Set your hours &amp; prices</h3><p>Pick when people can book you and what each call costs — all on one page.</p><button type="button" onClick={() => setScreen("availability")}>▣　Set hours &amp; prices</button></article><article><b>2</b><h3>Let AI take brand calls <small>Optional</small></h3><p>Your AI agent talks in your voice, finds out budget and timeline, and sends you a summary.</p></article></div></section>
        </div>}
        {page === "Bookings" && (screen === "availability" || screen === "pricing") && <div className="availability-page">
          <button className="back-link" type="button" onClick={() => goTo("Bookings")}>←　Bookings</button>
          <div className="availability-heading"><div><h1>{screen === "pricing" ? "Pricing" : "Availability"}</h1><p>Set when people can book you, and what your calls cost.</p></div><div><select aria-label="Time zone" defaultValue="Asia/Kolkata (IST)"><option>Asia/Kolkata (IST)</option><option>UTC</option><option>America/New_York (EST)</option></select><button className="save-button" type="button" disabled={screen === "availability" ? !dirty || saving : !pricingDirty} onClick={screen === "availability" ? saveAvailability : savePricing}>{screen === "availability" ? (saving ? "Saving…" : "Save availability") : "Save pricing"}</button></div></div>
          <div className="setup-tabs" role="tablist" aria-label="Booking setup"><button role="tab" aria-selected={screen === "availability"} className={screen === "availability" ? "active" : ""} type="button" onClick={() => switchSetupTab("availability")}>Availability</button><button role="tab" aria-selected={screen === "pricing"} className={screen === "pricing" ? "active" : ""} type="button" onClick={() => switchSetupTab("pricing")}>Pricing</button></div>
          {screen === "pricing" && <section className="pricing-card"><div className="pricing-intro"><h2>Call pricing</h2><p>Choose what fans and brands pay to book a call. These demo prices start with the amounts shown in the booking designs.</p></div><div className="pricing-row"><div><span className="pricing-icon">▣</span><div><h3>Video call</h3><p>30 minutes · Live video with you</p></div></div><label>Price per call<span>₹ <input type="number" min="1" step="1" value={pricing.video} onChange={(event) => { setPricing({ ...pricing, video: Number(event.target.value) }); setPricingDirty(true); }} /></span></label></div><div className="pricing-row"><div><span className="pricing-icon">☏</span><div><h3>Voice call</h3><p>15 minutes · Audio call with you</p></div></div><label>Price per call<span>₹ <input type="number" min="1" step="1" value={pricing.voice} onChange={(event) => { setPricing({ ...pricing, voice: Number(event.target.value) }); setPricingDirty(true); }} /></span></label></div><div className="hours-note">♧　Changing a price applies to new requests only. Existing bookings keep their original price.</div></section>}
          {screen === "availability" && <>
          <div className="availability-grid">
            <section className="hours-card"><h2>Weekly hours</h2><p>Set when you&apos;re free. Fans and brands book from these hours — you approve every request. Brand calls follow your AI agent&apos;s hours while it&apos;s on.</p><div className="day-list">{days.map((day, index) => <div className={"day-row " + (!day.enabled ? "disabled" : "")} key={day.name}><label><input type="checkbox" checked={day.enabled} onChange={() => changeDay(index, (old) => ({ ...old, enabled: !old.enabled, slots: !old.enabled && old.slots.length === 0 ? [{ start: "10:00", end: "17:00" }] : old.slots }))} /><strong>{day.name}</strong></label><div className="day-slots">{day.enabled ? <>{day.slots.map((slot, slotIndex) => <div className="slot" key={slotIndex}><button className="slot-summary" type="button" onClick={() => setEditingSlot(editingSlot === index + ":" + slotIndex ? null : index + ":" + slotIndex)}>{formatTime(slot.start)} – {formatTime(slot.end)}</button>{editingSlot === index + ":" + slotIndex && <div className="slot-editor"><label>Start<input aria-label={day.name + " start time " + (slotIndex + 1)} type="time" value={slot.start} onChange={(event) => changeDay(index, (old) => ({ ...old, slots: old.slots.map((s, i) => i === slotIndex ? { ...s, start: event.target.value } : s) }))} /></label><label>End<input aria-label={day.name + " end time " + (slotIndex + 1)} type="time" value={slot.end} onChange={(event) => changeDay(index, (old) => ({ ...old, slots: old.slots.map((s, i) => i === slotIndex ? { ...s, end: event.target.value } : s) }))} /></label><button type="button" onClick={() => setEditingSlot(null)}>Done</button><button type="button" onClick={() => { changeDay(index, (old) => ({ ...old, slots: old.slots.filter((_, i) => i !== slotIndex) })); setEditingSlot(null); }}>Remove</button></div>}</div>)}<button className="add-hours" type="button" onClick={() => changeDay(index, (old) => ({ ...old, slots: [...old.slots, { start: "09:00", end: "10:00" }] }))} aria-label={"Add " + day.name + " hours"}>+</button></> : <span>Unavailable</span>}</div><button className="copy-hours" type="button" onClick={() => { setCopyDay(index); setCopyTargets(days.map((item, target) => target !== index && target < 5 && item.enabled ? target : -1).filter((target) => target >= 0)); }}>Copy</button></div>)}</div><div className="hours-note">♧　Changes to your hours only apply to new bookings — calls already booked won&apos;t change. Every request needs your approval, and unanswered requests expire after 48h or 2h before the call.</div></section>
            <aside className="availability-side"><section><h2>Unavailable days</h2><p>No one can book you on these days. If your AI agent is on, it still takes brand calls.</p>{timeOff.map((off, index) => <div className="timeoff-item" key={index}><b>{off.note || "Time off"}</b><small>{off.start} – {off.end}</small><button type="button" aria-label="Remove unavailable days" onClick={() => { setTimeOff(timeOff.filter((_, i) => i !== index)); setDirty(true); }}>×</button></div>)}<button className="outline-button" type="button" onClick={() => { setCalendar(true); setMonthOffset(0); }}>Add unavailable days</button></section><section><h2>Booking rules</h2><p>Recommended settings — most creators keep these.</p><div className="rule"><span>Break between calls</span><select value={rules.break} onChange={(event) => { setRules({ ...rules, break: event.target.value }); setDirty(true); }}><option>0 min</option><option>15 min</option><option>30 min</option><option>60 min</option></select></div><div className="rule"><span>Notice before a booking</span><select value={rules.notice} onChange={(event) => { setRules({ ...rules, notice: event.target.value }); setDirty(true); }}><option>2 hours</option><option>12 hours</option><option>24 hours</option><option>48 hours</option></select></div><div className="rule"><span>Book up to</span><select value={rules.advance} onChange={(event) => { setRules({ ...rules, advance: event.target.value }); setDirty(true); }}><option>7 days ahead</option><option>14 days ahead</option><option>30 days ahead</option><option>60 days ahead</option></select></div><button className="reset-link" type="button" onClick={() => { setRules({ break: "15 min", notice: "24 hours", advance: "30 days ahead" }); setDirty(true); }}>Reset to recommended</button></section><section><h2>Barter collaborations</h2><p>Whether brands can offer you a product-exchange deal instead of a paid one — based on your Instagram follower count.</p><strong>●　Available to you — under 10,000 Instagram followers</strong><p>AI never takes a barter call, even if your AI agent is on. You&apos;ll handle those yourself.</p></section></aside>
          </div>
          <div className="booking-link"><span>◎　<small>Your booking page<br /><b>creator.link/{user.username}</b></small></span><button type="button" onClick={() => { navigator.clipboard?.writeText("https://creator.link/" + user.username); setToast("Booking link copied"); }}>Copy</button><button type="button" onClick={() => setToast("Demo booking page: creator.link/" + user.username)}>↗　Open</button></div>
          </>}
        </div>}
        {page === "Bookings" && screen === "calls" && <div className="calls-page">
          <header className="calls-heading"><div><h1>Bookings</h1><p>Manage 1:1 call requests from fans and brands, and your upcoming calls.</p></div><button type="button" onClick={() => setScreen("availability")}>▣　Manage availability &amp; Pricing</button></header>
          <div className="metric-row">{["Total live streams","Total video calls","Total audio calls","Total bookings"].map((label) => <div className="metric" key={label}><div><span>◉　{label}</span><strong>1,000</strong></div><p><b>↗　+12</b> from last week</p></div>)}</div>
          <div className="calls-content"><div className="calls-list"><div className="list-heading"><b>NEEDS YOUR RESPONSE　<span>{requests.filter((r) => r.status === "pending").length}</span></b><small>Unanswered requests expire after 48h, or 2h before the call</small></div>{requests.filter((r) => r.status === "pending").map((request) => <article className="request-card" key={request.id}><div className="request-top"><span className="request-avatar"><img src={request.id === 1 ? "/figma/avatar-priya.jpeg" : "/figma/avatar-rohan.jpeg"} alt="" /></span><div><h3>{request.name} <small>▣　{request.kind} · {request.duration}</small></h3><p>{request.handle} · {request.history}</p></div><div className="request-price"><strong>{request.price}</strong><small>◷　{request.urgency}</small></div></div><p className="request-when">▣　{request.when}</p>{request.id === 1 && <p className="request-clash">◷　1 other request for this time · the first one you accept gets the slot</p>}<div className="request-actions"><button className="details-button" type="button" onClick={() => showDetails(request)}>View details　›</button><button type="button" onClick={() => showDecline(request)}>Decline</button><button type="button" onClick={() => accept(request)}>Accept</button></div></article>)}{requests.every((r) => r.status !== "pending") && <div className="empty-requests">You&apos;re all caught up. New requests will appear here.</div>}
          <div className="list-heading upcoming-heading"><b>UPCOMING　<span>3</span></b></div><div className="upcoming-card"><b>TODAY<br />5</b><span><img className="upcoming-avatar" src="/figma/avatar-kabir.jpeg" alt="" />　<strong>Kabir Singh</strong><small>　▣　4:00 – 4:30 PM · Video · 30 min · ₹1,500</small></span><span>◷　Starts in 2h 15m</span><button type="button" onClick={() => setMore(!more)}>⋯</button></div>{more && <div className="more-menu"><button type="button" onClick={() => { setCallReady(true); setMore(false); setToast("Join window preview enabled"); }}>Preview join window</button><button type="button" onClick={() => { setMore(false); setToast("Booking link copied"); }}>Copy details</button></div>}<div className="upcoming-card"><b>WED<br />7</b><span><img className="upcoming-avatar" src="/figma/avatar-ananya.jpeg" alt="" />　<strong>Ananya Rao</strong><small>　☏　6:00 – 6:15 PM · Voice · 15 min · ₹800</small></span><button type="button" onClick={() => setToast("Ananya's call details")}>Details</button></div></div>
          <aside className="calls-aside"><div className="next-call"><div><span>Next call</span><small>in 2h 15m</small></div><h3>Kabir Singh</h3><p>Today · 4:00 PM · Video · 30 min</p><button type="button" onClick={() => setCallReady(true)}>{callReady ? "Join now" : "Opens at 3:50 PM"}</button><small>{callReady ? "Demo call room is ready." : "You can join 10 minutes before the call."}</small></div><button type="button" onClick={() => setToast("Brand call summaries are demo content.")}>✧　Your AI agent spoke with 2 brands — Zomato and Lenskart　 View all　›</button></aside></div>
        </div>}
      </main>
      {copyDay !== null && <div className="copy-popover" role="dialog" aria-label="Copy hours"><h3>Copy {days[copyDay].name}’s hours to</h3><p>{days[copyDay].slots.map((slot) => formatTime(slot.start) + " – " + formatTime(slot.end)).join(", ")}</p><div className="copy-day-list">{days.map((day, index) => index !== copyDay && <label key={day.name}><input type="checkbox" checked={copyTargets.includes(index)} onChange={() => setCopyTargets(copyTargets.includes(index) ? copyTargets.filter((i) => i !== index) : [...copyTargets, index])} />{day.name}{!day.enabled && <small>Turns it on</small>}</label>)}</div><small>Replaces the hours on the days you pick.</small><div className="modal-actions"><button type="button" onClick={() => setCopyDay(null)}>Cancel</button><button type="button" disabled={!copyTargets.length} onClick={() => { const source = days[copyDay]; setDays(days.map((day, index) => copyTargets.includes(index) ? { ...day, enabled: true, slots: source.slots.map((slot) => ({ ...slot })) } : day)); setDirty(true); setCopyDay(null); setToast("Hours copied"); }}>Copy to {copyTargets.length} {copyTargets.length === 1 ? "day" : "days"}</button></div></div>}
      {calendar && <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Add time off"><div className="timeoff-modal"><div className="modal-title"><div><h2>Add unavailable days</h2><p>Pick the days you’re not available. No one can book you on these days.</p></div><button type="button" onClick={() => setCalendar(false)} aria-label="Close">×</button></div><div className="calendar"><header><button type="button" onClick={() => setMonthOffset(monthOffset - 1)}>‹</button><strong>{month.toLocaleString("en-US", { month: "long", year: "numeric" })}</strong><button type="button" onClick={() => setMonthOffset(monthOffset + 1)}>›</button></header><div className="calendar-grid">{["Mo","Tu","We","Th","Fr","Sa","Su"].map((day) => <b key={day}>{day}</b>)}{calendarCells.map((day, index) => day ? <button className={range.includes(dateKey(day)) || (range.length === 2 && dateKey(day) > range[0] && dateKey(day) < range[1]) ? "chosen" : ""} key={index} type="button" onClick={() => chooseDay(day)}>{day}</button> : <span key={index} />)}</div></div>{range.length > 0 && <div className="range-summary">▣　{range[0]}{range[1] ? " – " + range[1] : ""}</div>}<label className="note-field">Note for yourself (optional)<input value={note} onChange={(event) => setNote(event.target.value)} placeholder="e.g. Travelling" /></label>{range.length === 2 && range[0] <= "2026-10-22" && range[1] >= "2026-10-21" && <div className="affected-calls"><strong>⚠　2 booked calls fall on these days</strong><p>Ananya Rao　Wed, Oct 21 · 6:00 PM · Voice</p><p>Mamaearth　Thu, Oct 22 · 2:00 PM · Video</p><small>These calls stay booked. If you can’t make one, cancel it from Upcoming — they’ll get your booking link to pick another time.</small></div>}<div className="modal-actions"><button type="button" onClick={() => setCalendar(false)}>Cancel</button><button type="button" disabled={!range.length} onClick={addTimeOff}>Add unavailable days</button></div></div></div>}
      {panel === "details" && selected && <div className="drawer-overlay" onClick={() => setPanel(null)}><section className="drawer request-drawer" role="dialog" aria-modal="true" aria-label="Request details" onClick={(event) => event.stopPropagation()}>
        <header className="drawer-person"><span>{selected.avatar}</span><div><h2>{selected.name}</h2><p>{selected.handle} · Fan since Aug 2026</p><small>{selected.history}　　◷ {selected.urgency}</small></div><button type="button" onClick={() => setPanel(null)} aria-label="Close">×</button></header>
        <div className="detail-items"><div><span>▣</span><div><small>Call</small><strong>{selected.kind} call · {selected.duration}</strong></div></div><div><span>▣</span><div><small>When</small><strong>{selected.when} IST</strong><p>1 other request for this time — the first one you accept gets the slot</p></div></div><div><span>▤</span><div><small>Payment</small><strong>{selected.price} paid</strong><p>Held safely until you accept. Refunded automatically if you decline.</p></div></div></div>
        <div className="request-message"><small>Message from {selected.name.split(" ")[0]}</small><p>{selected.id === 1 ? "“Excited to chat about my wellness routine — first time booking! I’d love tips on building a morning habit.”" : "“Quick fitness Q&A, following up on your last reel.”"}</p></div>
        <footer><button type="button" onClick={() => setPanel("decline")}>Decline</button><button type="button" onClick={() => accept(selected)}>Accept</button></footer>
      </section></div>}
      {panel === "decline" && selected && <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Decline request"><div className="decline-modal"><header><div><h2>Decline {selected.name.split(" ")[0]}’s request?</h2><p>{selected.when} · {selected.kind} · {selected.duration} · {selected.price}</p></div><button type="button" onClick={() => setPanel(null)} aria-label="Close">×</button></header><label>Reason</label><div className="reason-chips">{["I’m not available then","Not something I offer","Fully booked this week","Other"].map((reason) => <button className={declineReason === reason ? "active" : ""} key={reason} type="button" onClick={() => setDeclineReason(reason)}>{reason}</button>)}</div><label htmlFor="decline-message">Message for {selected.name.split(" ")[0]} <span>(optional)</span></label><p>{selected.name.split(" ")[0]} will see this. A short note on why helps.</p><textarea id="decline-message" maxLength={300} placeholder={'e.g. “So sorry ' + selected.name.split(" ")[0] + ', I’m travelling that day — would love to chat another time!”'} value={declineMessage} onChange={(event) => setDeclineMessage(event.target.value)} /><small className="character-count">{declineMessage.length} / 300</small><label className="send-link"><input type="checkbox" checked={sendLink} onChange={() => setSendLink(!sendLink)} /><span><strong>Send my booking link so {selected.name.split(" ")[0]} can pick another time</strong><small>They’ll see your open times for the next 30 days.</small></span></label><div className="refund-note">▣　{selected.name.split(" ")[0]} gets {selected.price} back automatically. The slot opens up for others.</div><footer><button type="button" onClick={() => setPanel(null)}>Cancel</button><button type="button" onClick={decline}>Decline request</button></footer></div></div>}
      {confirmLeave && <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Unsaved changes"><div className="simple-modal"><h2>Save changes to {screen === "pricing" ? "pricing" : "availability"}?</h2><p>You have unsaved changes. Save them before you leave, or they&apos;ll be lost.</p><div className="modal-actions"><button type="button" onClick={() => setConfirmLeave(null)}>Stay on {screen === "pricing" ? "Pricing" : "Availability"}</button><button type="button" onClick={() => { discardChanges(); confirmLeave(); setConfirmLeave(null); }}>Discard</button><button type="button" onClick={() => { if (screen === "pricing") { if (!Number.isInteger(pricing.video) || !Number.isInteger(pricing.voice) || pricing.video < 1 || pricing.voice < 1) { setToast("Enter a price above zero for each call"); return; } savePricing(); } else saveAvailability(); confirmLeave(); setConfirmLeave(null); }}>Save changes</button></div></div></div>}
      {toast && <div className={"app-toast " + (toast.startsWith("Availability saved") || toast.startsWith("Request declined") ? "success-toast" : "")} role="status">✓　{toast}{toast.startsWith("Request declined") && lastDeclined && <button type="button" onClick={() => { const updated = requests.map((item) => item.id === lastDeclined.id ? { ...item, status: "pending" as const } : item); setRequests(updated); persist({ requests: updated }); setLastDeclined(null); setToast("Request restored"); }}>Undo</button>}</div>}
    </div>
  );
}




