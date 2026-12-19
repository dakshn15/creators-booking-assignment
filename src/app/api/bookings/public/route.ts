import { NextRequest, NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { findAccount } from "@/lib/server/store";
import { readBookingState, updateBookingState } from "@/lib/server/bookingStore";
import { available, duration, minutes, timeLabel, timeString, validDate, validTime, record, type BookingRequest } from "@/lib/bookingRules";

function reply(data: unknown, status = 200) { return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } }); }
export async function GET(request: NextRequest) {
  try {
    const username = new URL(request.url).searchParams.get("username") || "";
    const account = await findAccount("username",username);
    if (!account) return reply({error:"Booking page unavailable"},404);
    const state = await readBookingState(account);
    if (!state.setup) return reply({error:"Booking page unavailable"},404);
    return reply({ creator: { firstName:account.firstName,lastName:account.lastName,username:account.username,photo:account.photo,theme:account.theme,font:account.font }, days:state.days,timeOff:state.timeOff.map(({start,end})=>({start,end,note:""})),pricing:state.pricing,notice:state.rules.notice,breakTime:state.rules.break,advance:state.rules.advance,reserved:state.requests.filter(item => item.status === "accepted" && item.date && item.start).map(item => ({date:item.date,start:item.start,status:item.status,kind:item.kind})) });
  } catch { return reply({error:"Could not load booking page"},503); }
}
export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try { body = await request.json(); } catch { return reply({error:"Invalid JSON"},400); }
    if (!record(body)) return reply({error:"Invalid booking details"},400);
    const username = typeof body.username === "string" ? body.username : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const kind = body.kind;
    const date = body.date, start = body.start;
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!name || name.length > 80 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || (kind !== "Video" && kind !== "Voice") || !validDate(date) || !validTime(start) || message.length > 500) return reply({error:"Enter valid booking details"},400);
    const account = await findAccount("username",username);
    if (!account) return reply({error:"Booking page unavailable"},404);
    const now = Date.now();
    const label = new Date(date+"T00:00:00Z").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",timeZone:"UTC"});
    const length = duration(kind);
    const id = now*1000+randomInt(1000);
    let item: BookingRequest | undefined;
    let rejection = "";
    try {
      await updateBookingState(account,state => {
        if (!state.setup) { rejection = "Booking page unavailable"; throw new Error(rejection); }
        if (!available(state,date,start,kind,now)) { rejection = "That time is not available"; throw new Error(rejection); }
        if (state.requests.some(existing => existing.status === "pending" && existing.handle === email && existing.kind === kind && existing.date === date && existing.start === start)) { rejection = "You already requested this time"; throw new Error(rejection); }
        if (state.requests.length >= 1000) { rejection = "This creator has reached the demo booking limit"; throw new Error(rejection); }
        const price = kind === "Video" ? state.pricing.video : state.pricing.voice;
        item = {id,name,handle:email,kind,duration:length+" min",price:"₹"+price.toLocaleString("en-IN"),when:`${label} · ${timeLabel(start)} – ${timeLabel(timeString(minutes(start)+length))}`,urgency:"Awaiting response",history:"Booking page request",avatar:name[0].toUpperCase(),message,date,start,createdAt:now,status:"pending"};
        return {...state,requests:[item,...state.requests]};
      });
    } catch (error) {
      if (rejection) return reply({error:rejection},rejection==="Booking page unavailable"?404:409);
      throw error;
    }
    return reply({request:item},201);
  } catch { return reply({error:"Could not create booking request"},503); }
}
