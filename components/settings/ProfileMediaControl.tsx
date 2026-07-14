"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import { ImageMedia } from "@/components/media/MediaRenderer";

export default function ProfileMediaControl({ label, description, value, shape, onFile, onRemove }: { label: string; description: string; value?: string | null; shape: "avatar" | "cover"; onFile: (file: File) => void; onRemove: () => void }) {
  return <div className={`profile-media-control ${shape}`}><div className="profile-media-preview">{value ? <ImageMedia src={value} alt={`${label} preview`} fallbackLabel={`${label} unavailable`} /> : <div className="profile-media-empty"><ImagePlus /><span>Add {label.toLowerCase()}</span></div>}</div><div><strong>{label}</strong><small>{description}</small><div className="profile-media-actions"><label className="btn btn-secondary btn-sm"><ImagePlus />Choose image<input className="sr-only" type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file) onFile(file); event.target.value = ""; }} /></label>{value && <button className="btn btn-ghost btn-sm" type="button" onClick={onRemove}><Trash2 />Remove</button>}</div></div></div>;
}
