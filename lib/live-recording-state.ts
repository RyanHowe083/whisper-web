import type { LiveSessionResponse } from "@/lib/types/api";

export function recordingFileExtension(mimeType: string) {
  return mimeType === "video/mp4" ? "mp4" : "webm";
}

export function isRecordingReady(session: Pick<LiveSessionResponse, "status" | "recordingMediaId">) {
  return (session.status === "READY" || session.status === "PUBLISHED") && Boolean(session.recordingMediaId);
}

export function isRecordingProcessing(session: Pick<LiveSessionResponse, "status">) {
  return session.status === "ENDING" || session.status === "PROCESSING";
}

export function canRetryRecording(session: Pick<LiveSessionResponse, "status" | "recordingEnabled">) {
  return session.recordingEnabled && (session.status === "ENDING" || session.status === "FAILED");
}

export function shouldLeaveLiveStudio(session: Pick<LiveSessionResponse, "status">) {
  return !["SCHEDULED", "LIVE"].includes(session.status);
}
