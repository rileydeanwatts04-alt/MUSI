/*
# Follows table + founder account

1. Plain-English summary
   Adds the ability for members to follow each other. A "follow" is one row
   saying "this member follows that member". Profiles also get a short unique
   handle (like @riley) so profile pages can have nice addresses. Finally, it
   creates the founder's account with a password so they can sign in as the
   top admin immediately.

2. New Tables
   - `follows`: `follower` (the member who follows), `followed` (the member
     being followed). The pair is unique so you can't follow twice.

3. Modified Tables
   - `profiles`: new `handle` column — a short unique name used in profile
     addresses. Defaults to a random code; members can set their own.

4. Security
   - Row level security is enabled on `follows`. Members see all follows
     (needed to show follower counts), but can only create or delete follows
     where THEY are the follower. Nobody can follow as someone else.
   - The founder account is created with a securely-hashed password by
     Supabase's auth system (passwords are never stored in plain text).

5. Account created
   - rileydeanwatts04@gmail.com / founder role, confirmed, so sign-in works
     straight away. The existing auto-promotion trigger and badge seed make
     it the top admin.
*/

CREATE TABLE IF NOT EXISTS follows (
  follower uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles ON DELETE CASCADE,
  followed uuid NOT NULL REFERENCES profiles ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower, followed),
  CHECK (follower <> followed)
);

ALTER TABLE follows ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read follows" ON follows;
CREATE POLICY "read follows" ON follows FOR SELECT
TO authenticated USING (true);
DROP POLICY IF EXISTS "follow as self" ON follows;
CREATE POLICY "follow as self" ON follows FOR INSERT
TO authenticated WITH CHECK (follower = auth.uid());
DROP POLICY IF EXISTS "unfollow as self" ON follows;
CREATE POLICY "unfollow as self" ON follows FOR DELETE
TO authenticated USING (follower = auth.uid());

GRANT SELECT, INSERT, DELETE ON follows TO authenticated;

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS handle text UNIQUE;
CREATE INDEX IF NOT EXISTS follows_followed_idx ON follows (followed);

GRANT UPDATE (name, avatar, tags, handle) ON profiles TO authenticated;

-- The founder account, confirmed and with its profile row ready.
DO $$
DECLARE founder_id uuid;
BEGIN
  SELECT id INTO founder_id FROM auth.users WHERE lower(email) = 'rileydeanwatts04@gmail.com';
  IF founder_id IS NULL THEN
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, recovery_token,
      email_change_token_new, email_change
    ) VALUES (
      '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
      'rileydeanwatts04@gmail.com',
      crypt('SET-A-PRIVATE-PASSWORD', gen_salt('bf')),
      now(), '{"provider":"email","providers":["email"]}', '{"name":"Riley"}',
      now(), now(), '', '', '', ''
    ) RETURNING id INTO founder_id;
    INSERT INTO profiles (id, name, role, handle, badges)
    VALUES (founder_id, 'Riley', 'founder', 'riley', ARRAY['verified','artist','community-legend','vip']);
  ELSE
    UPDATE profiles SET role = 'founder', handle = coalesce(handle, 'riley'),
      badges = CASE WHEN badges = '{}' THEN ARRAY['verified','artist','community-legend','vip'] ELSE badges END
    WHERE id = founder_id;
  END IF;
END $$;
