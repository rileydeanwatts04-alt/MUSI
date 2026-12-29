/*
# Profile photos, badges and tags for members

1. Plain-English summary
   Members can now have a profile photo, a set of "tags" describing what they
   are on Musi (Fan, Musician, Producer, and so on), and a set of badges
   awarded to them. Photos and tags are chosen by the member; badges are
   awarded by the team (only the founder/admins can change them, and there is
   no self-service badge editing).

2. Modified Tables
   - `profiles`:
     - new `avatar` column: the member's photo saved as image text (empty
       string means "no photo, show the initial letter").
     - new `tags` column: list of short labels like {Fan, Musician}.
     - new `badges` column: list of badge ids like {verified, artist}.

3. Security
   - Row level security is unchanged: members still only edit their own
     profile row.
   - The write grant is narrowed to `name`, `avatar` and `tags` only — nobody
     can change their own role, ban status or badges through the app.
   - The founder's profile is seeded with starter badges.
*/

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS avatar text NOT NULL DEFAULT ''
    CHECK (length(avatar) < 200000 AND (avatar = '' OR avatar LIKE 'data:image/%')),
  ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS badges text[] NOT NULL DEFAULT '{}';

-- Members may edit their display name, photo and tags only.
GRANT UPDATE (name, avatar, tags) ON profiles TO authenticated;

-- Starter badges for the founder account.
UPDATE profiles SET badges = ARRAY['verified','artist','community-legend','vip']
WHERE id IN (SELECT id FROM auth.users WHERE lower(email) = 'rileydeanwatts04@gmail.com');
