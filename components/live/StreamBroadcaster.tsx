"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Client } from "@stomp/stompjs";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";
const ICE_SERVERS = [{ urls: "stun:stun.l.google.com:19302" }];

interface Props {
  sessionId: string;
  creatorId: string;
}

interface SignalingMessage {
  type: string;
  sessionId: string;
  fromId: string;
  toId: string | null;
  payload: string;
}

type PermState = "checking" | "granted" | "prompt" | "denied" | "unavailable";

export default function StreamBroadcaster({ sessionId, creatorId }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const stompRef = useRef<Client | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const startedRef = useRef(false);

  const [cameraOn, setCameraOn] = useState(false);
  const [starting, setStarting] = useState(false);
  const [viewerCount, setViewerCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [permState, setPermState] = useState<PermState>("checking");

  useEffect(() => {
    if (!navigator.mediaDevices?.getUserMedia) { setPermState("unavailable"); return; }
    navigator.permissions.query({ name: "camera" as PermissionName })
      .then((s) => { setPermState(s.state as PermState); s.onchange = () => setPermState(s.state as PermState); })
      .catch(() => setPermState("prompt"));
  }, []);

  const sendSignal = useCallback((msg: SignalingMessage) => {
    stompRef.current?.publish({
      destination: `/app/live/${sessionId}/signal`,
      body: JSON.stringify(msg),
    });
  }, [sessionId]);

  const createPeerForViewer = useCallback((viewerId: string, stream: MediaStream) => {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    peersRef.current.set(viewerId, pc);
    stream.getTracks().forEach((t) => pc.addTrack(t, stream));
    pc.onicecandidate = (e) => {
      if (e.candidate) {
        sendSignal({ type: "ICE_CANDIDATE", sessionId, fromId: creatorId, toId: viewerId, payload: JSON.stringify(e.candidate) });
      }
    };
    pc.createOffer()
      .then((offer) => pc.setLocalDescription(offer).then(() => offer))
      .then((offer) => {
        sendSignal({ type: "OFFER", sessionId, fromId: creatorId, toId: viewerId, payload: JSON.stringify(offer) });
      });
  }, [sessionId, creatorId, sendSignal]);

  const stopCamera = useCallback(() => {
    startedRef.current = false;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    peersRef.current.forEach((pc) => pc.close());
    peersRef.current.clear();
    stompRef.current?.deactivate();
    stompRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
    setViewerCount(0);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const startCamera = async () => {
    if (startedRef.current || starting) return;
    startedRef.current = true;
    setStarting(true);
    setError(null);
    setErrorDetail(null);

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    } catch (err: unknown) {
      startedRef.current = false;
      setStarting(false);
      const name = (err as { name?: string }).name ?? "Unknown";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setPermState("denied");
        setError("Camera permission blocked.");
        setErrorDetail("Click the 🔒 lock icon in the address bar → set Camera to Allow → reload the page.");
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setError("No camera or microphone found.");
        setErrorDetail("Connect a webcam and microphone and try again.");
      } else if (name === "NotReadableError" || name === "TrackStartError") {
        setError("Camera is in use by another app.");
        setErrorDetail("Close other apps using your camera (Zoom, Teams, OBS…) then try again.");
      } else {
        setError(`Camera error: ${name}`);
        setErrorDetail(String(err));
      }
      return;
    }

    streamRef.current = stream;
    if (videoRef.current) videoRef.current.srcObject = stream;
    setPermState("granted");

    const stomp = new Client({
      brokerURL: BASE_URL.replace(/^http/, "ws") + "/ws-native",
      reconnectDelay: 3000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        stomp.subscribe(`/topic/live/${sessionId}/signals`, (frame) => {
          const msg: SignalingMessage = JSON.parse(frame.body);
          if (msg.type === "VIEWER_JOINED") {
            setViewerCount((c) => c + 1);
            createPeerForViewer(msg.fromId, stream);
          }
          if (msg.type === "ANSWER" && msg.toId === creatorId) {
            const pc = peersRef.current.get(msg.fromId);
            if (pc) pc.setRemoteDescription(new RTCSessionDescription(JSON.parse(msg.payload)));
          }
          if (msg.type === "ICE_CANDIDATE" && msg.toId === creatorId) {
            const pc = peersRef.current.get(msg.fromId);
            if (pc) pc.addIceCandidate(new RTCIceCandidate(JSON.parse(msg.payload)));
          }
        });
        sendSignal({ type: "HOST_READY", sessionId, fromId: creatorId, toId: null, payload: "" });
      },
    });

    stomp.activate();
    stompRef.current = stomp;
    setCameraOn(true);
    setStarting(false);
  };

  if (permState === "unavailable") {
    return (
      <div style={{ padding: "20px 24px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius)" }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: "var(--danger)", marginBottom: 6 }}>Camera not available</div>
        <div style={{ fontSize: 13, color: "var(--slate)" }}>Access this app via <code>localhost</code> or <code>https://</code>.</div>
      </div>
    );
  }

  if (permState === "denied") {
    return (
      <div style={{ padding: "20px 24px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius)" }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: "var(--danger)", marginBottom: 8 }}>📵 Camera access blocked</div>
        <ol style={{ margin: "0 0 12px", paddingLeft: 20, fontSize: 13, color: "var(--slate)", lineHeight: 2 }}>
          <li>Click the <strong>🔒 lock icon</strong> in your browser address bar</li>
          <li>Set <strong>Camera</strong> and <strong>Microphone</strong> to <strong>Allow</strong></li>
          <li>Reload the page, then click Start Camera</li>
        </ol>
        <button onClick={() => window.location.reload()} className="btn btn-secondary btn-sm">🔄 Reload Page</button>
      </div>
    );
  }

  return (
    <div>
      <div style={{ position: "relative", background: "#111", borderRadius: "var(--radius)", overflow: "hidden", aspectRatio: "16/9", width: "100%" }}>
        <video ref={videoRef} autoPlay muted playsInline
          style={{ width: "100%", height: "100%", objectFit: "cover", display: cameraOn ? "block" : "none" }} />
        {!cameraOn && (
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column" as const, alignItems: "center", justifyContent: "center", gap: 12 }}>
            {starting ? (
              <>
                <div style={{ width: 36, height: 36, border: "3px solid rgba(255,255,255,.15)", borderTopColor: "#fff", borderRadius: "50%" }} />
                <div style={{ fontSize: 13, color: "#ccc" }}>Requesting camera access…</div>
                <div style={{ fontSize: 11, color: "#999", maxWidth: 240, textAlign: "center" as const }}>Click <strong style={{ color: "#fff" }}>Allow</strong> in the browser permission prompt</div>
              </>
            ) : (
              <>
                <div style={{ fontSize: 48 }}>📹</div>
                <div style={{ fontSize: 14, color: "#ccc", fontWeight: 600 }}>Camera off</div>
                <div style={{ fontSize: 12, color: "#888" }}>Click Start Camera below</div>
              </>
            )}
          </div>
        )}
        {cameraOn && (
          <div style={{ position: "absolute", top: 10, right: 10, display: "flex", alignItems: "center", gap: 6, background: "rgba(0,0,0,.7)", borderRadius: "var(--radius-pill)", padding: "5px 12px", fontSize: 12, color: "#fff", fontWeight: 600 }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#22c55e", display: "inline-block" }} />
            {viewerCount} watching
          </div>
        )}
      </div>

      {error && (
        <div style={{ marginTop: 10, padding: "12px 16px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius-sm)" }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--danger)", marginBottom: errorDetail ? 4 : 0 }}>{error}</div>
          {errorDetail && <div style={{ fontSize: 12, color: "var(--slate)", lineHeight: 1.6 }}>{errorDetail}</div>}
        </div>
      )}

      <div style={{ marginTop: 12, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" as const }}>
        {!cameraOn ? (
          <button onClick={startCamera} disabled={starting || permState === "checking"} className="btn btn-primary" style={{ minWidth: 160 }}>
            {starting ? "⏳ Waiting for permission…" : "📹 Start Camera"}
          </button>
        ) : (
          <button onClick={stopCamera} className="btn btn-danger btn-sm">⏹ Stop Camera</button>
        )}
        {cameraOn && <span style={{ fontSize: 12, color: "var(--success)", fontWeight: 600 }}>● Live — broadcasting to fans</span>}
      </div>

      {!cameraOn && !starting && !error && permState === "prompt" && (
        <p style={{ margin: "8px 0 0", fontSize: 12, color: "var(--muted)", lineHeight: 1.6 }}>
          When prompted, click <strong>Allow</strong> to grant camera and microphone access.
        </p>
      )}
    </div>
  );
}
