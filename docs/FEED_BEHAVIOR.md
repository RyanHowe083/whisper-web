# Feed behavior

The home screen provides three persisted feed scopes:

- For You ranks eligible posts and Public Answers using creator follows, topic follows, prior likes, and creator discovery.
- Following shows chronological posts from creators the current user follows.
- Topics shows chronological posts attached to topics the current user follows.

Every feed card displays the recommendation reason supplied by the backend. “Why am I seeing this?” also provides working Not Interested and Mute Creator actions. Feed controls persist chronological ordering, quiet mode, topic follows, topic mutes, and preference reset.

Cursor pagination is opaque. The client merges pages by content type and record ID to prevent duplicate cards. A completed page shows a caught-up state rather than implying that more work exists.

Post cards use the persisted conversation mode and audience from the feed response. Just for You reuse consent is never preselected, Creator-Curated replies identify their review state, disabled replies show a closed state, and restricted-audience disclosures are displayed before submission.
