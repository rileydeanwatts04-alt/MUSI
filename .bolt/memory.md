# Project memory

## Product intent & audience

- "Musi" — a music-community app with a community tab, feed (posts + comments), and user profiles.
- Community features: member strip ("New on Musi" list), posting, comments, profile pages.
- Includes gig management/moderation: admins can ban users, manage roles, approve gigs, and change site settings.
- Founder is the highest admin level and can also manage other admins.

## Brand personality & voice

- No explicit brand direction established yet.

## Visual design & UX direction

- Avatars render as a letter in a colored circle when no profile photo exists.
- User identity is shown consistently across surfaces (community strip, feed posts, comments, "New on Musi" sidebar, profile): photo, badges, and self-selected tags.
- Profile has a tappable tag-row UI ("I am a..."): Fan, Musician, Producer, Singer, Rapper, Songwriter, DJ, Listener — tap to add, tap again to remove.

## Decisions, constraints & rationale

- Framework: Next.js.
- Profile photos, badges, and user tags are persisted in the database (previously device-only); they sync on sign-in and display app-wide.
- Badge system is team-awarded only — regular users cannot self-grant badges, to keep the verified badge meaningful. Founder account is auto-granted verified, artist, community legend, and VIP badges.
- Tag list is a fixed curated set (not free-form).
- Role system: founder (top admin), admin, regular user. Email `rileydeanwatts04@gmail.com` is designated founder; auto-promotion rule grants founder role at signup (account not yet registered).
- Authentication exists in-app; credentials must never be stored in project memory — user signs up with their own password.

## Open questions & assumptions

- Gig purpose/niche (what product or service gigs represent) is still unclear.
- Whether admin permission hierarchy exists beyond founder/admin is undefined.
- No design/branding decisions made yet.
- Possible next step: admin panel ability to award badges to users.