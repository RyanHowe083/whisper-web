# Quiet Live

Creators configure anonymous-question availability and slow mode before entering the studio.

Viewers see the complete privacy outcome before submitting:

- who can see the private question;
- whether identity can appear publicly;
- whether a private follow-up is possible;
- whether Public Answer reuse is allowed;
- whether clip reuse is allowed.

Public Answer and clip consent are independent and off by default. Anonymous submission discards return identity. A private receipt is retained in browser storage so only the authenticated sender can poll submitted, selected, and answered state.

The studio queue searches and filters persisted questions. It displays category, moderation state, return-identity availability, and each consent capability without displaying sender IDs, usernames, avatars, or receipt tokens. Creators can pin, select, answer, dismiss, and mark consented questions as clip candidates. The clip action remains disabled when consent is absent, and the backend independently rejects bypass attempts.

When a question retains a return identity, the creator can send one private response from the queue. The response uses a stable idempotency key across retries, appears in the sender's persisted private message inbox, and updates the sender's receipt-backed question status. Anonymous and removed questions never show the response composer.
