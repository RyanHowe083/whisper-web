import Link from "next/link";
import { Sparkles } from "lucide-react";

interface Props {
  title: string;
  body: string;
}

export default function GuestState({ title, body }: Props) {
  return <section className="guest-state panel"><span><Sparkles /></span><p className="eyebrow">Whisper</p><h2>{title}</h2><p>{body}</p><div><Link className="gradient-cta" href="/login">Sign in</Link><Link className="secondary-cta" href="/register">Create account</Link></div></section>;
}
