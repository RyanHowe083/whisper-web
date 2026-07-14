"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, CameraOff, LockKeyhole, Mic, MicOff, Radio, RefreshCw, ShieldCheck } from "lucide-react";
import { apiClient, ApiError } from "@/lib/api/client";
import type { CreatorProfileResponse, LiveSessionResponse } from "@/lib/types/api";
import { getAuthState } from "@/lib/identity/auth";
import { getDevIdentity } from "@/lib/identity/dev-identity";

type PermissionState = "checking" | "ready" | "denied" | "missing" | "unavailable";

export interface LiveDevicePreferences {
  cameraId: string;
  microphoneId: string;
  cameraEnabled: boolean;
  microphoneEnabled: boolean;
}

export const livePreferencesKey = (sessionId: string) => `whisper_live_devices_${sessionId}`;

export default function LiveSetupPage() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const submittingRef = useRef(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [cameraId, setCameraId] = useState("");
  const [microphoneId, setMicrophoneId] = useState("");
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [microphoneEnabled, setMicrophoneEnabled] = useState(true);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [microphones, setMicrophones] = useState<MediaDeviceInfo[]>([]);
  const [permission, setPermission] = useState<PermissionState>("checking");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [anonymousQuestionsAllowed, setAnonymousQuestionsAllowed] = useState(true);
  const [questionSlowModeSeconds, setQuestionSlowModeSeconds] = useState(10);

  const stopPreview = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const startPreview = useCallback(async () => {
    stopPreview();
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setPermission("unavailable");
      setError(typeof MediaRecorder === "undefined" ? "This browser cannot create a persistent live recording." : "Camera and microphone access is unavailable in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: cameraEnabled ? { deviceId: cameraId ? { exact: cameraId } : undefined } : false,
        audio: microphoneEnabled ? { deviceId: microphoneId ? { exact: microphoneId } : undefined } : false,
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      const devices = await navigator.mediaDevices.enumerateDevices();
      const nextCameras = devices.filter((device) => device.kind === "videoinput");
      const nextMicrophones = devices.filter((device) => device.kind === "audioinput");
      setCameras(nextCameras);
      setMicrophones(nextMicrophones);
      setCameraId((current) => current || nextCameras[0]?.deviceId || "");
      setMicrophoneId((current) => current || nextMicrophones[0]?.deviceId || "");
      setPermission(cameraEnabled && nextCameras.length === 0 || microphoneEnabled && nextMicrophones.length === 0 ? "missing" : "ready");
    } catch (caught) {
      const name = caught instanceof DOMException ? caught.name : "";
      setPermission(name === "NotAllowedError" ? "denied" : name === "NotFoundError" ? "missing" : "unavailable");
      setError(name === "NotAllowedError" ? "Camera or microphone access is blocked. Allow access in your browser settings, then retry." : "The selected camera or microphone could not be started.");
    }
  }, [cameraEnabled, cameraId, microphoneEnabled, microphoneId, stopPreview]);

  useEffect(() => {
    const auth = getAuthState();
    const devIdentity = getDevIdentity();
    if (!auth.creatorId && !devIdentity.creatorId) {
      router.replace(auth.userId ? "/onboarding/creator" : "/login?reason=session-required&returnTo=/creator/live");
      return;
    }
    let active = true;
    void apiClient.get<CreatorProfileResponse>("/api/creator/profile").then(() => {
      if (active) void startPreview();
    }).catch((caught) => {
      if (!active) return;
      if (caught instanceof ApiError && caught.status === 401) {
        router.replace("/login?reason=session-required&returnTo=/creator/live");
        return;
      }
      setError(caught instanceof ApiError ? caught.message : "Your creator profile could not be verified.");
      setPermission("unavailable");
    });
    return () => { active = false; stopPreview(); };
  }, [router, startPreview, stopPreview]);

  const canSubmit = title.trim().length > 0 && permission === "ready" && !submitting && (cameraEnabled || microphoneEnabled);

  const createSession = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError("");
    try {
      const session = await apiClient.post<LiveSessionResponse>("/api/creator/live", {
        title: title.trim(),
        description: description.trim() || null,
        externalStreamUrl: null,
        recordingEnabled: true,
        anonymousQuestionsAllowed,
        questionSlowModeSeconds,
      });
      const preferences: LiveDevicePreferences = { cameraId, microphoneId, cameraEnabled, microphoneEnabled };
      sessionStorage.setItem(livePreferencesKey(session.id), JSON.stringify(preferences));
      stopPreview();
      router.push(`/live/${encodeURIComponent(session.id)}/studio`);
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        stopPreview();
        router.replace("/login?reason=session-expired&returnTo=/creator/live");
        return;
      }
      setError(caught instanceof ApiError ? caught.message : "The live session could not be created. Try again.");
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <main className="live-setup-page">
      <header className="live-setup-heading">
        <div><span className="eyebrow">Creator broadcast</span><h1>Set up your live stream</h1><p>Check your camera and microphone before entering the studio.</p></div>
        <button type="button" className="btn btn-ghost" onClick={() => router.push("/")}>Cancel</button>
      </header>
      <form className="live-setup-grid" onSubmit={createSession}>
        <section className="live-setup-preview card">
          <div className="setup-video-frame">
            <video ref={videoRef} autoPlay muted playsInline className={cameraEnabled && permission === "ready" ? "" : "hidden-preview"} />
            {(!cameraEnabled || permission !== "ready") && <div className="camera-off-card"><CameraOff /><strong>{cameraEnabled ? "Camera unavailable" : "Camera is off"}</strong><span>Your stream can continue with audio only.</span></div>}
            <span className="setup-preview-label">Preview</span>
            {!microphoneEnabled && <span className="setup-muted-label"><MicOff /> Microphone off</span>}
          </div>
          <div className={`permission-status ${permission}`} role="status">
            <ShieldCheck />
            <span><strong>{permission === "ready" ? "Devices ready" : permission === "checking" ? "Checking devices" : permission === "denied" ? "Permission denied" : permission === "missing" ? "Device missing" : "Media unavailable"}</strong><small>{permission === "ready" ? "Your preview is local until you start the broadcast." : error || "Review your browser media settings and retry."}</small></span>
            {permission !== "ready" && <button type="button" className="btn btn-secondary btn-sm" onClick={() => void startPreview()}><RefreshCw /> Retry</button>}
          </div>
        </section>
        <section className="live-setup-form card">
          <div><label className="field-label" htmlFor="live-title">Stream title</label><input id="live-title" className="field-input" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} placeholder="What are you sharing tonight?" required /></div>
          <div><label className="field-label" htmlFor="live-description">Description</label><textarea id="live-description" className="field-textarea" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={1000} rows={3} placeholder="Give viewers a little context." /></div>
          <fieldset className="device-fieldset"><legend>Devices</legend>
            <label className="device-row"><span><Camera /><strong>Camera</strong></span><button type="button" className={`media-toggle ${cameraEnabled ? "active" : ""}`} onClick={() => setCameraEnabled((value) => !value)} aria-pressed={cameraEnabled}>{cameraEnabled ? "On" : "Off"}</button></label>
            <select className="field-input" value={cameraId} onChange={(event) => setCameraId(event.target.value)} disabled={!cameraEnabled || cameras.length === 0} aria-label="Camera">{cameras.map((device, index) => <option key={device.deviceId} value={device.deviceId}>{device.label || `Camera ${index + 1}`}</option>)}</select>
            <label className="device-row"><span><Mic /><strong>Microphone</strong></span><button type="button" className={`media-toggle ${microphoneEnabled ? "active" : ""}`} onClick={() => setMicrophoneEnabled((value) => !value)} aria-pressed={microphoneEnabled}>{microphoneEnabled ? "On" : "Off"}</button></label>
            <select className="field-input" value={microphoneId} onChange={(event) => setMicrophoneId(event.target.value)} disabled={!microphoneEnabled || microphones.length === 0} aria-label="Microphone">{microphones.map((device, index) => <option key={device.deviceId} value={device.deviceId}>{device.label || `Microphone ${index + 1}`}</option>)}</select>
          </fieldset>
          <fieldset className="device-fieldset"><legend>Private question controls</legend>
            <label className="device-row"><span><LockKeyhole /><strong>Anonymous questions</strong></span><button type="button" className={`media-toggle ${anonymousQuestionsAllowed ? "active" : ""}`} onClick={() => setAnonymousQuestionsAllowed((value) => !value)} aria-pressed={anonymousQuestionsAllowed}>{anonymousQuestionsAllowed ? "Allowed" : "Off"}</button></label>
            <div><label className="field-label" htmlFor="question-slow-mode">Question slow mode</label><select id="question-slow-mode" className="field-input" value={questionSlowModeSeconds} onChange={(event) => setQuestionSlowModeSeconds(Number(event.target.value))}><option value={0}>Off</option><option value={10}>10 seconds</option><option value={30}>30 seconds</option><option value={60}>1 minute</option><option value={120}>2 minutes</option></select></div>
          </fieldset>
          <div className="live-privacy-note"><ShieldCheck /><span><strong>This stream will be recorded</strong><small>The recording is stored privately until you save it as a post or publish a clip. Live replies remain creator-only unless the sender explicitly allows a Public Answer.</small></span></div>
          {error && <div className="live-form-error" role="alert">{error}</div>}
          <button className="btn btn-primary live-submit" type="submit" disabled={!canSubmit}>{submitting ? <><RefreshCw className="spin" /> Creating session</> : <><Radio /> Enter live studio</>}</button>
        </section>
      </form>
    </main>
  );
}
