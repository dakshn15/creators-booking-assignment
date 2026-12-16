"use client";

import { useEffect, useRef, useState } from "react";

export type DemoUser = {
  email?: string;
  phone?: string;
  password?: string;
  firstName: string;
  lastName: string;
  username: string;
  photo?: string;
  theme?: string;
  font?: string;
  bookingsStarted?: boolean;
};

type Stage = "entry" | "existing" | "create" | "phone" | "otp" | "profile" | "website" | "reset" | "inbox";
const ACCOUNT_KEY = "creators-assignment-accounts-v1";
const SEED: DemoUser = {
  email: "aanya@example.com",
  phone: "+919876543210",
  password: "Demo@1234",
  firstName: "Aanya",
  lastName: "Kapoor",
  username: "aanya",
  bookingsStarted: true,
};

function accounts(): DemoUser[] {
  try {
    const saved = localStorage.getItem(ACCOUNT_KEY);
    return saved ? JSON.parse(saved) as DemoUser[] : [SEED];
  } catch {
    return [SEED];
  }
}

function saveAccount(user: DemoUser) {
  const list = accounts().filter((item) => item.email !== user.email || item.phone !== user.phone);
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify([...list, user]));
}

function validPassword(value: string) {
  return value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value);
}

export default function AuthFlow({ onComplete }: { onComplete: (user: DemoUser) => void }) {
  const [stage, setStage] = useState<Stage>("entry");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [pending, setPending] = useState<DemoUser | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [photo, setPhoto] = useState("");
  const [cropOpen, setCropOpen] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [theme, setTheme] = useState("#5932ff");
  const [font, setFont] = useState("Geist");
  const [code, setCode] = useState("");
  const [countdown, setCountdown] = useState(30);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (stage !== "otp" || countdown === 0) return;
    const timer = window.setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [stage, countdown]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function move(next: Stage) {
    setError("");
    setStage(next);
  }

  function emailContinue(event: React.FormEvent) {
    event.preventDefault();
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError("Please enter a valid email address.");
      return;
    }
    setEmail(value);
    setPassword("");
    move(accounts().some((item) => item.email?.toLowerCase() === value) ? "existing" : "create");
  }

  function phoneContinue(event: React.FormEvent) {
    event.preventDefault();
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 13) {
      setError("Enter a valid mobile number.");
      return;
    }
    setPhone("+" + digits);
    setCode("");
    setCountdown(30);
    move("otp");
    setToast("Demo verification code: 123456");
  }

  function login(event: React.FormEvent) {
    event.preventDefault();
    const found = accounts().find((item) => item.email === email);
    if (!found || found.password !== password) {
      setError("Incorrect password. Please try again.");
      return;
    }
    onComplete(found);
  }

  function create(event: React.FormEvent) {
    event.preventDefault();
    if (!validPassword(password)) {
      setError("Password must be 8+ characters and include a letter, a number, and a symbol.");
      return;
    }
    setPending({ email, password, firstName: "", lastName: "", username: "" });
    move("profile");
  }

  function verifyCode(event: React.FormEvent) {
    event.preventDefault();
    if (code !== "123456") {
      setError("That code didn't match. Try again.");
      return;
    }
    const found = accounts().find((item) => item.phone === phone);
    if (found) onComplete(found);
    else {
      setPending({ phone, firstName: "", lastName: "", username: "" });
      move("profile");
    }
  }

  function profileContinue(event: React.FormEvent) {
    event.preventDefault();
    const candidate = username.trim().toLowerCase();
    if (!firstName.trim() || !lastName.trim() || !/^[a-z0-9_]{3,20}$/.test(candidate)) {
      setError("Enter your name and a username of 3–20 letters, numbers or underscores.");
      return;
    }
    if (accounts().some((item) => item.username === candidate)) {
      setError("That username is taken. Try another one.");
      return;
    }
    setPending({ ...pending!, firstName: firstName.trim(), lastName: lastName.trim(), username: candidate, photo });
    move("website");
  }

  function finishWebsite() {
    const user = { ...pending!, theme, font };
    saveAccount(user);
    onComplete(user);
  }

  function social(provider: "Google" | "Apple") {
    const found = accounts().find((item) => item.email === "aanya@example.com");
    if (found) {
      setToast(provider + " demo sign-in successful");
      onComplete(found);
    }
  }

  function upload(file?: File) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5_000_000) {
      setError("Choose a PNG, JPG or WebP image under 5 MB.");
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () => {
      setPhoto(String(reader.result));
      setCropOpen(true);
    };
    reader.onerror = () => setError("Photo upload failed. Please try again.");
    reader.readAsDataURL(file);
  }

  return (
    <>
      <div className="auth-backdrop" aria-hidden="true" />
      <main className={"auth-card auth-card-" + stage} aria-label="Creator account">
        {stage === "entry" || stage === "phone" ? (
          <>
            <div className="auth-top">
              <img className="auth-brand" src="/figma/brand-mark.png" alt="" />
              <div className="auth-heading">
                <h1>Welcome to Creators.app</h1>
                <p>Please sign in or sign up below.</p>
              </div>
              <form onSubmit={stage === "entry" ? emailContinue : phoneContinue} className="auth-entry-form" noValidate>
                <div className="auth-label-row">
                  <label htmlFor="auth-identity">{stage === "entry" ? "Email" : "Mobile number"}</label>
                  <button className="auth-toggle" type="button" onClick={() => move(stage === "entry" ? "phone" : "entry")}>
                    {stage === "entry" ? <img src="/figma/mobile.svg" alt="" /> : <span aria-hidden="true">✉</span>}
                    {stage === "entry" ? "Use Mobile Number" : "Use Email"}
                  </button>
                </div>
                <input id="auth-identity" autoComplete={stage === "entry" ? "email" : "tel"} inputMode={stage === "entry" ? "email" : "tel"} type={stage === "entry" ? "email" : "tel"} placeholder={stage === "entry" ? "you@email.com" : "+91 00000 00000"} value={stage === "entry" ? email : phone} onChange={(event) => { if (stage === "entry") setEmail(event.target.value); else setPhone(event.target.value); setError(""); }} />
                {error && <p className="field-error" role="alert">{error}</p>}
                <button className="auth-primary" type="submit" disabled={stage === "entry" ? !email : !phone}>
                  {stage === "entry" ? "Continue with Email" : "Send Code"}
                </button>
              </form>
            </div>
            {stage === "entry" && <div className="auth-social">
              <button type="button" onClick={() => social("Google")}><img src="/figma/google.svg" alt="" /> Sign in with Google</button>
              <button type="button" onClick={() => social("Apple")}><img src="/figma/apple.svg" alt="" /> Sign in with Apple</button>
            </div>}
          </>
        ) : null}

        {(stage === "existing" || stage === "create" || stage === "reset" || stage === "inbox") && (
          <div className="auth-form-pad">
            <button className="auth-back" type="button" onClick={() => move(stage === "inbox" ? "reset" : "entry")} aria-label="Back">←</button>
            <div className="auth-chip"><span>{email}</span><button type="button" onClick={() => move("entry")}>Edit</button></div>
            {stage === "existing" && <form onSubmit={login} className="auth-step-form">
              <div><h2>Enter your password</h2><p>Welcome back! Enter your password to continue.</p></div>
              <div className="password-wrap">
                <input aria-label="Password" autoComplete="current-password" type={showPassword ? "text" : "password"} placeholder="Enter your password" value={password} onChange={(event) => { setPassword(event.target.value); setError(""); }} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>◉</button>
              </div>
              <button className="auth-forgot" type="button" onClick={() => move("reset")}>Forgot password?</button>
              {error && <p className="field-error" role="alert">{error}</p>}
              <button className="auth-primary" type="submit" disabled={!password}>Log In</button>
            </form>}
            {stage === "create" && <form onSubmit={create} className="auth-step-form">
              <div><h2>Create a password</h2><p>You&apos;re creating a new Creators.app account.</p></div>
              <div className="password-wrap">
                <input aria-label="Create a password" autoComplete="new-password" type={showPassword ? "text" : "password"} placeholder="Create a password" value={password} onChange={(event) => { setPassword(event.target.value); setError(""); }} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>◉</button>
              </div>
              <small>Use 8+ characters with a mix of letters, numbers &amp; symbols.</small>
              {error && <p className="field-error" role="alert">{error}</p>}
              <button className="auth-primary" type="submit" disabled={!password}>Create Account</button>
            </form>}
            {stage === "reset" && <div className="auth-step-form">
              <div><h2>Reset your password</h2><p>We&apos;ll send a reset link to the email above.</p></div>
              <button className="auth-primary" type="button" onClick={() => move("inbox")}>Send Reset Link</button>
            </div>}
            {stage === "inbox" && <div className="auth-step-form">
              <div><h2>Check your inbox</h2><p>We sent a password reset link to {email}.</p></div>
              <button className="auth-primary" type="button" onClick={() => move("existing")}>Back to Log In</button>
            </div>}
          </div>
        )}

        {stage === "otp" && <form onSubmit={verifyCode} className="auth-form-pad auth-step-form">
          <button className="auth-back" type="button" onClick={() => move("phone")} aria-label="Back">←</button>
          <div><h2>Enter verification code</h2><p>We sent a 6-digit code to {phone}.</p></div>
          <label className={"otp-boxes " + (error ? "has-error" : "")} htmlFor="otp-code"><input id="otp-code" className="otp-real-input" aria-label="Six digit verification code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => { setCode(event.target.value.replace(/\D/g, "")); setError(""); }} />{Array.from({ length: 6 }, (_, index) => <span key={index}>{code[index] || ""}</span>)}</label>
          <p className="auth-resend">Didn&apos;t get a code? <button type="button" disabled={countdown > 0} onClick={() => { setCountdown(30); setToast("Demo verification code: 123456"); }}> {countdown ? "Resend in 00:" + String(countdown).padStart(2, "0") : "Resend code"}</button></p>
          {error && <p className="field-error" role="alert">{error}</p>}
          <button className="auth-primary" type="submit" disabled={code.length !== 6}>Verify</button>
        </form>}

        {stage === "profile" && <form className="profile-form" onSubmit={profileContinue}>
          <h1>Complete your profile</h1>
          <p>This is how fans will see you.</p>
          <button className="profile-photo" type="button" onClick={() => fileRef.current?.click()} aria-label="Upload profile photo">
            {photo ? <img src={photo} alt="Your profile preview" /> : <span>♙</span>}<b>+</b>
          </button>
          <input ref={fileRef} className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => upload(event.target.files?.[0])} />
          <div className="profile-names">
            <label>First Name<input autoComplete="given-name" placeholder="First name" value={firstName} onChange={(event) => setFirstName(event.target.value)} /></label>
            <label>Last Name<input autoComplete="family-name" placeholder="Last name" value={lastName} onChange={(event) => setLastName(event.target.value)} /></label>
          </div>
          <label>Username<input autoComplete="username" placeholder="Choose a username" value={username} onChange={(event) => { setUsername(event.target.value); setError(""); }} /></label>
          <small>creators.app/{username || "username"}</small>
          {error && <p className="field-error" role="alert">{error}</p>}
          <button className="auth-primary" type="submit" disabled={!firstName || !lastName || !username}>Continue</button>
        </form>}

        {stage === "website" && <div className="website-step">
          <header><h1>Here&apos;s your website</h1><p>Preview and customize the look — you can always change this later.</p></header>
          <div className="website-grid">
            <div className="website-preview" style={{ fontFamily: font === "Geist" ? "Arial, sans-serif" : font }}>
              <div className="preview-browser"><span>● ● ●</span><b>creators.app/{pending?.username}</b></div>
              <nav>Home　 Exclusive <span>Log In　 <b style={{ background: theme }}>Join</b></span></nav>
              <div className="preview-content">
                <aside><div className="preview-hero" /><div className="preview-avatar"><img src={photo || "/figma/website-avatar.jpeg"} alt="" /></div><h3>{pending?.firstName} {pending?.lastName}</h3><p>Welcome to my creator space.</p><button style={{ background: theme }}>Send Enquiry</button></aside>
                <section><div className="preview-tabs">All　 Members Only　 Public</div><div className="preview-post" /><p>Recent updates from {pending?.firstName}</p><div className="preview-post small" /></section>
                <aside><div className="preview-event" style={{ background: theme }}>UPCOMING EVENT<br /><strong>Live Q&amp;A</strong></div><h4>Subscriptions</h4><div className="preview-subscription">Community<br /><strong>₹199</strong>/mo</div></aside>
              </div>
            </div>
            <div className="website-options"><h2>Make it yours</h2><p>Pick a look for your site. You can change this anytime.</p><label>Color</label><div className="color-row">{[["Purple","#5932ff"],["Charcoal","#090909"],["Orange","#ff4d00"],["Red","#ef2028"]].map(([name,value]) => <button key={name} className={theme === value ? "selected" : ""} type="button" onClick={() => setTheme(value)}><span style={{ background: value }} />{name}</button>)}</div><label>Font</label><div className="font-list">{["Geist","Figtree","DM Sans","Urbanist"].map((value) => <button className={font === value ? "selected" : ""} key={value} type="button" onClick={() => setFont(value)}><span>Aa</span>{value}</button>)}</div></div>
          </div>
          <div className="website-actions"><button className="website-complete" type="button" onClick={finishWebsite}>Complete Building the Website</button><button type="button" onClick={finishWebsite}>Skip to Dashboard</button></div>
        </div>}
      </main>
      {cropOpen && <div className="crop-overlay" role="dialog" aria-modal="true" aria-label="Crop photo"><div className="crop-dialog"><h2>Crop your photo</h2><div className="crop-preview"><img src={photo} alt="Photo to crop" style={{ transform: "scale(" + zoom / 100 + ")" }} /></div><label>Zoom <input type="range" min="100" max="180" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /></label><div><button type="button" onClick={() => { setCropOpen(false); setPhoto(""); }}>Cancel</button><button type="button" onClick={() => setCropOpen(false)}>Save photo</button></div></div></div>}
      {toast && <div className="app-toast" role="status">{toast}</div>}
    </>
  );
}





