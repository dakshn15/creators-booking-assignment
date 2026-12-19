import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_DAYS, DEFAULT_RULES, DEFAULT_PRICING, validDays, validRules, validDate, validTime, validTimeOff,
  validPricing, available, conflicts, expireRequests, applyDecision, isUpcoming
} from "../src/lib/bookingRules.ts";

const now = Date.parse("2026-12-18T00:00:00Z");
const request = (id, start = "10:00", kind = "Video") => ({
  id, date: "2026-12-21", start, kind, status: "pending", createdAt: now,
  name: "Test visitor", handle: "visitor@example.invalid", duration: kind === "Video" ? "30 min" : "15 min",
  price: "₹1,500", when: "Mon, Dec 21", urgency: "Awaiting response", history: "Test", avatar: "T",
});
const state = (requests = []) => ({ days: structuredClone(DEFAULT_DAYS), rules: {...DEFAULT_RULES}, pricing: {...DEFAULT_PRICING}, setup: true, timeOff: [], requests, demoUpcomingCancelled: false });

test("reject malformed dates and times", () => {
  assert.equal(validDate("2026-02-29"), false);
  assert.equal(validDate("2028-02-29"), true);
  assert.equal(validTime("24:00"), false);
  assert.equal(validTime("10:60"), false);
});
test("validate day names, ranges and overlaps", () => {
  assert.equal(validDays(DEFAULT_DAYS), true);
  const days = structuredClone(DEFAULT_DAYS);
  days[0].slots.push({start:"12:00",end:"14:00"});
  assert.equal(validDays(days), false);
  days[0].slots.pop();
  days[0].name = "Invalid";
  assert.equal(validDays(days), false);
});
test("reject invalid rules, time off and pricing", () => {
  assert.equal(validRules(DEFAULT_RULES), true);
  assert.equal(validRules({...DEFAULT_RULES,notice:"0 hours"}),false);
  assert.equal(validTimeOff([{start:"2026-12-22",end:"2026-12-21",note:""}]),false);
  assert.equal(validPricing({video:0,voice:800}),false);
  assert.equal(validPricing({video:1000001,voice:800}),false);
});
test("check public booking windows, notice, grid and days off", () => {
  const s = state();
  assert.equal(available(s,"2026-12-21","10:00","Video",now),true);
  assert.equal(available(s,"2026-12-21","10:15","Video",now),false);
  assert.equal(available(s,"2026-12-20","10:00","Video",now),false);
  assert.equal(available(s,"2026-12-18","10:00","Video",now),false);
  assert.equal(available(s,"2027-02-01","10:00","Video",now),false);
  s.timeOff = [{start:"2026-12-21",end:"2026-12-21",note:"Away"}];
  assert.equal(available(s,"2026-12-21","10:00","Video",now),false);
});
test("enforce call duration and break between calls", () => {
  assert.equal(conflicts(request(1),request(2,"10:30"),15),true);
  assert.equal(conflicts(request(1),request(2,"11:00"),15),false);
  assert.equal(conflicts(request(1,"10:00","Voice"),request(2,"10:30"),15),false);
  const s = state([{...request(1),status:"accepted"}]);
  assert.equal(available(s,"2026-12-21","10:30","Voice",now),false);
  assert.equal(available(s,"2026-12-21","11:00","Video",now),true);
});
test("accepting one pending request declines overlapping pending requests", () => {
  const s = applyDecision(state([request(1),request(2,"10:30"),request(3,"11:00")]),{action:"accept",id:1},now);
  assert.deepEqual(s.requests.map(r=>r.status),["accepted","declined","pending"]);
  assert.throws(()=>applyDecision(s,{action:"accept",id:2},now));
  assert.throws(()=>applyDecision(s,{action:"undo",id:2},now));
});
test("expire at 48h or two hours before call, preserve demo-only requests", () => {
  const item = request(100);
  assert.equal(expireRequests([item],now+48*3600000)[0].status,"expired");
  const near = {...item,date:"2026-12-19",start:"10:00",createdAt:Date.parse("2026-12-19T02:00:00Z")};
  assert.equal(expireRequests([near],Date.parse("2026-12-19T02:30:00Z"))[0].status,"expired");
  const demo = {...item,date:undefined,start:undefined};
  assert.equal(expireRequests([demo],now+100*3600000)[0].status,"pending");
});
test("decline, undo and cancellation have valid transitions", () => {
  const base = state([request(1)]);
  let s = applyDecision(base,{action:"decline",id:1,reason:"Other",message:"Try another time",includeBookingLink:true},now);
  assert.equal(s.requests[0].status,"declined");
  s = applyDecision(s,{action:"undo",id:1},now);
  assert.equal(s.requests[0].status,"pending");
  s = applyDecision(s,{action:"accept",id:1},now);
  assert.equal(isUpcoming(s.requests[0],now),true);
  s = applyDecision(s,{action:"cancel",id:1},now);
  assert.equal(s.requests[0].status,"cancelled");
  assert.equal(isUpcoming(s.requests[0],now),false);
});
test("cancel all preserves pending requests and marks demo calls cancelled", () => {
  const s = applyDecision(state([{...request(1),status:"accepted"},request(2,"11:00")]),{action:"cancelAll"},now);
  assert.equal(s.demoUpcomingCancelled,true);
  assert.deepEqual(s.requests.map(r=>r.status),["cancelled","pending"]);
});
