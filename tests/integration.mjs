// Starts the already-built production server with a disposable SQLite file.
// Never hits the live deployment or modifies production data.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import net from "node:net";
import { once } from "node:events";
import { DEFAULT_DAYS, DEFAULT_RULES, istDate } from "../src/lib/bookingRules.ts";

const directory = await mkdtemp(path.join(tmpdir(),"creators-integration-"));
const listener = net.createServer();
listener.listen(0,"127.0.0.1"); await once(listener,"listening");
const port = listener.address().port;
await new Promise(resolve=>listener.close(resolve));
const base = "http://127.0.0.1:"+port;
const server = spawn(process.execPath,["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p",String(port)],{
  env:{...process.env,TURSO_DATABASE_URL:"file:"+path.join(directory,"test.sqlite"),TURSO_AUTH_TOKEN:"",VERCEL:"",NEXT_TELEMETRY_DISABLED:"1"},
  stdio:["ignore","pipe","pipe"]
});
let output = "";
server.stdout.on("data",chunk=>output+=chunk);
server.stderr.on("data",chunk=>output+=chunk);
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));
async function call(route,{method="GET",body,cookie}={}) {
  const response=await fetch(base+route,{method,headers:{...(body===undefined?{}:{"Content-Type":"application/json"}),...(cookie?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  return {status:response.status,data:await response.json(),cookie:response.headers.get("set-cookie")?.split(";")[0]};
}
let passed=0;
function pass(label){passed++;console.log("PASS",label);}
try {
  let ready=false;
  for(let i=0;i<80;i++){try{if((await call("/api/auth")).status===200){ready=true;break;}}catch{} await delay(250);}
  assert.ok(ready,"Server failed to start: "+output);
  assert.equal((await call("/api/bookings")).status,401);
  assert.equal((await call("/api/auth",{method:"POST",body:{action:"login",email:"aanya@example.com",password:"wrong"}})).status,401);
  const seed=await call("/api/auth",{method:"POST",body:{action:"login",email:"aanya@example.com",password:"Demo@1234"}});
  assert.equal(seed.status,200); assert.equal(seed.data.user.username,"aanya");
  assert.equal((await call("/api/bookings",{cookie:seed.cookie})).data.state.requests.length,2);
  const suggestions=await call("/api/auth",{method:"POST",body:{action:"username",username:"aanya"}});
  assert.ok(suggestions.data.exists && suggestions.data.suggestions.length===3);
  pass("Demo login, unauthorized access, username suggestions and wrong password");
  const photo="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3L8AAAAASUVORK5CYII=";
  const created=await call("/api/auth",{method:"POST",body:{action:"register",email:"qa@example.invalid",password:"Test@1234",firstName:"Test",lastName:"Creator",username:"qa_creator",photo,theme:"#ef2028",font:"Figtree"}});
  assert.equal(created.status,201,JSON.stringify(created.data)); let cookie=created.cookie;
  assert.equal((await call("/api/auth",{cookie})).data.user.username,"qa_creator");
  assert.equal((await call("/api/bookings",{cookie})).data.state.setup,false);
  assert.equal((await call("/api/bookings/public?username=qa_creator")).status,404);
  pass("New account persisted, first-time setup and private booking page");
  const badDays=structuredClone(DEFAULT_DAYS);badDays[0].slots.push({start:"12:00",end:"15:00"});
  assert.equal((await call("/api/bookings",{method:"PUT",cookie,body:{days:badDays}})).status,400);
  assert.equal((await call("/api/bookings",{method:"PUT",cookie,body:{requests:[]}})).status,400);
  assert.equal((await call("/api/bookings",{method:"PUT",cookie,body:{pricing:{video:0,voice:8}}})).status,400);
  const saved=await call("/api/bookings",{method:"PUT",cookie,body:{days:DEFAULT_DAYS,rules:DEFAULT_RULES,timeOff:[],pricing:{video:1800,voice:900},setup:true}});
  assert.equal(saved.status,200,JSON.stringify(saved.data));
  const pub=await call("/api/bookings/public?username=qa_creator");
  assert.equal(pub.status,200);assert.equal(pub.data.pricing.video,1800);
  assert.equal(pub.data.creator.font,"Figtree");assert.equal(pub.data.creator.theme,"#ef2028");
  pass("Server validation, persisted schedule, pricing and public page");
  const dateObj=new Date(istDate(Date.now())+"T00:00:00Z");
  dateObj.setUTCDate(dateObj.getUTCDate()+3);
  while(dateObj.getUTCDay()===0)dateObj.setUTCDate(dateObj.getUTCDate()+1);
  const date=dateObj.toISOString().slice(0,10);
  const day=DEFAULT_DAYS[(dateObj.getUTCDay()+6)%7];
  const start=day.slots[0].start;
  const draft={username:"qa_creator",name:"Visitor A",email:"visitor-a@example.invalid",kind:"Video",date,start,message:"QA"};
  assert.equal((await call("/api/bookings/public",{method:"POST",body:{...draft,date:"2026-02-30"}})).status,400);
  const [one,two]=await Promise.all([
    call("/api/bookings/public",{method:"POST",body:draft}),
    call("/api/bookings/public",{method:"POST",body:{...draft,name:"Visitor B",email:"visitor-b@example.invalid"}})
  ]);
  assert.equal(one.status,201,JSON.stringify(one.data));assert.equal(two.status,201,JSON.stringify(two.data));
  assert.equal((await call("/api/bookings",{cookie})).data.state.requests.length,2);
  assert.equal((await call("/api/bookings/public",{method:"POST",body:draft})).status,409);
  const [acceptA,acceptB]=await Promise.all([one,two].map(item=>call("/api/bookings",{method:"PUT",cookie,body:{decision:{action:"accept",id:item.data.request.id}}})));
  assert.deepEqual([acceptA.status,acceptB.status].sort(),[200,409]);
  let current=(await call("/api/bookings",{cookie})).data.state;
  assert.deepEqual(current.requests.map(item=>item.status).sort(),["accepted","declined"]);
  assert.equal((await call("/api/bookings/public",{method:"POST",body:{...draft,email:"visitor-c@example.invalid"}})).status,409);
  pass("Concurrent public requests retained; conflicting accepts serialized; duplicate and reserved slots rejected");
  const accepted=current.requests.find(item=>item.status==="accepted");
  assert.equal((await call("/api/bookings",{method:"PUT",cookie,body:{decision:{action:"cancel",id:accepted.id}}})).status,200);
  const third=await call("/api/bookings/public",{method:"POST",body:{...draft,email:"visitor-c@example.invalid"}});
  assert.equal(third.status,201);
  assert.equal((await call("/api/bookings",{method:"PUT",cookie,body:{decision:{action:"decline",id:third.data.request.id,reason:"Other",message:"Please rebook",includeBookingLink:true}}})).status,200);
  assert.equal((await call("/api/bookings",{method:"PUT",cookie,body:{decision:{action:"undo",id:third.data.request.id}}})).status,200);
  pass("Cancel releases slot, decline and undo persist");
  const loggedOut=await call("/api/auth",{method:"POST",cookie,body:{action:"logout"}});
  assert.equal(loggedOut.status,200);assert.equal((await call("/api/bookings",{cookie})).status,401);
  const loggedIn=await call("/api/auth",{method:"POST",body:{action:"login",email:"qa@example.invalid",password:"Test@1234"}});
  assert.equal(loggedIn.status,200);cookie=loggedIn.cookie;
  current=(await call("/api/bookings",{cookie})).data.state;
  assert.equal(current.requests.length,3);assert.equal(current.pricing.video,1800);
  assert.equal((await call("/api/bookings",{cookie:seed.cookie})).data.state.requests.length,2);
  pass("Logout, re-login, account isolation and durable data");
  console.log(`\n${passed} integration scenarios passed.`);
} catch(error) {console.error(error);console.error(output);process.exitCode=1;}
finally {
  if (server.exitCode === null) { server.kill(); await once(server,"exit").catch(()=>{}); }
  await rm(directory,{recursive:true,force:true});
}
