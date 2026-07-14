# Frontend cache invalidation map

Whisper currently uses scoped component state rather than a shared query-cache library. Every authenticated screen reloads private state after authentication and clears it during sign out.

| Mutation | Refresh or update |
| --- | --- |
| Follow or unfollow | Selected profile relationship and counts, both feed scopes, creator suggestions, profile people dialog, affected Top 8 cards |
| Like or unlike | Active post card and owner Saved → Likes |
| Bookmark or unbookmark | Active post card and owner Saved → Bookmarks |
| Publish Public Answer | Just for You item, unread counts, creator profile feed, For You and Following feeds, direct Public Answer route |
| Create reply | Active post reply list and reply count |
| Mark inbox item read | Item row, section count, global inbox count |
| Create post | Owner profile posts and both feed scopes |
| Save stream as post | Stream summary, owner profile posts, source recording state |
| Create clip | Source-session clips and profile clips |
| Edit profile | Owner profile and public profile data |
| Block or mute | Both feed scopes, social lists, Top 8 visibility, profile content |
| Edit Top 8 | Owner and public Top 8 keys for that profile only |
| Sign out | All posts, feeds, profile data, inbox data, saved data, and authenticated transport state |

Feed state is keyed by scope, profile social lists by profile ID and list type, Top 8 by profile ID, Saved by selected owner-only subtype, and inbox counts by authenticated session. Cursor state stays local to the corresponding scope so responses cannot cross scopes or users.
