"use client";

import { useEffect, useState } from "react";
import AuthFlow, { type DemoUser } from "@/components/AuthFlow";
import BookingsApp from "@/components/BookingsApp";

const SESSION_KEY = "creators-assignment-session-v1";

export default function Home() {
  const [user, setUser] = useState<DemoUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(SESSION_KEY);
        if (saved) setUser(JSON.parse(saved));
      } catch { /* show sign-in */ }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (!ready) return <main className="app-loading" aria-label="Loading Creators.app" />;

  if (!user) return <div className="auth-page"><AuthFlow onComplete={(next) => { localStorage.setItem(SESSION_KEY, JSON.stringify(next)); setUser(next); }} /></div>;

  return <BookingsApp user={user} onLogout={() => { localStorage.removeItem(SESSION_KEY); setUser(null); }} />;
}


