"use client";

import Image from "next/image";

import { useEffect, useMemo, useRef, useState } from "react";
import type { DemoUser } from "./AuthFlow";
import BookingPreview, { type BookingDraft } from "./BookingPreview";
import FigmaIcon from "./FigmaIcon";
import { DEFAULT_DAYS as INITIAL_DAYS, DEFAULT_RULES, DEFAULT_PRICING, DEMO_TIME_OFF, conflicts, callStart, duration, isUpcoming, istDate, minutes, timeString, validDays, validPricing, type Day, type BookingRequest as Request, type Decision, type BookingState } from "@/lib/bookingRules";

const navGroups = [
  { label: "OVERVIEW", items: [["home", "Home"], ["bookings", "Bookings"], ["messages", "Messages"], ["analytics", "Analytics"]] },
  { label: "MAIN", items: [["brands", "Brands & Work"], ["automation", "DM Automation"], ["scheduling", "Scheduling Posts"]] },
  { label: "MORE", items: [["wallet", "Wallet & Earnings"], ["learn", "Learn & Earn"]] },
];
function formatTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return String(hours % 12 || 12) + ":" + String(minutes).padStart(2, "0") + " " + (hours >= 12 ? "PM" : "AM");
}
function currentMonth(offset: number) {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth() + offset, 1);
}

export default function BookingsApp({ user, onLogout }: { user: DemoUser; onLogout: () => void }) {
  const isDemo = user.username === "aanya" && user.email === "aanya@example.com";
  const [setupComplete, setSetupComplete] = useState(Boolean(user.bookingsStarted));
  const [requestFilter, setRequestFilter] = useState<"Fans" | "Brands">("Fans");
  const [now, setNow] = useState(0);
  const [page, setPage] = useState("Bookings");
  const [loaded, setLoaded] = useState(false);
  const [screen, setScreen] = useState<"intro" | "availability" | "pricing" | "calls">(user.bookingsStarted ? "calls" : "intro");
  const [days, setDays] = useState<Day[]>(INITIAL_DAYS);
  const [rules, setRules] = useState(DEFAULT_RULES);
  const [timeOff, setTimeOff] = useState<{ start: string; end: string; note: string }[]>(isDemo ? DEMO_TIME_OFF : []);
  const [requests, setRequests] = useState<Request[]>([]);
  const [selected, setSelected] = useState<Request | null>(null);
  const [panel, setPanel] = useState<"details" | "decline" | null>(null);
  const [copyDay, setCopyDay] = useState<number | null>(null);
  const [copyTargets, setCopyTargets] = useState<number[]>([]);
  const [calendar, setCalendar] = useState(false);
  const [monthOffset, setMonthOffset] = useState(0);
  const [range, setRange] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [dirty, setDirty] = useState(!user.bookingsStarted);
  const [pricing, setPricing] = useState({ video: 1500, voice: 800 });
  const [pricingDirty, setPricingDirty] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState<null | ((saved?: boolean) => void)>(null);
  const [more, setMore] = useState(false);
  const [demoCallState, setDemoCallState] = useState<"early"|"soon"|"live">("early");
  const [editingSlot, setEditingSlot] = useState<string | null>(null);
  const [declineReason, setDeclineReason] = useState("I’m not available then");
  const [declineMessage, setDeclineMessage] = useState("");
  const [sendLink, setSendLink] = useState(true);
  const [lastDeclined, setLastDeclined] = useState<Request | null>(null);
  const [upcomingDetails, setUpcomingDetails] = useState<string | null>(null);
  const [upcomingId, setUpcomingId] = useState<number | null>(null);
  const [mutationBusy, setMutationBusy] = useState(false);
  const mutationLock = useRef(false);
  const mutationVersion = useRef(0);
  const [demoUpcomingCancelled, setDemoUpcomingCancelled] = useState(!isDemo);
  const [cancelAllConfirm, setCancelAllConfirm] = useState(false);
  const [callNotice, setCallNotice] = useState<{ status: "soon" | "live"; name: string; kind: string; duration: string; id?: number } | null>(null);
  const dismissedNotices = useRef(new Set<string>());
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountDetailsOpen, setAccountDetailsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [bookingPreviewOpen, setBookingPreviewOpen] = useState(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("booking") === "1");
  const [savedState, setSavedState] = useState<{ days: Day[]; rules: typeof rules; timeOff: typeof timeOff; pricing: typeof pricing }>({ days: INITIAL_DAYS, rules: { break: "15 min", notice: "24 hours", advance: "30 days ahead" }, timeOff: isDemo ? DEMO_TIME_OFF : [], pricing: DEFAULT_PRICING });

  useEffect(() => {
    let active = true;
    fetch("/api/bookings", { cache: "no-store" }).then(async response => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      return result;
    }).then(({state}: {state: BookingState}) => {
      if (!active) return;
      setDays(state.days); setRules(state.rules); setTimeOff(state.timeOff);
      setRequests(state.requests); setDemoUpcomingCancelled(!isDemo || state.demoUpcomingCancelled);
      setPricing(state.pricing); setSavedState({days:state.days,rules:state.rules,timeOff:state.timeOff,pricing:state.pricing});
      setSetupComplete(state.setup); setScreen(state.setup ? "calls" : "intro"); setDirty(!state.setup);
    }).catch(() => { if (active) setToast("Could not load saved bookings. Reload to retry."); }).finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, [isDemo]);

  // Keep visitor requests and expiry states current without overwriting unsaved settings.
  useEffect(() => {
    if (!loaded) return;
    let active = true;
    async function refresh() {
      if (mutationLock.current) return;
      const version = mutationVersion.current;
      try {
        const response = await fetch("/api/bookings", {cache:"no-store"});
        if (!response.ok) return;
        const {state}: {state: BookingState} = await response.json();
        if (active && !mutationLock.current && version === mutationVersion.current) {
          setRequests(state.requests);
          setDemoUpcomingCancelled(!isDemo || state.demoUpcomingCancelled);
        }
      } catch { /* the next refresh retries */ }
    }
    const timer = window.setInterval(refresh, 15_000);
    window.addEventListener("focus",refresh);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener("focus",refresh); };
  }, [loaded,isDemo]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    function closeOverlay(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (confirmLeave) setConfirmLeave(null);
      else if (cancelAllConfirm) setCancelAllConfirm(false);
      else if (callNotice) setCallNotice(null);
      else if (panel) setPanel(null);
      else if (calendar) setCalendar(false);
      else if (copyDay !== null) setCopyDay(null);
      else if (more) setMore(false);
      else if (accountDetailsOpen) setAccountDetailsOpen(false);
      else if (historyOpen) setHistoryOpen(false);
      else if (bookingPreviewOpen) closeBookingPreview();
      else if (upcomingDetails) setUpcomingDetails(null);
      else if (accountOpen) setAccountOpen(false);
      else if (mobileNav) setMobileNav(false);
    }
    window.addEventListener("keydown", closeOverlay);
    return () => window.removeEventListener("keydown", closeOverlay);
  }, [confirmLeave, cancelAllConfirm, callNotice, panel, calendar, copyDay, more, accountDetailsOpen, historyOpen, bookingPreviewOpen, upcomingDetails, accountOpen, mobileNav]);

  function openBookingPreview() { if (!setupComplete) {setToast("Save availability before opening your booking page.");return;} window.open("/book/" + encodeURIComponent(user.username), "_blank", "noopener,noreferrer"); setMobileNav(false); }
  function closeBookingPreview() {
    setBookingPreviewOpen(false);
    if (new URLSearchParams(window.location.search).has("booking")) window.history.replaceState(null, "", window.location.pathname);
  }
  async function copyBookingLink() {
    if (!setupComplete) {setToast("Save availability before sharing your booking page.");return;}
    try {
      await navigator.clipboard.writeText(window.location.origin + "/book/" + encodeURIComponent(user.username));
      setToast("Booking link copied");
    } catch { setToast("Could not copy the link. Use Open preview instead."); }
  }
  async function createBookingRequest(draft: BookingDraft) {
    const response = await fetch("/api/bookings/public", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:user.username,...draft})});
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not send request");
    const refreshed = await fetch("/api/bookings",{cache:"no-store"});
    if (refreshed.ok) setRequests((await refreshed.json()).state.requests);
    closeBookingPreview(); setScreen("calls"); setToast("New request received from " + draft.name);
  }

  async function persist(next: Partial<Pick<BookingState,"days"|"rules"|"timeOff"|"setup"|"pricing">> & {decision?: Decision}) {
    if (mutationLock.current) return false;
    mutationLock.current = true;
    mutationVersion.current++;
    setMutationBusy(true);
    try {
      const response = await fetch("/api/bookings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save changes.");
      const state: BookingState = result.state;
      setRequests(state.requests);
      setDemoUpcomingCancelled(!isDemo || state.demoUpcomingCancelled);
      if (next.days || next.rules || next.timeOff || next.pricing) setSavedState(old => ({ ...old, ...next }));
      if (next.setup) setSetupComplete(true);
      return true;
    } catch (error) { setToast(error instanceof Error ? error.message : "Could not save changes. Please try again."); return false; }
    finally { mutationLock.current = false; setMutationBusy(false); }
  }
  function discardChanges() {
    setDays(savedState.days); setRules(savedState.rules); setTimeOff(savedState.timeOff); setPricing(savedState.pricing);
    setDirty(false); setPricingDirty(false);
  }

  function changeDay(index: number, transform: (day: Day) => Day) {
    setDays((old) => old.map((day, i) => i === index ? transform(day) : day));
    setDirty(true);
  }

  function goTo(next: string) {
    if (dirty && screen === "availability") {
      setConfirmLeave(() => (saved?: boolean) => { setDirty(false); setPage(next); if (next === "Bookings") setScreen(saved || setupComplete ? "calls" : "intro"); });
      return;
    }
    if (pricingDirty && screen === "pricing") {
      setConfirmLeave(() => () => { setPricingDirty(false); setPage(next); if (next === "Bookings") setScreen(setupComplete ? "calls" : "intro"); });
      return;
    }
    setPage(next);
    if (next === "Bookings") setScreen(setupComplete ? "calls" : "intro");
    setMobileNav(false);
  }

  async function saveAvailability(): Promise<boolean> {
    if (!validDays(days)) { setToast("Check weekly hours: time ranges must be valid and cannot overlap"); return false; }
    setSaving(true);
    const saved = await persist({ days, rules, timeOff, setup: true });
    setSaving(false);
    if (saved) { setDirty(false); setToast("Availability saved · Your booked calls stay as they are"); }
    return saved;
  }
  async function savePricing(): Promise<boolean> {
    if (!validPricing(pricing)) { setToast("Enter a whole-number price between ₹1 and ₹1,000,000"); return false; }
    const saved = await persist({ pricing });
    if (saved) { setPricingDirty(false); setToast("Pricing saved"); }
    return saved;
  }
  function switchSetupTab(next: "availability" | "pricing") {
    if (next === screen) return;
    if ((screen === "availability" && dirty) || (screen === "pricing" && pricingDirty)) {
      setConfirmLeave(() => () => { setDirty(false); setPricingDirty(false); setScreen(next); });
      return;
    }
    setScreen(next);
  }

  async function accept(request: Request) {
    if (!await persist({decision:{action:"accept",id:request.id}})) return;
    setPanel(null);
    setToast(request.name + "'s call request accepted");
  }
  async function decline() {
    if (!selected || !await persist({decision:{action:"decline",id:selected.id,reason:declineReason,message:declineMessage,includeBookingLink:sendLink}})) return;
    setPanel(null); setLastDeclined(selected);
    setToast("Request declined · " + selected.name + " removed from pending");
  }
  async function cancelAllUpcoming() {
    if (await persist({decision:{action:"cancelAll"}})) {
      setCancelAllConfirm(false); setCallNotice(null); setMore(false);
      setToast("All upcoming calls cancelled");
    }
  }
  async function cancelUpcoming(id: number) {
    if (await persist({decision:{action:"cancel",id}})) {
      setUpcomingDetails(null); setUpcomingId(null); setCallNotice(null);
      setToast("Upcoming call cancelled");
    }
  }
  function openUpcoming(request: Request) {
    setUpcomingId(request.id); setUpcomingDetails(request.name);
  }
  function dismissNotice() {
    if (callNotice?.id) dismissedNotices.current.add(callNotice.id + ":" + callNotice.status);
    setCallNotice(null);
  }

  function showDetails(request: Request) { setSelected(request); setPanel("details"); }
  function showDecline(request: Request) { setSelected(request); setDeclineReason("I’m not available then"); setDeclineMessage(""); setSendLink(true); setPanel("decline"); }

  const accepted = requests.filter(request => isUpcoming(request, now || 0)).sort((a,b) => (a.date && a.start ? callStart(a.date,a.start) : Infinity) - (b.date && b.start ? callStart(b.date,b.start) : Infinity));
  const nextActual = accepted.find(item => item.date && item.start);
  const nextStart = nextActual && nextActual.date && nextActual.start ? callStart(nextActual.date,nextActual.start) : 0;
  const nextLive = Boolean(nextActual && now >= nextStart);
  const nextSoon = Boolean(nextActual && nextStart - now <= 10 * 60_000);
  const nextCountdown = nextLive ? "Live now" : "in " + Math.max(0,Math.ceil((nextStart-now)/60_000)) + " min";
  const pending = requestFilter === "Fans" ? requests.filter(r => r.status === "pending") : [];
  const affected = range.length ? accepted.filter(item => item.date && item.date >= range[0] && item.date <= (range[1] || range[0])) : [];
  const sameHours = (day: Day, source: Day) => day.enabled && JSON.stringify(day.slots) === JSON.stringify(source.slots);
  function addHours(index: number) {
    const day = days[index];
    if (day.slots.length >= 10) { setToast("You can add up to 10 time ranges per day."); return; }
    for (let minute = 9 * 60; minute <= 22 * 60; minute += 30) {
      if (day.slots.every(slot => minute + 60 <= minutes(slot.start) || minute >= minutes(slot.end))) {
        changeDay(index, old => ({...old,slots:[...old.slots,{start:timeString(minute),end:timeString(minute+60)}]}));
        setEditingSlot(index + ":" + day.slots.length); return;
      }
    }
    setToast("No free one-hour range remains. Edit existing hours instead.");
  }
  const metrics = [
    { label: "Total live streams", value: "—", note: "Not connected" },
    { label: "Total video calls", value: String((demoUpcomingCancelled ? 0 : 2) + accepted.filter((request) => request.kind === "Video").length), note: "Scheduled and accepted" },
    { label: "Total audio calls", value: String((demoUpcomingCancelled ? 0 : 1) + accepted.filter((request) => request.kind === "Voice").length), note: "Scheduled and accepted" },
    { label: "Total bookings", value: String((demoUpcomingCancelled ? 0 : 3) + accepted.length), note: "Scheduled and accepted" },
  ];

  useEffect(() => {
    function checkCalls() {
      const now = Date.now();
      setNow(now);
      setCallNotice(current => current?.id && !requests.some(item => item.id === current.id && isUpcoming(item,now)) ? null : current);
      for (const request of requests) {
        if (request.status !== "accepted" || !request.date || !request.start) continue;
        const start = callStart(request.date,request.start);
        const callDuration = duration(request.kind);
        const status = now >= start && now < start + callDuration * 60000 ? "live" : now >= start - 10 * 60000 && now < start ? "soon" : null;
        if (status && !dismissedNotices.current.has(request.id + ":" + status)) {
          setCallNotice({ status, name: request.name, kind: request.kind, duration: request.duration, id: request.id });
          break;
        }
      }
    }
    const timer = window.setTimeout(checkCalls, 0);
    const interval = window.setInterval(checkCalls, 30000);
    return () => { window.clearTimeout(timer); window.clearInterval(interval); };
  }, [requests]);

  const month = useMemo(() => currentMonth(monthOffset), [monthOffset]);
  const calendarCells = useMemo(() => {
    const start = (month.getDay() + 6) % 7;
    const total = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(start).fill(0), ...Array.from({ length: total }, (_, i) => i + 1)];
  }, [month]);
  function dateKey(day: number) { return month.getFullYear() + "-" + String(month.getMonth() + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0"); }
  function chooseDay(day: number) {
    const key = dateKey(day);
    if (key < istDate(Date.now()) || timeOff.some(off => key >= off.start && key <= off.end)) return;
    if (range.length === 0 || range.length === 2) setRange([key]);
    else setRange(key < range[0] ? [key, range[0]] : [range[0], key]);
  }
  function addTimeOff() {
    if (!range.length) return;
    if (timeOff.some(off => range[0] <= off.end && (range[1] || range[0]) >= off.start)) { setToast("That range overlaps an existing unavailable period."); return; }
    setTimeOff([...timeOff, { start: range[0], end: range[1] || range[0], note }]);
    setDirty(true);
    setCalendar(false);
    setRange([]);
    setNote("");
  }

  if (!loaded) return <main className="app-loading" aria-label="Loading bookings" />;

  return (
    <div className="app-shell">
      <button className="mobile-nav-toggle" onClick={() => setMobileNav(!mobileNav)} aria-label="Toggle navigation"><FigmaIcon name="menu" size={20} /></button>
      <aside className={"sidebar " + (mobileNav ? "open" : "")}>
        <div className="app-logo"><span />Creators.app</div>
        <div className="sidebar-scroll">
        <div className="side-website"><small>YOUR WEBSITE</small><button type="button" onClick={openBookingPreview}><b>{user.firstName[0]}{user.lastName[0]}</b><span>creators.app/{user.username}</span><i><FigmaIcon name="chevron" /></i></button></div>
        {navGroups.map((group) => <nav key={group.label} aria-label={group.label}><small>{group.label}</small>{group.items.map(([icon, name]) => <button key={name} className={page === name ? "active" : ""} type="button" onClick={() => goTo(name)}><span aria-hidden="true"><Image unoptimized src={"/figma/icons/" + icon + ".svg"} alt="" width="16" height="16" /></span>{name}{name === "Brands & Work" && <b className="nav-badge">3</b>}</button>)}</nav>)}
        </div>
        <div className="account-control"><button className="account-menu" type="button" aria-expanded={accountOpen} aria-controls="account-options" onClick={() => setAccountOpen(!accountOpen)}><b>{user.firstName[0]}{user.lastName[0]}</b><span>{user.firstName} {user.lastName}<small>{user.email || user.phone}</small></span><i aria-hidden="true"><FigmaIcon name="down" /></i></button>{accountOpen && <div className="account-popover" id="account-options"><button type="button" onClick={() => { setAccountDetailsOpen(true); setAccountOpen(false); setMobileNav(false); }}>Account details</button><button type="button" onClick={onLogout}>Log out</button></div>}</div>
      </aside>
      <main className="app-main">
        {page !== "Bookings" && <section className="placeholder-page"><h1>{page}</h1><p>This section is outside the supplied registration and booking flows.</p><button type="button" onClick={() => goTo("Bookings")}>Back to Bookings</button></section>}
        {page === "Bookings" && screen === "intro" && <div className="intro-page">
          <header><h1>Bookings</h1><p>Get booked for 1:1 calls by fans and brands.</p></header>
          <section className="booking-hero"><div><small>BOOKINGS · 1:1 CALLS</small><h2>Get paid for your time,<br />and let brands come to you</h2><p>Fans book paid video or voice calls with you. Brands book calls to talk<br className="wide-only" /> collabs. You set the hours and prices — and approve every request.</p><button type="button" onClick={() => setScreen("availability")}>Set up bookings　↗</button><span>Takes about 3 minutes. Nothing goes live until you share your link.</span></div><div className="hero-art" aria-hidden="true"><div className="hero-ring ring1" /><div className="hero-ring ring2" /><div className="hero-ring ring3" /><div className="hero-request"><b>Priya Sharma</b><small>Video · 30 min · Thu 4:00 PM　 ₹1,500</small><div><span>Decline</span><strong>Accept</strong></div></div><div className="hero-bubble"><FigmaIcon name="brands" />  Nike wants a collab call</div></div></section>
          <section className="setup-steps"><header><small>GET STARTED · 2 STEPS + 2 OPTIONAL</small><span>━━ ━━　0 of 2 done</span></header><div><article><b>1</b><h3>Set your hours &amp; prices</h3><p>Pick when people can book you and what each call costs — all on one page.</p><button type="button" onClick={() => setScreen("availability")}><FigmaIcon name="calendar" /> Set hours &amp; prices</button></article><article><b>2</b><h3>Let AI take brand calls <small>Optional</small></h3><p>Your AI agent talks in your voice, finds out budget and timeline, and sends you a summary.</p></article></div></section>
        </div>}
        {page === "Bookings" && (screen === "availability" || screen === "pricing") && <div className="availability-page">
          <button className="back-link" type="button" onClick={() => goTo("Bookings")}>←　Bookings</button>
          <div className="availability-heading"><div><h1>{screen === "pricing" ? "Pricing" : "Availability"}</h1><p>Set when people can book you, and what your calls cost.</p></div><div><span className="timezone-label"><FigmaIcon name="globe" /> Asia/Kolkata (IST)</span><button className="save-button" type="button" disabled={screen === "availability" ? !dirty || saving || mutationBusy : !pricingDirty || mutationBusy} onClick={screen === "availability" ? saveAvailability : savePricing}>{screen === "availability" ? (saving ? "Saving…" : "Save availability") : "Save pricing"}</button></div></div>
          <div className="setup-tabs" role="tablist" aria-label="Booking setup"><button role="tab" aria-selected={screen === "availability"} className={screen === "availability" ? "active" : ""} type="button" onClick={() => switchSetupTab("availability")}>Availability</button><button role="tab" aria-selected={screen === "pricing"} className={screen === "pricing" ? "active" : ""} type="button" onClick={() => switchSetupTab("pricing")}>Pricing</button></div>
          {screen === "pricing" && <section className="pricing-card"><div className="pricing-intro"><h2>Call pricing</h2><p>Choose what fans and brands pay to book a call. These demo prices start with the amounts shown in the booking designs.</p></div><div className="pricing-row"><div><span className="pricing-icon"><FigmaIcon name="video" /></span><div><h3>Video call</h3><p>30 minutes · Live video with you</p></div></div><label>Price per call<span>₹ <input type="number" min="1" step="1" value={pricing.video} onChange={(event) => { setPricing({ ...pricing, video: Number(event.target.value) }); setPricingDirty(true); }} /></span></label></div><div className="pricing-row"><div><span className="pricing-icon"><FigmaIcon name="phone" /></span><div><h3>Voice call</h3><p>15 minutes · Audio call with you</p></div></div><label>Price per call<span>₹ <input type="number" min="1" step="1" value={pricing.voice} onChange={(event) => { setPricing({ ...pricing, voice: Number(event.target.value) }); setPricingDirty(true); }} /></span></label></div><div className="hours-note"><FigmaIcon name="shield" /> Changing a price applies to new requests only. Existing bookings keep their original price.</div></section>}
          {screen === "availability" && <>
          <div className="availability-grid">
            <section className="hours-card"><h2>Weekly hours</h2><p>Set when you&apos;re free. Fans and brands book from these hours — you approve every request.</p><div className="day-list">{days.map((day, index) => <div className={"day-row " + (!day.enabled ? "disabled" : "")} key={day.name}><label><input type="checkbox" checked={day.enabled} onChange={() => changeDay(index, (old) => ({ ...old, enabled: !old.enabled, slots: !old.enabled && old.slots.length === 0 ? [{ start: "10:00", end: "17:00" }] : old.slots }))} /><strong>{day.name}</strong></label><div className="day-slots">{day.enabled ? <>{day.slots.map((slot, slotIndex) => <div className="slot" key={slotIndex}><button className="slot-summary" type="button" onClick={() => setEditingSlot(editingSlot === index + ":" + slotIndex ? null : index + ":" + slotIndex)}>{formatTime(slot.start)} – {formatTime(slot.end)}</button>{editingSlot === index + ":" + slotIndex && <div className="slot-editor"><label>Start<input aria-label={day.name + " start time " + (slotIndex + 1)} type="time" value={slot.start} onChange={(event) => changeDay(index, (old) => ({ ...old, slots: old.slots.map((s, i) => i === slotIndex ? { ...s, start: event.target.value } : s) }))} /></label><label>End<input aria-label={day.name + " end time " + (slotIndex + 1)} type="time" value={slot.end} onChange={(event) => changeDay(index, (old) => ({ ...old, slots: old.slots.map((s, i) => i === slotIndex ? { ...s, end: event.target.value } : s) }))} /></label><button type="button" onClick={() => setEditingSlot(null)}>Done</button><button type="button" onClick={() => { changeDay(index, (old) => ({ ...old, slots: old.slots.filter((_, i) => i !== slotIndex) })); setEditingSlot(null); }}>Remove</button></div>}</div>)}<button className="add-hours" type="button" onClick={() => addHours(index)} aria-label={"Add " + day.name + " hours"}><FigmaIcon name="plus" /></button></> : <span>Unavailable</span>}</div><button className="copy-hours" type="button" disabled={!day.enabled} onClick={() => { setCopyDay(index); setCopyTargets(days.map((item, target) => target !== index && target < 5 && item.enabled && !sameHours(item,day) ? target : -1).filter((target) => target >= 0)); }}>Copy</button></div>)}</div><div className="hours-note"><FigmaIcon name="shield" /> Changes to your hours only apply to new bookings — calls already booked won&apos;t change. Every request needs your approval, and unanswered requests expire after 48h or 2h before the call.</div></section>
            <aside className="availability-side"><section><h2>Unavailable days</h2><p>No one can book you on these days. Already accepted calls remain scheduled.</p>{timeOff.map((off, index) => <div className="timeoff-item" key={index}><b>{off.note || "Time off"}</b><small>{off.start} – {off.end}</small><button type="button" aria-label="Remove unavailable days" onClick={() => { setTimeOff(timeOff.filter((_, i) => i !== index)); setDirty(true); }}><FigmaIcon name="close" /></button></div>)}<button className="outline-button" type="button" onClick={() => { setRange([]); setNote(""); setCalendar(true); setMonthOffset(0); }}>Add unavailable days</button></section><section><h2>Booking rules</h2><p>Recommended settings — most creators keep these.</p><div className="rule"><span>Break between calls</span><select value={rules.break} onChange={(event) => { setRules({ ...rules, break: event.target.value }); setDirty(true); }}><option>0 min</option><option>15 min</option><option>30 min</option><option>60 min</option></select></div><div className="rule"><span>Notice before a booking</span><select value={rules.notice} onChange={(event) => { setRules({ ...rules, notice: event.target.value }); setDirty(true); }}><option>2 hours</option><option>12 hours</option><option>24 hours</option><option>48 hours</option></select></div><div className="rule"><span>Book up to</span><select value={rules.advance} onChange={(event) => { setRules({ ...rules, advance: event.target.value }); setDirty(true); }}><option>7 days ahead</option><option>14 days ahead</option><option>30 days ahead</option><option>60 days ahead</option></select></div><button className="reset-link" type="button" onClick={() => { setRules(DEFAULT_RULES); setDirty(true); }}>Reset to recommended</button></section><section><h2>Barter collaborations</h2><p>Whether brands can offer you a product-exchange deal instead of a paid one — based on your Instagram follower count.</p><strong>●　Sample eligibility — Instagram integration not connected</strong><p>Barter collaboration and AI features are shown as design previews.</p></section></aside>
          </div>
          <div className="booking-link"><span><FigmaIcon name="globe" /> <small>Your booking page<br /><b>/book/{user.username}</b></small></span><button type="button" onClick={copyBookingLink}>Copy</button><button type="button" onClick={openBookingPreview}>↗　Open</button></div>
          </>}
        </div>}
        {page === "Bookings" && screen === "calls" && <div className="calls-page">
          <header className="calls-heading"><div><h1>Bookings</h1><p>Manage 1:1 call requests from fans and brands, and your upcoming calls.</p></div><button type="button" onClick={() => setScreen("availability")}><FigmaIcon name="calendar" /> Manage availability &amp; Pricing</button></header>
          <div className="metric-row">{metrics.map((metric) => <div className="metric" key={metric.label}><div><span><FigmaIcon name="broadcast" size={14} /> {metric.label}</span><strong>{metric.value}</strong></div><p>{metric.note}</p></div>)}</div>
          <div className="calls-content"><div className="calls-list"><div className="calls-list-toolbar"><div className="request-filter" role="group" aria-label="Request type">{(["Brands","Fans"] as const).map(filter => <button key={filter} type="button" aria-pressed={filter === requestFilter} className={filter===requestFilter?"active":""} onClick={() => setRequestFilter(filter)}>{filter}</button>)}</div><button type="button" onClick={() => setHistoryOpen(true)}>Past calls　›</button></div><div className="list-heading"><b>NEEDS YOUR RESPONSE　<span>{pending.length}</span></b><small>Unanswered requests expire after 48h, or 2h before the call</small></div>{pending.map((request) => <article className="request-card" key={request.id}><div className="request-top"><span className="request-avatar">{request.id === 1 || request.id === 2 ? <Image unoptimized width={24} height={24} src={request.id === 1 ? "/figma/avatar-priya.jpeg" : "/figma/avatar-rohan.jpeg"} alt="" /> : request.avatar}</span><div><h3>{request.name} <small><FigmaIcon name={request.kind === "Video" ? "video" : "phone"} size={14} /> {request.kind} · {request.duration}</small></h3><p>{request.handle} · {request.history}</p></div><div className="request-price"><strong>{request.price}</strong><small><FigmaIcon name="clock" size={12} /> {request.urgency}</small></div></div><p className="request-when"><FigmaIcon name="date" size={14} /> {request.when}</p>{request.date && requests.some((item) => item.id !== request.id && item.status === "pending" && conflicts(item,request,parseInt(rules.break,10))) && <p className="request-clash"><FigmaIcon name="clock" size={12} /> Another request shares this time · the first accepted request gets the slot</p>}<div className="request-actions"><button className="details-button" type="button" onClick={() => showDetails(request)}>View details　›</button><button type="button" onClick={() => showDecline(request)}>Decline</button><button type="button" disabled={mutationBusy} onClick={() => accept(request)}>Accept</button></div></article>)}{pending.length === 0 && <div className="empty-requests">{requestFilter === "Brands" ? "No brand requests. Brand integrations are not connected in this demo." : "You’re all caught up. New requests will appear here."}</div>}
          <div className="list-heading upcoming-heading"><b>UPCOMING <span>{(demoUpcomingCancelled ? 0 : 3) + accepted.length}</span></b></div>
          {!demoUpcomingCancelled && <><div className="upcoming-card"><b>TODAY<br />5</b><span><Image unoptimized width={24} height={24} className="upcoming-avatar" src="/figma/avatar-kabir.jpeg" alt="" /> <strong>Kabir Singh</strong><small><FigmaIcon name="video" size={12} /> 4:00 – 4:30 PM · Video · 30 min · ₹1,500</small></span><span className={"upcoming-time " + (demoCallState === "live" ? "live-status" : demoCallState === "soon" ? "soon-status" : "")}><FigmaIcon name="clock" size={12} /> {demoCallState==="live"?"Live now":demoCallState==="soon"?"Starts in 8 min":"Starts in 2h 15m"}</span>{demoCallState !== "early" && <button className={"demo-join " + (demoCallState==="live"?"live-call-button":"")} type="button" onClick={()=>{setUpcomingId(null);setUpcomingDetails("Kabir Singh");}}>{demoCallState==="live"?"Join now":"Join"}</button>}<button className="upcoming-more" type="button" aria-label="More options for Kabir Singh" onClick={() => setMore(!more)}><FigmaIcon name="more" /></button></div>{more && <div className="more-menu"><button type="button" onClick={() => { setDemoCallState("soon"); setCallNotice({ status: "soon", name: "Kabir Singh", kind: "Video", duration: "30 min" }); setMore(false); }}>Preview reminder</button><button type="button" onClick={() => { setDemoCallState("live"); setCallNotice({ status: "live", name: "Kabir Singh", kind: "Video", duration: "30 min" }); setMore(false); }}>Preview live notice</button><button type="button" onClick={() => { setUpcomingId(null); setUpcomingDetails("Kabir Singh"); setMore(false); }}>View details</button></div>}<div className="upcoming-card"><b>WED<br />7</b><span><Image unoptimized width={24} height={24} className="upcoming-avatar" src="/figma/avatar-ananya.jpeg" alt="" /> <strong>Ananya Rao</strong><small>6:00 – 6:15 PM · Voice · 15 min · ₹800</small></span><button className="upcoming-details" type="button" onClick={() => { setUpcomingId(null); setUpcomingDetails("Ananya Rao"); }}>Details</button></div><div className="upcoming-card"><b>SAT<br />10</b><span><span className="upcoming-initial">M</span> <strong>Meera Iyer</strong><small>2:00 – 2:30 PM · Video · 30 min · ₹1,500</small></span><button className="upcoming-details" type="button" onClick={() => { setUpcomingId(null); setUpcomingDetails("Meera Iyer"); }}>Details</button></div></>}
          {accepted.map((request) => <div className="upcoming-card" key={request.id}><b>{request.date?.slice(5) || "NEW"}</b><span><span className="upcoming-initial">{request.avatar}</span> <strong>{request.name}</strong><small>{request.when} · {request.kind} · {request.price}</small></span><button className="upcoming-details" type="button" onClick={() => openUpcoming(request)}>Details</button></div>)}
          {(demoUpcomingCancelled ? 0 : 3) + accepted.length > 0 ? <button className="cancel-all-upcoming" type="button" onClick={() => setCancelAllConfirm(true)}>Cancel all upcoming calls</button> : <div className="empty-requests">No upcoming calls.</div>}
          </div>
          <aside className="calls-aside">{nextActual ? <div className="next-call"><div><span>{nextLive ? "Live now" : "Next call"}</span><small>{nextCountdown}</small></div><div className="next-call-person"><span className="upcoming-initial">{nextActual.avatar}</span><div><h3>{nextActual.name}</h3><p>{nextActual.when} · {nextActual.kind} · {nextActual.duration}</p></div></div><button className={nextLive?"live-call-button":""} type="button" onClick={() => openUpcoming(nextActual)}>{nextLive ? "Join now (demo)" : nextSoon ? "Open lobby (demo)" : "View call details"}</button><small>Video calling is not connected in this browser preview.</small></div> : !demoUpcomingCancelled ? <div className="next-call"><div><span>{demoCallState==="live"?"Live now":"Next call"}</span><small>{demoCallState==="live"?"Started 2 min ago":demoCallState==="soon"?"in 8 min":"in 2h 15m"} · Sample</small></div><div className="next-call-person"><Image unoptimized width={40} height={40} src="/figma/avatar-kabir.jpeg" alt="" /><div><h3>Kabir Singh</h3><p>Today · 4:00 PM · Video · 30 min</p></div></div><button className={demoCallState==="live"?"live-call-button":demoCallState==="soon"?"soon-call-button":""} type="button" onClick={() => {setUpcomingId(null);setUpcomingDetails("Kabir Singh");}}>{demoCallState==="live"?"Join now (demo)":demoCallState==="soon"?"Join call (demo)":"View call details"}</button><small>Video calling is not connected in this browser preview.</small></div> : <div className="agent-unavailable">No upcoming calls. Accepted requests will appear here.</div>}<div className="agent-unavailable"><FigmaIcon name="sparkle" /> AI call summaries are not connected in this browser preview.</div></aside></div>
        </div>}
      </main>
      {accountDetailsOpen && <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Account details"><div className="simple-modal account-details"><div className="modal-title"><h2>Account details</h2><button type="button" onClick={() => setAccountDetailsOpen(false)} aria-label="Close"><FigmaIcon name="close" /></button></div><dl><dt>Name</dt><dd>{user.firstName} {user.lastName}</dd><dt>Email or phone</dt><dd>{user.email || user.phone}</dd><dt>Creator URL</dt><dd>creators.app/{user.username}</dd></dl><p>Your profile and booking changes are saved to your account.</p><div className="modal-actions"><button type="button" onClick={() => setAccountDetailsOpen(false)}>Close</button><button type="button" onClick={onLogout}>Log out</button></div></div></div>}
      {bookingPreviewOpen && <BookingPreview user={user} days={days} timeOff={timeOff} pricing={pricing} notice={rules.notice} advance={rules.advance} breakTime={rules.break} reserved={requests} onClose={closeBookingPreview} onRequest={createBookingRequest} />}
      {historyOpen && <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Past calls and request history"><div className="simple-modal history-dialog"><div className="modal-title"><h2>Past calls and request history</h2><button type="button" onClick={() => setHistoryOpen(false)} aria-label="Close"><FigmaIcon name="close" /></button></div><p>Completed calls will appear here when a calling service is connected. Your booking decisions are saved below.</p>{requests.filter((request) => request.status !== "pending").length ? <ul>{requests.filter((request) => request.status !== "pending").map((request) => <li key={request.id}><strong>{request.name}</strong><span>{request.kind} · {request.when}</span><b>{request.status}</b></li>)}</ul> : <p>No decisions yet. Accept or decline a request to see it here.</p>}<div className="modal-actions"><button type="button" onClick={() => setHistoryOpen(false)}>Close</button></div></div></div>}
      {upcomingDetails && <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Upcoming call details"><div className="simple-modal"><div className="modal-title"><h2>{upcomingDetails}</h2><button type="button" onClick={() => setUpcomingDetails(null)} aria-label="Close"><FigmaIcon name="close" /></button></div>{upcomingId !== null && requests.find(item => item.id === upcomingId) ? <><p>{requests.find(item => item.id === upcomingId)?.when} · {requests.find(item => item.id === upcomingId)?.kind}</p><p>No live call link or payment is connected in this demo.</p></> : <p>This upcoming call is sample content from the supplied design. There is no live call link or payment in the browser preview.</p>}<div className="modal-actions"><button type="button" onClick={() => {setUpcomingDetails(null);setUpcomingId(null);}}>Close</button>{upcomingId !== null && <button disabled={mutationBusy} type="button" onClick={() => cancelUpcoming(upcomingId)}>Cancel call</button>}</div></div></div>}
      {cancelAllConfirm && <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Cancel all upcoming calls"><div className="simple-modal"><h2>Cancel all upcoming calls?</h2><p>All upcoming calls will be removed from your schedule. No payment is collected in this demo.</p><div className="modal-actions"><button type="button" onClick={() => setCancelAllConfirm(false)}>Keep calls</button><button type="button" disabled={mutationBusy} onClick={cancelAllUpcoming}>Cancel all calls</button></div></div></div>}
      {callNotice && <div className="call-notice" role="dialog" aria-label="Call reminder"><div className="call-notice-top"><b>{callNotice.name[0]}</b><div><small className={callNotice.status === "live" ? "live" : ""}>{callNotice.status === "live" ? "● LIVE NOW" : "STARTS IN 10 MIN"}</small><strong>{callNotice.status === "live" ? callNotice.name + " is waiting — your call has started" : "Your call with " + callNotice.name + " is coming up"}</strong><p>{callNotice.name} · {callNotice.kind} · {callNotice.duration}</p></div><button type="button" aria-label="Close reminder" onClick={dismissNotice}>×</button></div><div className="call-notice-actions"><button type="button" onClick={() => { if (callNotice.status === "soon") { dismissNotice(); window.setTimeout(() => setCallNotice({ ...callNotice, status: "soon" }), 300000); } else dismissNotice(); }}>{callNotice.status === "soon" ? "Remind me in 5 min" : "Dismiss"}</button><button type="button" onClick={() => { setUpcomingId(callNotice.id ?? null); setUpcomingDetails(callNotice.name); dismissNotice(); }}>{callNotice.status === "soon" ? "Open lobby" : "Join now"}</button></div></div>}
      {copyDay !== null && <div className="copy-popover" role="dialog" aria-label="Copy hours"><h3>Copy {days[copyDay].name}’s hours to</h3><p>{days[copyDay].slots.map((slot) => formatTime(slot.start) + " – " + formatTime(slot.end)).join(", ")}</p><div className="copy-day-list">{days.map((day, index) => index !== copyDay && <label key={day.name}><input type="checkbox" disabled={sameHours(day,days[copyDay])} checked={copyTargets.includes(index)} onChange={() => setCopyTargets(copyTargets.includes(index) ? copyTargets.filter((i) => i !== index) : [...copyTargets, index])} />{day.name}{sameHours(day,days[copyDay]) ? <small>Same hours</small> : !day.enabled && <small>Turns it on</small>}</label>)}</div><small>Replaces the hours on the days you pick.</small><div className="modal-actions"><button type="button" onClick={() => setCopyDay(null)}>Cancel</button><button type="button" disabled={!copyTargets.length} onClick={() => { const source = days[copyDay]; setDays(days.map((day, index) => copyTargets.includes(index) ? { ...day, enabled: true, slots: source.slots.map((slot) => ({ ...slot })) } : day)); setDirty(true); setCopyDay(null); setToast("Hours copied"); }}>Copy to {copyTargets.length} {copyTargets.length === 1 ? "day" : "days"}</button></div></div>}
      {calendar && <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Add time off"><div className="timeoff-modal"><div className="modal-title"><div><h2>Add unavailable days</h2><p>Pick the days you’re not available. No one can book you on these days.</p></div><button type="button" onClick={() => setCalendar(false)} aria-label="Close"><FigmaIcon name="close" /></button></div><div className="calendar"><header><button type="button" disabled={monthOffset <= 0} onClick={() => setMonthOffset(monthOffset - 1)}>‹</button><strong>{month.toLocaleString("en-US", { month: "long", year: "numeric" })}</strong><button type="button" onClick={() => setMonthOffset(monthOffset + 1)}>›</button></header><div className="calendar-grid">{["Mo","Tu","We","Th","Fr","Sa","Su"].map((day) => <b key={day}>{day}</b>)}{calendarCells.map((day, index) => day ? <button disabled={dateKey(day) < istDate(now || Date.now()) || timeOff.some(off => dateKey(day) >= off.start && dateKey(day) <= off.end)} className={range.includes(dateKey(day)) || (range.length === 2 && dateKey(day) > range[0] && dateKey(day) < range[1]) ? "chosen" : ""} key={index} type="button" onClick={() => chooseDay(day)}>{day}</button> : <span key={index} />)}</div></div>{range.length > 0 && <div className="range-summary"><FigmaIcon name="date" /> {range[0]}{range[1] ? " – " + range[1] : ""} · {range[1] ? Math.round((Date.parse(range[1])-Date.parse(range[0]))/86400000)+1 : 1} {range[1] && range[1] !== range[0] ? "days" : "day"} unavailable</div>}<label className="note-field">Note for yourself (optional)<input maxLength={200} value={note} onChange={(event) => setNote(event.target.value)} placeholder="e.g. Travelling" /></label>{affected.length > 0 && <div className="affected-calls"><strong>⚠ {affected.length} booked {affected.length === 1 ? "call falls" : "calls fall"} on these days</strong>{affected.map(item => <p key={item.id}>{item.name} · {item.when}</p>)}<small>These calls stay booked. If you can’t make one, cancel it from Upcoming.</small></div>}<div className="modal-actions"><button type="button" onClick={() => setCalendar(false)}>Cancel</button><button type="button" disabled={!range.length} onClick={addTimeOff}>Add unavailable days</button></div></div></div>}
      {panel === "details" && selected && <div className="drawer-overlay" onClick={() => setPanel(null)}><section className="drawer request-drawer" role="dialog" aria-modal="true" aria-label="Request details" onClick={(event) => event.stopPropagation()}>
        <header className="drawer-person"><span>{selected.avatar}</span><div><h2>{selected.name}</h2><p>{selected.handle} · Fan since Aug 2026</p><small>{selected.history} <FigmaIcon name="clock" size={12} /> {selected.urgency}</small></div><button type="button" onClick={() => setPanel(null)} aria-label="Close"><FigmaIcon name="close" /></button></header>
        <div className="detail-items"><div><span><FigmaIcon name="video" /></span><div><small>Call</small><strong>{selected.kind} call · {selected.duration}</strong></div></div><div><span><FigmaIcon name="date" /></span><div><small>When</small><strong>{selected.when} IST</strong>{selected.date && requests.some((item) => item.id !== selected.id && item.status === "pending" && conflicts(item,selected,parseInt(rules.break,10))) && <p>Another request shares this time — the first accepted request gets the slot.</p>}</div></div><div><span><FigmaIcon name="wallet" /></span><div><small>Payment</small><strong>{selected.price} quoted</strong><p>No payment is collected in this demo.</p></div></div></div>
        <div className="request-message"><small>Message from {selected.name.split(" ")[0]}</small><p>{selected.message || (selected.id === 1 ? "“Excited to chat about my wellness routine — first time booking! I’d love tips on building a morning habit.”" : selected.id === 2 ? "“Quick fitness Q&A, following up on your last reel.”" : "No message added.")}</p></div>
        <footer><button type="button" onClick={() => showDecline(selected)}>Decline</button><button type="button" disabled={mutationBusy} onClick={() => accept(selected)}>Accept</button></footer>
      </section></div>}
      {panel === "decline" && selected && <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Decline request"><div className="decline-modal"><header><div><h2>Decline {selected.name.split(" ")[0]}’s request?</h2><p>{selected.when} · {selected.kind} · {selected.duration} · {selected.price}</p></div><button type="button" onClick={() => setPanel(null)} aria-label="Close"><FigmaIcon name="close" /></button></header><label>Reason</label><div className="reason-chips">{["I’m not available then","Not something I offer","Fully booked this week","Other"].map((reason) => <button className={declineReason === reason ? "active" : ""} key={reason} type="button" onClick={() => setDeclineReason(reason)}>{reason}</button>)}</div><label htmlFor="decline-message">Message for {selected.name.split(" ")[0]} <span>(optional)</span></label><p>{selected.name.split(" ")[0]} · A short note is saved in request history; no email is sent.</p><textarea id="decline-message" maxLength={300} placeholder={'e.g. “So sorry ' + selected.name.split(" ")[0] + ', I’m travelling that day — would love to chat another time!”'} value={declineMessage} onChange={(event) => setDeclineMessage(event.target.value)} /><small className="character-count">{declineMessage.length} / 300</small><label className="send-link"><input type="checkbox" checked={sendLink} onChange={() => setSendLink(!sendLink)} /><span><strong>Send my booking link so {selected.name.split(" ")[0]} can pick another time</strong><small>This choice is saved to your account; no message is sent.</small></span></label><div className="refund-note"><FigmaIcon name="wallet" /> No payment was collected. Declining frees this time in the demo.</div><footer><button type="button" onClick={() => setPanel(null)}>Cancel</button><button type="button" disabled={mutationBusy} onClick={decline}>Decline request</button></footer></div></div>}
      {confirmLeave && <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Unsaved changes"><div className="simple-modal"><h2>Save changes to {screen === "pricing" ? "pricing" : "availability"}?</h2><p>You have unsaved changes. Save them before you leave, or they&apos;ll be lost.</p><div className="modal-actions"><button type="button" onClick={() => setConfirmLeave(null)}>Stay on {screen === "pricing" ? "Pricing" : "Availability"}</button><button type="button" onClick={() => { discardChanges(); confirmLeave(); setConfirmLeave(null); }}>Discard</button><button type="button" onClick={async () => { const saved = screen === "pricing" ? await savePricing() : await saveAvailability(); if (saved) { confirmLeave(true); setConfirmLeave(null); } }}>Save changes</button></div></div></div>}
      {toast && <div className={"app-toast " + (toast.startsWith("Availability saved") || toast.startsWith("Request declined") ? "success-toast" : "")} role="status"><FigmaIcon name="check" /> {toast}{toast.startsWith("Request declined") && lastDeclined && <button type="button" onClick={async () => { if (!await persist({decision:{action:"undo",id:lastDeclined.id}})) return; setLastDeclined(null); setToast("Request restored"); }}>Undo</button>}</div>}
    </div>
  );
}




