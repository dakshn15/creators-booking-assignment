"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BookingPreview, { type BookingDraft } from "@/components/BookingPreview";
import type { DemoUser } from "@/components/AuthFlow";
type Data = { creator: DemoUser; days: {name:string;enabled:boolean;slots:{start:string;end:string}[]}[]; timeOff:{start:string;end:string;note:string}[]; pricing:{video:number;voice:number}; notice:string; advance:string; breakTime:string; reserved:{date?:string;start?:string;status:string;kind?:string}[] };
export default function PublicBooking({ params }: { params: Promise<{username:string}> }) {
  const { username } = use(params);
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  useEffect(() => { fetch("/api/bookings/public?username=" + encodeURIComponent(username)).then(async response => { const body = await response.json(); if (!response.ok) throw new Error(body.error); setData(body); }).catch(cause => setError(cause instanceof Error ? cause.message : "Could not load booking page")); }, [username]);
  async function request(draft: BookingDraft) {
    try { const response = await fetch("/api/bookings/public", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({username,...draft}) }); const body = await response.json(); if (!response.ok) throw new Error(body.error); setSuccess(true); }
    catch (cause) { throw new Error(cause instanceof Error ? cause.message : "Could not send request"); }
  }
  if (success) return <main className="public-booking-result"><h1>Request sent</h1><p>Your request is waiting for the creator&apos;s approval. No payment was collected in this demo.</p><Link href="/">Return home</Link></main>;
  if (error && !data) return <main className="public-booking-result"><h1>Booking page unavailable</h1><p>{error}</p><Link href="/">Return home</Link></main>;
  if (!data) return <main className="app-loading" aria-label="Loading booking page" />;
  return <><BookingPreview user={data.creator} days={data.days} timeOff={data.timeOff} pricing={data.pricing} notice={data.notice} advance={data.advance} breakTime={data.breakTime} reserved={data.reserved} onClose={() => router.push("/")} onRequest={request} />{error && <div className="app-toast" role="alert">{error}</div>}</>;
}
