# Profile Settings Adapter

Profile identity, avatar, cover image, and Allow Replies are persisted through the current creator profile API.

The remaining preferences are isolated in `lib/profile/settings-adapter.ts` and persisted locally until backend contracts are available.

TODO:

- Add server fields for reply permissions and default reply behavior.
- Add server fields for Public Answer distribution and sender attribution.
- Add server fields for privacy, playback, live-save, and clip preferences.
- Replace local preference persistence in the adapter when those contracts exist.
