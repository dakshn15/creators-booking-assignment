"use client";

import { useEffect, useRef, useState } from "react";
import AuthFlow, { type DemoUser } from "@/components/AuthFlow";
import BookingsApp from "@/components/BookingsApp";

export default function Home() {
  const [user, setUser] = useState<DemoUser | null>(null);
  const [ready, setReady] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const authTrigger = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth", { cache: "no-store" }).then((response) => response.json()).then((result) => { if (active && result.user) setUser(result.user); }).catch(() => {}).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  if (!ready) return <main className="app-loading" aria-label="Loading Creators.app" />;

  if (!user) {
    function openAuth(event: React.MouseEvent<HTMLButtonElement>) {
      authTrigger.current = event.currentTarget;
      setAuthOpen(true);
    }
    function closeAuth() {
      setAuthOpen(false);
      window.setTimeout(() => authTrigger.current?.focus(), 0);
    }

    return <>
      <div className="landing-page" inert={authOpen}>
        <header className="landing-header">
          <div className="landing-brand" aria-label="Creators.app" />
          <nav aria-label="Placeholder product navigation"><span>Nav 1</span><span>Nav 2</span><span>Nav 3</span><span>Nav 4</span></nav>
          <div className="landing-header-actions">
            <button className="landing-sign-in" type="button" onClick={openAuth}>Sign In</button>
            <button className="landing-join" type="button" onClick={openAuth}>Join as a Creator</button>
          </div>
        </header>
        <main className="landing-main">
          <p className="landing-eyebrow">Placeholder eyebrow text</p>
          <h1>Lo-Fi Dummy Headline Goes<br className="landing-desktop-break" /> Here</h1>
          <p className="landing-description">Placeholder supporting copy for the dummy landing page. This text stands in for real messaging until content is finalized.</p>
          <div className="landing-hero-actions">
            <button type="button" onClick={openAuth}>Get Started</button>
            <a href="#landing-preview">Learn More</a>
          </div>
          <div id="landing-preview" className="landing-image-placeholder" role="img" aria-label="Product image placeholder">Image placeholder</div>
        </main>
      </div>
      {authOpen && <div className="auth-page" role="dialog" aria-modal="true" aria-label="Creator sign in or sign up"><AuthFlow onClose={closeAuth} onComplete={(next) => { setAuthOpen(false); setUser(next); }} /></div>}
    </>;
  }

  return <BookingsApp user={user} onLogout={async () => { try { const response = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }) }); if (!response.ok) throw new Error("Logout failed"); setUser(null); setAuthOpen(false); } catch { window.alert("Could not log out. Please try again."); } }} />;
}


