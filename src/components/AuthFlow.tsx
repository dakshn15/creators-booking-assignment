"use client";

import Image from "next/image";

import { useEffect, useRef, useState } from "react";
import FigmaIcon from "./FigmaIcon";

export type DemoUser = {
  email?: string;
  phone?: string;
  firstName: string;
  lastName: string;
  username: string;
  photo?: string;
  theme?: string;
  font?: string;
  bookingsStarted?: boolean;
};

type Stage = "entry" | "existing" | "create" | "phone" | "otp" | "profile" | "website" | "reset" | "inbox";
async function authRequest(body: Record<string, unknown>) {
  const response = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Account request failed");
  return result;
}

function validPassword(value: string) {
  return value.length >= 8 && value.length <= 128 && /[A-Za-z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value);
}

function BackArrowIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><path d="M13.9999 8.00003C13.9999 8.13264 13.9472 8.25982 13.8535 8.35359C13.7597 8.44736 13.6325 8.50003 13.4999 8.50003H3.70678L7.35366 12.1463C7.40011 12.1927 7.43696 12.2479 7.4621 12.3086C7.48724 12.3693 7.50018 12.4343 7.50018 12.5C7.50018 12.5657 7.48724 12.6308 7.4621 12.6915C7.43696 12.7522 7.40011 12.8073 7.35366 12.8538C7.3072 12.9002 7.25205 12.9371 7.19135 12.9622C7.13066 12.9874 7.0656 13.0003 6.99991 13.0003C6.93421 13.0003 6.86915 12.9874 6.80846 12.9622C6.74776 12.9371 6.69261 12.9002 6.64615 12.8538L2.14615 8.35378C2.09967 8.30735 2.06279 8.2522 2.03763 8.1915C2.01246 8.13081 1.99951 8.06574 1.99951 8.00003C1.99951 7.93433 2.01246 7.86926 2.03763 7.80856C2.06279 7.74786 2.09967 7.69272 2.14615 7.64628L6.64615 3.14628C6.73997 3.05246 6.86722 2.99976 6.99991 2.99976C7.13259 2.99976 7.25984 3.05246 7.35366 3.14628C7.44748 3.2401 7.50018 3.36735 7.50018 3.50003C7.50018 3.63272 7.44748 3.75996 7.35366 3.85378L3.70678 7.50003H13.4999C13.6325 7.50003 13.7597 7.55271 13.8535 7.64648C13.9472 7.74025 13.9999 7.86743 13.9999 8.00003Z" fill="#5F5F69" /></svg>;
}

function EyeIcon({ crossed }: { crossed: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><path d="M19.3211 9.74688C19.2937 9.68516 18.632 8.21719 17.1609 6.74609C15.2008 4.78594 12.725 3.75 9.99999 3.75C7.27499 3.75 4.79921 4.78594 2.83905 6.74609C1.36796 8.21719 0.703118 9.6875 0.678899 9.74688C0.643362 9.82681 0.625 9.91331 0.625 10.0008C0.625 10.0883 0.643362 10.1748 0.678899 10.2547C0.706243 10.3164 1.36796 11.7836 2.83905 13.2547C4.79921 15.2141 7.27499 16.25 9.99999 16.25C12.725 16.25 15.2008 15.2141 17.1609 13.2547C18.632 11.7836 19.2937 10.3164 19.3211 10.2547C19.3566 10.1748 19.375 10.0883 19.375 10.0008C19.375 9.91331 19.3566 9.82681 19.3211 9.74688ZM9.99999 15C7.5953 15 5.49452 14.1258 3.75546 12.4023C3.0419 11.6927 2.43483 10.8836 1.95312 10C2.4347 9.11636 3.04179 8.30717 3.75546 7.59766C5.49452 5.87422 7.5953 5 9.99999 5C12.4047 5 14.5055 5.87422 16.2445 7.59766C16.9595 8.307 17.5679 9.11619 18.0508 10C17.4875 11.0516 15.0336 15 9.99999 15ZM9.99999 6.25C9.25831 6.25 8.53329 6.46993 7.9166 6.88199C7.29992 7.29404 6.81927 7.87971 6.53544 8.56494C6.25162 9.25016 6.17735 10.0042 6.32205 10.7316C6.46674 11.459 6.82389 12.1272 7.34834 12.6517C7.87279 13.1761 8.54097 13.5333 9.2684 13.6779C9.99583 13.8226 10.7498 13.7484 11.4351 13.4645C12.1203 13.1807 12.7059 12.7001 13.118 12.0834C13.5301 11.4667 13.75 10.7417 13.75 10C13.749 9.00576 13.3535 8.05253 12.6505 7.34949C11.9475 6.64645 10.9942 6.25103 9.99999 6.25ZM9.99999 12.5C9.50554 12.5 9.02219 12.3534 8.61107 12.0787C8.19994 11.804 7.87951 11.4135 7.69029 10.9567C7.50107 10.4999 7.45157 9.99723 7.54803 9.51227C7.64449 9.02732 7.88259 8.58186 8.23222 8.23223C8.58186 7.8826 9.02731 7.6445 9.51227 7.54804C9.99722 7.45157 10.4999 7.50108 10.9567 7.6903C11.4135 7.87952 11.804 8.19995 12.0787 8.61107C12.3534 9.0222 12.5 9.50555 12.5 10C12.5 10.663 12.2366 11.2989 11.7678 11.7678C11.2989 12.2366 10.663 12.5 9.99999 12.5Z" fill="#353241" />{crossed && <path d="M3 17 17 3" stroke="#353241" strokeWidth="1.5" strokeLinecap="round" />}</svg>;
}

export default function AuthFlow({ onComplete, onClose }: { onComplete: (user: DemoUser) => void; onClose: () => void }) {
  const [stage, setStage] = useState<Stage>("entry");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [pending, setPending] = useState<DemoUser | null>(null);
  const pendingPassword = useRef("");
  const [working, setWorking] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [photo, setPhoto] = useState("");
  const [draftPhoto, setDraftPhoto] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [uploadFailed, setUploadFailed] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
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

  useEffect(() => {
    document.getElementById("auth-identity")?.focus();
    function onEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (cropOpen) { setCropOpen(false); setDraftPhoto(""); }
        else if (uploadFailed) setUploadFailed(false);
        else onClose();
      }
    }
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [onClose, cropOpen, uploadFailed]);

  function move(next: Stage) {
    setError("");
    setShowPassword(false);
    setStage(next);
  }

  async function emailContinue(event: React.FormEvent) {
    event.preventDefault();
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) { setError("Please enter a valid email address."); return; }
    setEmail(value); setPassword(""); setWorking(true);
    try { const result = await authRequest({ action: "check", email: value }); move(result.exists ? "existing" : "create"); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not check account"); }
    finally { setWorking(false); }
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

  async function login(event: React.FormEvent) {
    event.preventDefault(); setWorking(true);
    try { const result = await authRequest({ action: "login", email, password }); setPassword(""); onComplete(result.user); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not sign in"); }
    finally { setWorking(false); }
  }

  function create(event: React.FormEvent) {
    event.preventDefault();
    if (!validPassword(password)) { setError("Password must be 8+ characters and include a letter, a number, and a symbol."); return; }
    pendingPassword.current = password;
    setPending({ email, firstName: "", lastName: "", username: "" });
    setPassword(""); move("profile");
  }

  async function verifyCode(event: React.FormEvent) {
    event.preventDefault();
    if (code !== "123456") { setError("That code didn't match. Try again."); return; }
    setWorking(true);
    try {
      const result = await authRequest({action:"demo",provider:"phone",phone,code});
      if (result.user) onComplete(result.user);
      else {setPending({phone,firstName:"",lastName:"",username:""});move("profile");}
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not verify code"); }
    finally { setWorking(false); }
  }

  async function profileContinue(event: React.FormEvent) {
    event.preventDefault();
    if (photoError) return;
    if (!photo) { setPhotoError("A profile photo is required."); return; }
    const candidate = username.trim().toLowerCase();
    if (!firstName.trim() || !lastName.trim() || firstName.trim().length > 60 || lastName.trim().length > 60 || !/^[a-z0-9_]{3,20}$/.test(candidate)) { setError("Enter your name and a username of 3–20 letters, numbers or underscores."); return; }
    setWorking(true);
    try {
      const result = await authRequest({ action: "username", username: candidate });
      if (result.exists) { setError("This username is already taken."); setSuggestions(result.suggestions || []); return; }
      setSuggestions([]);
      setPending({ ...pending!, firstName: firstName.trim(), lastName: lastName.trim(), username: candidate, photo }); move("website");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not check username"); }
    finally { setWorking(false); }
  }

  async function finishWebsite() {
    setWorking(true);
    try {
      const result = await authRequest({ action: "register", ...pending, password: pendingPassword.current || undefined, code: pending?.phone ? code : undefined, theme, font });
      pendingPassword.current = "";
      onComplete(result.user);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not create account"); }
    finally { setWorking(false); }
  }

  async function social(provider: "Google" | "Apple") {
    setWorking(true);
    try { const result = await authRequest({ action: "demo", provider }); onComplete(result.user); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Demo sign-in failed"); }
    finally { setWorking(false); }
  }

  function choosePhoto() {
    if (fileRef.current) { fileRef.current.value = ""; fileRef.current.click(); }
  }
  function upload(file?: File) {
    if (!file) return;
    setPhotoError("");
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setPhotoError("Please use a PNG, JPG or WebP image."); return;
    }
    if (file.size > 5_000_000) {
      setPhotoError("This file is too large. Please use a PNG or JPG under 5 MB."); return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const source = String(reader.result);
      const image = new window.Image();
      image.onload = () => { setDraftPhoto(source); setZoom(100); setCropOpen(true); };
      image.onerror = () => setUploadFailed(true);
      image.src = source;
    };
    reader.onerror = () => setUploadFailed(true);
    reader.readAsDataURL(file);
  }

  function saveCroppedPhoto() {
    const image = new window.Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 256; canvas.height = 256;
      const context = canvas.getContext("2d");
      if (!context) { setCropOpen(false); setUploadFailed(true); return; }
      const side = Math.min(image.width, image.height) / (zoom / 100);
      context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 256, 256);
      setPhoto(canvas.toDataURL("image/jpeg", 0.85));
      setCropOpen(false); setDraftPhoto(""); setPhotoError("");
    };
    image.onerror = () => { setCropOpen(false); setUploadFailed(true); };
    image.src = draftPhoto;
  }

  return (
    <>
      <div className="auth-backdrop" aria-hidden="true" />
      <div className={"auth-card auth-card-" + stage}>
        <button className="auth-close" type="button" onClick={onClose} aria-label="Close sign in"><FigmaIcon name="close" /></button>
        {stage === "entry" || stage === "phone" ? (
          <>
            <div className="auth-top">
              <Image unoptimized width={72} height={72} className="auth-brand" src="/figma/brand-mark.png" alt="" />
              <div className="auth-heading">
                <h1>Welcome to Creators.app</h1>
                <p>Please sign in or sign up below.</p>
              </div>
              <form onSubmit={stage === "entry" ? emailContinue : phoneContinue} className="auth-entry-form" noValidate>
                <div className="auth-label-row">
                  <label htmlFor="auth-identity">{stage === "entry" ? "Email" : "Mobile number"}</label>
                  <button className="auth-toggle" type="button" onClick={() => move(stage === "entry" ? "phone" : "entry")}>
                    {stage === "entry" ? <Image unoptimized width={16} height={16} src="/figma/mobile.svg" alt="" /> : <FigmaIcon name="email" />}
                    {stage === "entry" ? "Use Mobile Number" : "Use Email"}
                  </button>
                </div>
                <input id="auth-identity" aria-invalid={Boolean(error)} maxLength={stage === "entry" ? 254 : 24} autoComplete={stage === "entry" ? "email" : "tel"} inputMode={stage === "entry" ? "email" : "tel"} type={stage === "entry" ? "email" : "tel"} placeholder={stage === "entry" ? "you@email.com" : "+91 00000 00000"} value={stage === "entry" ? email : phone} onChange={(event) => { if (stage === "entry") setEmail(event.target.value); else setPhone(event.target.value); setError(""); }} />
                {error && <p className="field-error" role="alert">{error}</p>}
                <button className="auth-primary" type="submit" disabled={working || (stage === "entry" ? !email : !phone)}>
                  {working ? "Checking…" : stage === "entry" ? "Continue with Email" : "Send Code"}
                </button>
              </form>
            </div>
            {stage === "entry" && <div className="auth-social">
              <button type="button" disabled={working} onClick={() => social("Google")}><Image unoptimized width={20} height={20} src="/figma/google.svg" alt="" /> Sign in with Google</button>
              <button type="button" disabled={working} onClick={() => social("Apple")}><Image unoptimized width={20} height={20} src="/figma/apple.svg" alt="" /> Sign in with Apple</button><small className="demo-auth-note">Google and Apple buttons open a shared demo account.</small>
            </div>}
          </>
        ) : null}

        {(stage === "existing" || stage === "create" || stage === "reset" || stage === "inbox") && (
          <div className="auth-form-pad">
            <button className="auth-back" type="button" onClick={() => move(stage === "inbox" ? "reset" : stage === "reset" ? "existing" : "entry")} aria-label="Back"><BackArrowIcon /></button>
            <div className="auth-chip"><span>{email}</span><button type="button" onClick={() => move("entry")}>Edit</button></div>
            {stage === "existing" && <form onSubmit={login} className="auth-step-form">
              <div><h2>Enter your password</h2><p>Welcome back! Enter your password to continue.</p></div>
              <div className="password-wrap">
                <input aria-label="Password" aria-invalid={Boolean(error)} maxLength={128} autoComplete="current-password" type={showPassword ? "text" : "password"} placeholder="Enter your password" value={password} onChange={(event) => { setPassword(event.target.value); setError(""); }} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}><EyeIcon crossed={showPassword} /></button>
              </div>
              <button className="auth-forgot" type="button" onClick={() => move("reset")}>Forgot password?</button>
              {error && <p className="field-error" role="alert">{error}</p>}
              <button className="auth-primary" type="submit" disabled={!password || working}>{working ? "Checking…" : "Log In"}</button>
            </form>}
            {stage === "create" && <form onSubmit={create} className="auth-step-form">
              <div><h2>Create a password</h2><p>You&apos;re creating a new Creators.app account.</p></div>
              <div className="password-wrap">
                <input aria-label="Create a password" aria-invalid={Boolean(error)} maxLength={128} autoComplete="new-password" type={showPassword ? "text" : "password"} placeholder="Create a password" value={password} onChange={(event) => { setPassword(event.target.value); setError(event.target.value && !validPassword(event.target.value) ? "Password must be 8+ characters and include a letter, a number, and a symbol." : ""); }} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}><EyeIcon crossed={showPassword} /></button>
              </div>
              {!error && <small>Use 8+ characters with a mix of letters, numbers &amp; symbols.</small>}
              {error && <p className="field-error" role="alert">{error}</p>}
              <button className="auth-primary" type="submit" disabled={!validPassword(password) || working}>{working ? "Preparing…" : "Create Account"}</button>
            </form>}
            {stage === "reset" && <div className="auth-step-form">
              <div><h2>Reset your password</h2><p>Preview the reset-email flow for the address above. No real email will be sent.</p></div>
              <button className="auth-primary" type="button" onClick={() => move("inbox")}>Send Reset Link</button>
            </div>}
            {stage === "inbox" && <div className="auth-step-form">
              <div><h2>Check your inbox</h2><p>A reset link would be sent to {email}. Email delivery is not connected in this demo.</p></div>
              <button className="auth-primary" type="button" onClick={() => move("existing")}>Back to Log In</button><p className="auth-resend">Didn&apos;t get it? <button type="button" onClick={() => setToast("Reset link preview refreshed. No email was sent.")}>Resend link</button></p>
            </div>}
          </div>
        )}

        {stage === "otp" && <form onSubmit={verifyCode} className="auth-form-pad auth-step-form">
          <button className="auth-back" type="button" onClick={() => move("phone")} aria-label="Back"><BackArrowIcon /></button>
          <div><h2>Enter verification code</h2><p>Enter the 6-digit demo code for {phone}. No SMS is sent.</p></div>
          <label className={"otp-boxes " + (error ? "has-error" : "")} htmlFor="otp-code"><input id="otp-code" className="otp-real-input" aria-label="Six digit verification code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => { setCode(event.target.value.replace(/\D/g, "")); setError(""); }} />{Array.from({ length: 6 }, (_, index) => <span key={index}>{code[index] || ""}</span>)}</label>
          <p className="auth-resend">Didn&apos;t get a code? <button type="button" disabled={countdown > 0} onClick={() => { setCountdown(30); setToast("Demo verification code: 123456"); }}> {countdown ? "Resend in 00:" + String(countdown).padStart(2, "0") : "Resend code"}</button></p>
          {error && <p className="field-error" role="alert">{error}</p>}
          <button className="auth-primary" type="submit" disabled={code.length !== 6 || working}>{working ? "Verifying…" : "Verify"}</button>
        </form>}

        {stage === "profile" && <form className="profile-form" onSubmit={profileContinue}>
          <h1>Complete your profile</h1>
          <p>This is how fans will see you.</p>
          <button className={"profile-photo " + (photoError ? "photo-required" : "")} type="button" onClick={choosePhoto} aria-label="Upload profile photo">
            {photo ? <Image unoptimized width={90} height={90} src={photo} alt="Your profile preview" /> : <><span><Image unoptimized width={90} height={90} src="/figma/icons/profile.svg" alt="" /></span><b>+</b></>}
          </button>
          {photo && <button className="replace-photo" type="button" onClick={choosePhoto}>Replace Photo</button>}
          {photoError && <p className="photo-error" role="alert">⚠ {photoError}</p>}
          <input ref={fileRef} className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => upload(event.target.files?.[0])} />
          <div className="profile-names">
            <label>First Name<input maxLength={60} autoComplete="given-name" placeholder="First name" value={firstName} onChange={(event) => setFirstName(event.target.value)} /></label>
            <label>Last Name<input maxLength={60} autoComplete="family-name" placeholder="Last name" value={lastName} onChange={(event) => setLastName(event.target.value)} /></label>
          </div>
          <label>Username<input aria-invalid={Boolean(error)} maxLength={20} autoComplete="username" placeholder="Choose a username" value={username} onChange={(event) => { setUsername(event.target.value); setError(""); setSuggestions([]); }} /></label>
          {error && <p className="field-error" role="alert">{error}</p>}{suggestions.length > 0 && <div className="username-suggestions"><small>Try:</small>{suggestions.map(value => <button type="button" key={value} onClick={() => {setUsername(value);setError("");setSuggestions([]);}}>{value}</button>)}</div>}
          <small>creators.app/{username || "username"}</small>
          <button className={"auth-primary " + (photo ? "profile-complete" : "")} type="submit" disabled={!firstName.trim() || !lastName.trim() || !username.trim() || Boolean(photoError) || working}>{working?"Checking…":"Continue"}</button>
        </form>}

        {stage === "website" && <div className="website-step">
          <header><h1>Here&apos;s your website</h1><p>Preview and customize the look — you can always change this later.</p></header>
          <div className="website-grid">
            <div className="website-preview" style={{ fontFamily: `var(--font-${font.toLowerCase().replaceAll(" ","-")}, var(--font-geist-sans)), sans-serif` }}>
              <div className="preview-browser"><span>● ● ●</span><b>creators.app/{pending?.username}</b></div>
              <nav>Home　 Exclusive <span>Log In　 <b style={{ background: theme }}>Join</b></span></nav>
              <div className="preview-content">
                <aside><div className="preview-hero" /><div className="preview-avatar"><Image unoptimized width={58} height={58} src={photo || "/figma/website-avatar.jpeg"} alt="" /></div><h3>{pending?.firstName} {pending?.lastName}</h3><p>Welcome to my creator space.</p><button style={{ background: theme }}>Send Enquiry</button></aside>
                <section><div className="preview-tabs">All　 Members Only　 Public</div><div className="preview-post"><div /><div /><div /><div>+3</div></div><p>Sunday market haul — a few of my favourite things this week.</p><p>Recent updates from {pending?.firstName}</p><div className="preview-post small"><div /><div /><div /></div></section>
                <aside><div className="preview-event" style={{ background: theme }}>UPCOMING EVENT<br /><strong>Live Q&amp;A</strong></div><h4>Subscriptions</h4><div className="preview-subscription">Community<br /><strong>₹199</strong>/mo <span style={{background:theme}}>Subscribe</span></div><div className="preview-subscription">Inner Circle<br /><strong>₹599</strong>/mo <span style={{background:theme}}>Subscribe</span></div></aside>
              </div>
            </div>
            <div className="website-side"><div className="website-options"><h2>Make it yours</h2><p>Pick a look for your site. You can change this anytime.</p><label>Color</label><div className="color-row">{[["Purple","#5932ff"],["Charcoal","#090909"],["Orange","#ff4d00"],["Red","#ef2028"]].map(([name,value]) => <button key={name} className={theme === value ? "selected" : ""} type="button" onClick={() => setTheme(value)}><span style={{ background: value }} />{name}</button>)}</div><label>Font</label><div className="font-list">{["Geist","Figtree","DM Sans","Urbanist"].map((value) => <button className={font === value ? "selected" : ""} key={value} type="button" onClick={() => setFont(value)}><span>Aa</span>{value}</button>)}</div></div><div className="website-benefits"><p><FigmaIcon name="video" /> Post exclusive content for your subscribers</p><p><FigmaIcon name="wallet" /> Sell memberships &amp; one-off unlocks</p><p><FigmaIcon name="globe" /> Replace every other bio link with this one</p></div></div>
          </div>
          {error && <p className="field-error" role="alert">{error}</p>}<div className="website-actions"><button className="website-complete" type="button" disabled={working} onClick={finishWebsite}>Complete Building the Website</button><button type="button" disabled={working} onClick={finishWebsite}>Skip to Dashboard</button></div>
        </div>}
      </div>
      {cropOpen && <div className="crop-overlay" role="dialog" aria-modal="true" aria-label="Crop photo"><div className="crop-dialog"><h2>Crop your photo</h2><p>For best results, use a PNG or JPG image at least 300 × 300px.</p><div className="crop-preview"><Image unoptimized width={384} height={384} src={draftPhoto} alt="Photo to crop" style={{ transform: "scale(" + zoom / 100 + ")" }} /><div className="crop-circle" /></div><label>Zoom <input type="range" min="100" max="180" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /></label><div><button type="button" onClick={() => { setCropOpen(false); setDraftPhoto(""); }}>Cancel</button><button type="button" onClick={saveCroppedPhoto}>Save Photo</button></div></div></div>}
      {uploadFailed && <div className="crop-overlay" role="dialog" aria-modal="true" aria-label="Upload failed"><div className="crop-dialog"><h2>Upload failed</h2><p>Check your image and try again.</p><div className="upload-failed-preview"><span>⚠</span><strong>Upload failed</strong></div><div><button type="button" onClick={() => setUploadFailed(false)}>Cancel</button><button type="button" onClick={() => {setUploadFailed(false); choosePhoto();}}>Try Again</button></div></div></div>}
      {toast && <div className="app-toast" role="status">{toast}</div>}
    </>
  );
}





