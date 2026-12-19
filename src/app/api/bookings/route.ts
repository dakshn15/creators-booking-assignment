import { NextRequest, NextResponse } from "next/server";
import { sessionAccount } from "@/lib/server/store";
import { readBookingState, updateBookingState } from "@/lib/server/bookingStore";
import { applyDecision, record, validDays, validRules, validTimeOff, validPricing, validDecision, type BookingState } from "@/lib/bookingRules";

function reply(data: unknown, status = 200) { return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } }); }
export async function GET() {
  try {
    const account = await sessionAccount();
    if (!account) return reply({ error: "Unauthorized" }, 401);
    return reply({ state: await readBookingState(account) });
  } catch { return reply({ error: "Could not load bookings" }, 503); }
}

export async function PUT(request: NextRequest) {
  try {
    const account = await sessionAccount();
    if (!account) return reply({ error: "Unauthorized" }, 401);
    let body: unknown;
    try { body = await request.json(); } catch { return reply({ error: "Invalid JSON" }, 400); }
    if (!record(body) || Object.keys(body).some(key => !["days","rules","timeOff","pricing","setup","decision"].includes(key)) || JSON.stringify(body).length > 100000) return reply({ error: "Invalid booking data" }, 400);
    const changes: Partial<BookingState> = {};
    if (body.days !== undefined) { if (!validDays(body.days)) return reply({error:"Weekly hours must be valid and cannot overlap."},400); changes.days = body.days; }
    if (body.rules !== undefined) { if (!validRules(body.rules)) return reply({error:"Invalid booking rules."},400); changes.rules = body.rules; }
    if (body.timeOff !== undefined) { if (!validTimeOff(body.timeOff)) return reply({error:"Invalid unavailable dates."},400); changes.timeOff = body.timeOff; }
    if (body.pricing !== undefined) { if (!validPricing(body.pricing)) return reply({error:"Prices must be between ₹1 and ₹1,000,000."},400); changes.pricing = body.pricing; }
    if (body.setup !== undefined) { if (body.setup !== true) return reply({error:"Invalid setup state."},400); changes.setup = true; }
    const decision = body.decision;
    if (decision !== undefined && !validDecision(decision)) return reply({error:"Invalid booking decision."},400);
    let decisionError = "";
    try {
      const state = await updateBookingState(account, old => {
        const next = { ...old, ...changes };
        if (validDecision(decision)) {
          try { return applyDecision(next,decision); }
          catch (error) { decisionError = error instanceof Error ? error.message : "Invalid decision"; throw error; }
        }
        return next;
      });
      return reply({ state });
    } catch (error) {
      if (decisionError) return reply({error:decisionError},409);
      throw error;
    }
  } catch { return reply({ error: "Could not save bookings. Please retry." }, 503); }
}
