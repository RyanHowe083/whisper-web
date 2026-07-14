import { describe, expect, it } from "vitest";
import { canRetryRecording, isRecordingProcessing, isRecordingReady, recordingFileExtension, shouldLeaveLiveStudio } from "./live-recording-state";

describe("live recording state", () => {
  it("enables playback and publication only for persisted ready recordings", () => {
    expect(isRecordingReady({ status: "READY", recordingMediaId: "media-1" })).toBe(true);
    expect(isRecordingReady({ status: "READY", recordingMediaId: null })).toBe(false);
    expect(isRecordingReady({ status: "PROCESSING", recordingMediaId: "media-1" })).toBe(false);
    expect(isRecordingReady({ status: "PUBLISHED", recordingMediaId: "media-1" })).toBe(true);
  });

  it("keeps processing and retry states distinct", () => {
    expect(isRecordingProcessing({ status: "ENDING" })).toBe(true);
    expect(isRecordingProcessing({ status: "PROCESSING" })).toBe(true);
    expect(canRetryRecording({ status: "FAILED", recordingEnabled: true })).toBe(true);
    expect(canRetryRecording({ status: "PROCESSING", recordingEnabled: true })).toBe(false);
    expect(canRetryRecording({ status: "FAILED", recordingEnabled: false })).toBe(false);
  });

  it("keeps only scheduled and active sessions in the studio", () => {
    expect(shouldLeaveLiveStudio({ status: "SCHEDULED" })).toBe(false);
    expect(shouldLeaveLiveStudio({ status: "LIVE" })).toBe(false);
    expect(shouldLeaveLiveStudio({ status: "FAILED" })).toBe(true);
    expect(shouldLeaveLiveStudio({ status: "PUBLISHED" })).toBe(true);
  });

  it("uses an extension accepted by recording finalization", () => {
    expect(recordingFileExtension("video/mp4")).toBe("mp4");
    expect(recordingFileExtension("video/webm")).toBe("webm");
  });
});
