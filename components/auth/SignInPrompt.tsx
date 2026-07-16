"use client";

import Link from "next/link";
import { LockKeyhole, X } from "lucide-react";

interface Props {
  action?: string;
  close: () => void;
}

export default function SignInPrompt({ action = "join the conversation", close }: Props) {
  return <div className="modal-backdrop auth-prompt-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
    <section className="modal auth-prompt" role="dialog" aria-modal="true" aria-labelledby="auth-prompt-title">
      <button className="icon-button auth-prompt-close" type="button" onClick={close} aria-label="Close"><X /></button>
      <span className="auth-prompt-icon"><LockKeyhole /></span>
      <span className="eyebrow">Keep your place</span>
      <h2 id="auth-prompt-title">Sign in to {action}</h2>
      <p>Browse freely, then sign in when you’re ready to create, follow, reply, or save something.</p>
      <div><Link className="gradient-cta" href="/login">Sign in</Link><Link className="secondary-cta" href="/register">Create account</Link></div>
    </section>
  </div>;
}
