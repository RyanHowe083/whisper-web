import { apiClient } from "./api/client";
import type { LiveSessionResponse } from "./types/api";
import type { StoredLiveRecording } from "./live-recording-store";
import { recordingFileExtension } from "./live-recording-state";

export async function uploadLiveRecording(
  sessionId: string,
  recording: StoredLiveRecording,
  onProgress?: (percent: number) => void,
) {
  const extension = recordingFileExtension(recording.mimeType);
  const file = new File([recording.blob], `live-${sessionId}.${extension}`, { type: recording.mimeType });
  return apiClient.uploadForm<LiveSessionResponse>(
    `/api/creator/live/${encodeURIComponent(sessionId)}/recording`,
    file,
    { durationSeconds: String(recording.durationSeconds) },
    { "Idempotency-Key": recording.idempotencyKey },
    onProgress,
  );
}
