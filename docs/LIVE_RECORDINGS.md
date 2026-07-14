# Live Recordings

The creator setup screen requires browser `MediaRecorder` support and creates sessions with recording enabled. The studio records the same camera and microphone stream used by the WebRTC broadcast.

Ending a stream follows this sequence:

1. The backend moves the session from `LIVE` to `ENDING`.
2. The browser stops `MediaRecorder` and validates that the resulting Blob is not empty.
3. The Blob, duration, MIME type, and idempotency key are retained in IndexedDB for refresh-safe retry.
4. The browser uploads the WebM or MP4 file to the protected recording endpoint and shows real upload progress.
5. A successful backend response moves the session to `READY`; the local retry copy is removed.
6. The summary displays protected replay and enables Save as Post and Open clips only when the persisted recording is ready.

Failed uploads remain retryable with the same idempotency key. The studio keeps an in-memory copy and the summary can recover the copy from IndexedDB after refresh. If the browser copy has been removed, the UI reports that fact instead of claiming success.

The clips interface requires a start and end time within the persisted recording. The backend enforces a one-second minimum and five-minute maximum. Clip detail pages play the media fragment inline through the protected recording endpoint.

Automated coverage includes live recording state tests and `e2e/live-recording-flow.spec.ts`, which uses browser fake media devices to record, upload, refresh, replay, save as a post, create a timestamped clip, and replay the clip.
