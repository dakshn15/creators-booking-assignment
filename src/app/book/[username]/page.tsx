import { Suspense } from "react";
import PublicBookingClient from "./PublicBookingClient";
export default function Page({ params }: { params: Promise<{username:string}> }) {
  return <Suspense fallback={<main className="app-loading" aria-label="Loading booking page" />}><PublicBookingClient params={params} /></Suspense>;
}
