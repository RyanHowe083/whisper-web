"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Client } from "@stomp/stompjs";
import { Camera, CameraOff, Mic, MicOff, MonitorUp, RefreshCw, Settings, SwitchCamera } from "lucide-react";
import AvatarDisplay from "@/components/AvatarDisplay";
import type { LiveDevicePreferences } from "@/components/live/LiveSetupPage";
import { getLiveConnectHeaders } from "@/lib/live-connect-headers";

type ConnectionHealth = "Excellent" | "Good" | "Unstable" | "Reconnecting" | "Offline";

interface SignalingMessage {
  type: string;
  sessionId: string;
  fromId: string;
  toId: string | null;
  payload: string;
}

interface Props {
  sessionId: string;
  creatorId: string;
  creatorName: string;
  avatarUrl: string | null;
  preferences: LiveDevicePreferences;
  onHealthChange: (health: ConnectionHealth) => void;
  onEvent: (message: string) => void;
  recordingEnabled: boolean;
}

export interface RecordedLiveMedia {
  blob: Blob;
  durationSeconds: number;
  mimeType: string;
}

export interface BroadcasterMediaHandle {
  stopAndGetRecording: () => Promise<RecordedLiveMedia | null>;
  stopBroadcast: () => void;
}

function websocketUrl() {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws-native`;
}

const BroadcasterMedia = forwardRef<BroadcasterMediaHandle, Props>(function BroadcasterMedia(
  { sessionId, creatorId, creatorName, avatarUrl, preferences, onHealthChange, onEvent, recordingEnabled },
  ref,
) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const stompRef = useRef<Client | null>(null);
  const peersRef = useRef(new Map<string, RTCPeerConnection>());
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const recordingStartedAtRef = useRef(0);
  const [cameraOn, setCameraOn] = useState(preferences.cameraEnabled);
  const [microphoneOn, setMicrophoneOn] = useState(preferences.microphoneEnabled);
  const [screenSharing, setScreenSharing] = useState(false);
  const [starting, setStarting] = useState(true);
  const [error, setError] = useState("");
  const [showDevices, setShowDevices] = useState(false);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [microphones, setMicrophones] = useState<MediaDeviceInfo[]>([]);
  const [cameraId, setCameraId] = useState(preferences.cameraId);
  const [microphoneId, setMicrophoneId] = useState(preferences.microphoneId);
  const [videoSettings, setVideoSettings] = useState<MediaTrackSettings>({});

  const publish = useCallback((message: SignalingMessage) => {
    stompRef.current?.publish({ destination: `/app/live/${sessionId}/signal`, body: JSON.stringify(message) });
  }, [sessionId]);

  const startRecorder = useCallback((stream: MediaStream) => {
    if (!recordingEnabled) return;
    if (typeof MediaRecorder === "undefined") {
      throw new Error("This browser cannot record a live stream.");
    }
    const mimeType = ["video/webm;codecs=vp8,opus", "video/webm", "video/mp4"]
      .find((candidate) => MediaRecorder.isTypeSupported(candidate));
    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    recordingChunksRef.current = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) recordingChunksRef.current.push(event.data);
    };
    recorder.start(1000);
    recorderRef.current = recorder;
    recordingStartedAtRef.current = performance.now();
    onEvent("Protected recording started");
  }, [onEvent, recordingEnabled]);

  const stopAndGetRecording = useCallback(async (): Promise<RecordedLiveMedia | null> => {
    if (!recordingEnabled) return null;
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") {
      throw new Error("The browser recording is unavailable.");
    }
    return new Promise<RecordedLiveMedia>((resolve, reject) => {
      const failed = () => reject(new Error("The browser could not finalize the recording."));
      recorder.addEventListener("error", failed, { once: true });
      recorder.addEventListener("stop", () => {
        recorder.removeEventListener("error", failed);
        const mimeType = recorder.mimeType.split(";")[0] || "video/webm";
        const blob = new Blob(recordingChunksRef.current, { type: mimeType });
        if (blob.size === 0) {
          reject(new Error("The finalized recording was empty."));
          return;
        }
        resolve({
          blob,
          mimeType,
          durationSeconds: Math.max(1, Math.round((performance.now() - recordingStartedAtRef.current) / 1000)),
        });
      }, { once: true });
      recorder.requestData();
      recorder.stop();
    });
  }, [recordingEnabled]);

  const connectViewer = useCallback((viewerId: string, stream: MediaStream) => {
    peersRef.current.get(viewerId)?.close();
    const peer = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
    peersRef.current.set(viewerId, peer);
    stream.getTracks().forEach((track) => peer.addTrack(track, stream));
    peer.onicecandidate = (event) => {
      if (event.candidate) publish({ type: "ICE_CANDIDATE", sessionId, fromId: creatorId, toId: viewerId, payload: JSON.stringify(event.candidate) });
    };
    peer.onconnectionstatechange = () => {
      if (peer.connectionState === "failed") onHealthChange("Unstable");
      if (peer.connectionState === "connected") onHealthChange("Excellent");
    };
    void peer.createOffer().then(async (offer) => {
      await peer.setLocalDescription(offer);
      publish({ type: "OFFER", sessionId, fromId: creatorId, toId: viewerId, payload: JSON.stringify(offer) });
    });
  }, [creatorId, onHealthChange, publish, sessionId]);

  const stop = useCallback(() => {
    if (recorderRef.current?.state !== "inactive") recorderRef.current?.stop();
    recorderRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    peersRef.current.forEach((peer) => peer.close());
    peersRef.current.clear();
    void stompRef.current?.deactivate();
    stompRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useImperativeHandle(ref, () => ({ stopAndGetRecording, stopBroadcast: stop }), [stop, stopAndGetRecording]);

  const start = useCallback(async () => {
    stop();
    setStarting(true);
    setError("");
    onHealthChange("Reconnecting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: preferences.cameraEnabled ? { deviceId: preferences.cameraId ? { exact: preferences.cameraId } : undefined } : false,
        audio: preferences.microphoneEnabled ? { deviceId: preferences.microphoneId ? { exact: preferences.microphoneId } : undefined } : false,
      });
      streamRef.current = stream;
      stream.getVideoTracks().forEach((track) => { track.enabled = preferences.cameraEnabled; setVideoSettings(track.getSettings()); });
      stream.getAudioTracks().forEach((track) => { track.enabled = preferences.microphoneEnabled; });
      if (videoRef.current) videoRef.current.srcObject = stream;
      startRecorder(stream);
      const devices = await navigator.mediaDevices.enumerateDevices();
      setCameras(devices.filter((device) => device.kind === "videoinput"));
      setMicrophones(devices.filter((device) => device.kind === "audioinput"));

      const stomp = new Client({
        brokerURL: websocketUrl(),
        connectHeaders: getLiveConnectHeaders(),
        reconnectDelay: 3000,
        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,
        onConnect: () => {
          onHealthChange("Excellent");
          onEvent("Broadcast connection established");
          stomp.subscribe(`/topic/live/${sessionId}/signals`, (frame) => {
            const message: SignalingMessage = JSON.parse(frame.body);
            if (message.type === "VIEWER_JOINED") connectViewer(message.fromId, stream);
            if (message.type === "ANSWER" && message.toId === creatorId) void peersRef.current.get(message.fromId)?.setRemoteDescription(new RTCSessionDescription(JSON.parse(message.payload)));
            if (message.type === "ICE_CANDIDATE" && message.toId === creatorId) void peersRef.current.get(message.fromId)?.addIceCandidate(new RTCIceCandidate(JSON.parse(message.payload)));
          });
          publish({ type: "HOST_READY", sessionId, fromId: creatorId, toId: null, payload: "" });
        },
        onWebSocketClose: () => onHealthChange("Reconnecting"),
        onStompError: () => onHealthChange("Unstable"),
      });
      stomp.activate();
      stompRef.current = stomp;
    } catch (caught) {
      const name = caught instanceof DOMException ? caught.name : "";
      setError(name === "NotAllowedError" ? "Camera or microphone permission is blocked. Allow access in the browser, then retry." : "Your media devices could not be started.");
      onHealthChange("Offline");
    } finally {
      setStarting(false);
    }
  }, [connectViewer, creatorId, onEvent, onHealthChange, preferences.cameraEnabled, preferences.cameraId, preferences.microphoneEnabled, preferences.microphoneId, publish, sessionId, startRecorder, stop]);

  useEffect(() => {
    const timer = window.setTimeout(() => void start(), 0);
    return () => { window.clearTimeout(timer); stop(); };
  }, [start, stop]);

  const toggleCamera = () => {
    const next = !cameraOn;
    streamRef.current?.getVideoTracks().forEach((track) => { track.enabled = next; });
    setCameraOn(next);
    onEvent(next ? "Camera enabled" : "Camera disabled");
  };

  const toggleMicrophone = () => {
    const next = !microphoneOn;
    streamRef.current?.getAudioTracks().forEach((track) => { track.enabled = next; });
    setMicrophoneOn(next);
    onEvent(next ? "Microphone unmuted" : "Microphone muted");
  };

  const replaceVideoTrack = async (deviceId: string) => {
    const nextStream = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: deviceId } }, audio: false });
    const nextTrack = nextStream.getVideoTracks()[0];
    nextTrack.enabled = cameraOn;
    const previous = streamRef.current?.getVideoTracks()[0];
    if (streamRef.current && previous) streamRef.current.removeTrack(previous);
    previous?.stop();
    streamRef.current?.addTrack(nextTrack);
    await Promise.all([...peersRef.current.values()].map(async (peer) => {
      const sender = peer.getSenders().find((item) => item.track?.kind === "video");
      if (sender) await sender.replaceTrack(nextTrack);
    }));
    if (videoRef.current) videoRef.current.srcObject = streamRef.current;
    setVideoSettings(nextTrack.getSettings());
    setCameraId(deviceId);
  };

  const switchCamera = async () => {
    if (cameras.length < 2) return;
    const currentIndex = cameras.findIndex((camera) => camera.deviceId === cameraId);
    await replaceVideoTrack(cameras[(currentIndex + 1) % cameras.length].deviceId);
    onEvent("Camera switched");
  };

  const replaceAudioTrack = async (deviceId: string) => {
    const nextStream = await navigator.mediaDevices.getUserMedia({ video: false, audio: { deviceId: { exact: deviceId } } });
    const nextTrack = nextStream.getAudioTracks()[0];
    nextTrack.enabled = microphoneOn;
    const previous = streamRef.current?.getAudioTracks()[0];
    if (streamRef.current && previous) streamRef.current.removeTrack(previous);
    previous?.stop();
    streamRef.current?.addTrack(nextTrack);
    await Promise.all([...peersRef.current.values()].map(async (peer) => {
      const sender = peer.getSenders().find((item) => item.track?.kind === "audio");
      if (sender) await sender.replaceTrack(nextTrack);
    }));
    setMicrophoneId(deviceId);
    onEvent("Microphone switched");
  };

  const shareScreen = async () => {
    if (!navigator.mediaDevices.getDisplayMedia || screenSharing) return;
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = display.getVideoTracks()[0];
      await Promise.all([...peersRef.current.values()].map(async (peer) => {
        const sender = peer.getSenders().find((item) => item.track?.kind === "video");
        if (sender) await sender.replaceTrack(track);
      }));
      if (videoRef.current) videoRef.current.srcObject = display;
      setScreenSharing(true);
      onEvent("Screen sharing started");
      track.onended = () => {
        const cameraTrack = streamRef.current?.getVideoTracks()[0] ?? null;
        void Promise.all([...peersRef.current.values()].map(async (peer) => {
          const sender = peer.getSenders().find((item) => item.track?.kind === "video");
          if (sender) await sender.replaceTrack(cameraTrack);
        }));
        if (videoRef.current) videoRef.current.srcObject = streamRef.current;
        setScreenSharing(false);
        onEvent("Screen sharing stopped");
      };
    } catch {
      setError("Screen sharing was cancelled or is unavailable.");
    }
  };

  const screenShareSupported = typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getDisplayMedia);

  return (
    <section className="broadcast-media" aria-label="Broadcast preview">
      <div className="broadcast-video-frame">
        <video ref={videoRef} autoPlay muted playsInline className={cameraOn || screenSharing ? "" : "camera-hidden"} />
        {!cameraOn && !screenSharing && <div className="broadcast-camera-off"><AvatarDisplay name={creatorName} avatarUrl={avatarUrl} size={92} borderRadius="50%" /><strong>{creatorName}</strong><span>Camera is off</span></div>}
        {starting && <div className="broadcast-overlay"><RefreshCw className="spin" /><strong>Starting your broadcast devices</strong></div>}
        {error && <div className="broadcast-overlay error"><CameraOff /><strong>Media unavailable</strong><span>{error}</span><button type="button" className="btn btn-secondary" onClick={() => void start()}>Retry</button></div>}
        <div className="broadcast-overlay-badges"><span className="live-badge">LIVE</span>{!microphoneOn && <span><MicOff /> Muted</span>}{screenSharing && <span><MonitorUp /> Sharing screen</span>}</div>
      </div>
      <div className="broadcast-control-dock" role="toolbar" aria-label="Broadcast controls">
        <button type="button" className={!microphoneOn ? "off" : ""} onClick={toggleMicrophone} aria-label={microphoneOn ? "Mute microphone" : "Unmute microphone"}>{microphoneOn ? <Mic /> : <MicOff />}<span>{microphoneOn ? "Mute" : "Unmute"}</span></button>
        <button type="button" className={!cameraOn ? "off" : ""} onClick={toggleCamera} aria-label={cameraOn ? "Turn camera off" : "Turn camera on"}>{cameraOn ? <Camera /> : <CameraOff />}<span>{cameraOn ? "Camera" : "Camera off"}</span></button>
        <button type="button" onClick={() => void switchCamera()} disabled={cameras.length < 2} aria-label="Switch camera"><SwitchCamera /><span>Switch</span></button>
        <button type="button" className={screenSharing ? "active" : ""} onClick={() => void shareScreen()} disabled={!screenShareSupported || screenSharing} aria-label="Share screen"><MonitorUp /><span>Share</span></button>
        <button type="button" className={showDevices ? "active" : ""} onClick={() => setShowDevices((value) => !value)} aria-expanded={showDevices} aria-label="Device settings"><Settings /><span>Devices</span></button>
      </div>
      {showDevices && <div className="broadcast-device-panel"><label>Camera<select value={cameraId} onChange={(event) => void replaceVideoTrack(event.target.value)}>{cameras.map((camera, index) => <option value={camera.deviceId} key={camera.deviceId}>{camera.label || `Camera ${index + 1}`}</option>)}</select></label><label>Microphone<select value={microphoneId} onChange={(event) => void replaceAudioTrack(event.target.value)}>{microphones.map((microphone, index) => <option value={microphone.deviceId} key={microphone.deviceId}>{microphone.label || `Microphone ${index + 1}`}</option>)}</select></label></div>}
      <dl className="media-metrics" hidden><dt>Resolution</dt><dd>{videoSettings.width && videoSettings.height ? `${videoSettings.width} × ${videoSettings.height}` : "Unavailable"}</dd></dl>
    </section>
  );
});

BroadcasterMedia.displayName = "BroadcasterMedia";

export default BroadcasterMedia;
