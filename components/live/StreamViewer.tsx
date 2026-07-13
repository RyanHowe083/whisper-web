"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Client } from "@stomp/stompjs";
import { getLiveConnectHeaders } from "@/lib/live-connect-headers";

function getWsUrl(): string {
  if (typeof window === "undefined") return "ws://localhost:3000/ws-native";
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}/ws-native`;
}

const ICE_SERVERS = [{ urls: "stun:stun.l.google.com:19302" }];

function makeStompClient(): Client {
  return new Client({
    brokerURL: getWsUrl(),
    connectHeaders: getLiveConnectHeaders(),
    reconnectDelay: 3000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
  });
}

interface Props {
  sessionId: string;
}

interface SignalingMessage {
  type: string;
  sessionId: string;
  fromId: string;
  toId: string | null;
  payload: string;
}

export default function StreamViewer({ sessionId }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const stompRef = useRef<Client | null>(null);
  const viewerIdRef = useRef<string>(crypto.randomUUID());

  const [connected, setConnected] = useState(false);
  const [hasStream, setHasStream] = useState(false);
  const [status, setStatus] = useState("Connecting to stream server…");
  const [error, setError] = useState<string | null>(null);

  const sendSignal = useCallback((msg: SignalingMessage) => {
    if (stompRef.current?.connected) {
      stompRef.current.publish({
        destination: `/app/live/${sessionId}/signal`,
        body: JSON.stringify(msg),
      });
    }
  }, [sessionId]);

  useEffect(() => {
    const viewerId = viewerIdRef.current;

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    pcRef.current = pc;

    pc.ontrack = (e) => {
      if (videoRef.current && e.streams[0]) {
        videoRef.current.srcObject = e.streams[0];
        setHasStream(true);
        setStatus("Live");
      }
    };

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        sendSignal({
          type: "ICE_CANDIDATE",
          sessionId,
          fromId: viewerId,
          toId: null,
          payload: JSON.stringify(e.candidate),
        });
      }
    };

    const stomp = makeStompClient();

    stomp.onConnect = () => {
      setConnected(true);
      setStatus("Connected — waiting for creator's camera");
      setError(null);

      stomp.subscribe(`/topic/live/${sessionId}/signals`, async (frame) => {
        const msg: SignalingMessage = JSON.parse(frame.body);

        if (msg.type === "OFFER" && msg.toId === viewerId) {
          try {
            await pc.setRemoteDescription(new RTCSessionDescription(JSON.parse(msg.payload)));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            sendSignal({
              type: "ANSWER",
              sessionId,
              fromId: viewerId,
              toId: msg.fromId,
              payload: JSON.stringify(answer),
            });
          } catch (err) {
            console.error("[StreamViewer] OFFER handling error", err);
          }
        }

        if (msg.type === "ICE_CANDIDATE" && msg.toId === viewerId) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(JSON.parse(msg.payload)));
          } catch {}
        }
      });

      sendSignal({
        type: "VIEWER_JOINED",
        sessionId,
        fromId: viewerId,
        toId: null,
        payload: "",
      });
    };

    stomp.onStompError = (frame) => {
      setError(`Stream server error: ${frame.headers?.message ?? "unknown"}`);
      setStatus("Error");
    };

    stomp.onWebSocketError = (evt) => {
      setStatus("Reconnecting…");
      console.error("[StreamViewer] WebSocket error", evt);
    };

    stomp.onDisconnect = () => {
      setConnected(false);
      setStatus("Reconnecting…");
    };

    stomp.activate();
    stompRef.current = stomp;

    return () => {
      pc.close();
      stomp.deactivate();
    };
  }, [sessionId, sendSignal]);

  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ position: "relative", background: "#000", borderRadius: "var(--radius)", overflow: "hidden", aspectRatio: "16/9", maxWidth: 720, width: "100%" }}>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          style={{ width: "100%", height: "100%", objectFit: "contain", display: hasStream ? "block" : "none" }}
        />
        {!hasStream && (
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column" as const, alignItems: "center", justifyContent: "center", gap: 12, padding: 20 }}>
            <div style={{ width: 36, height: 36, border: "3px solid rgba(255,255,255,.15)", borderTopColor: "#fff", borderRadius: "50%" }} />
            <div style={{ fontSize: 14, color: "#ccc", fontWeight: 600, textAlign: "center" as const }}>{status}</div>
            {!connected && (
              <div style={{ fontSize: 11, color: "#888", textAlign: "center" as const, maxWidth: 260 }}>
                Make sure the backend server is running
              </div>
            )}
          </div>
        )}
        {hasStream && (
          <div style={{ position: "absolute", top: 10, left: 10, display: "flex", alignItems: "center", gap: 6, background: "rgba(0,0,0,.65)", borderRadius: "var(--radius-pill)", padding: "4px 10px", fontSize: 12, color: "#fff", fontWeight: 600 }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#22c55e", display: "inline-block" }} />
            LIVE
          </div>
        )}
      </div>
      {error && (
        <div style={{ marginTop: 10, padding: "10px 14px", background: "var(--danger-soft)", border: "1px solid var(--danger-border)", borderRadius: "var(--radius-sm)", fontSize: 13, color: "var(--danger)" }}>
          {error}
        </div>
      )}
    </div>
  );
}
