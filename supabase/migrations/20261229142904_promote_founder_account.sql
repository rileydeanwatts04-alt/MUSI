/*
# Auto-promote the founder account to founder role

1. Plain-English summary
   Makes sure the founder's account (rileydeanwatts04@gmail.com) always has
   the "founder" role in the app. If the account already exists, it is
   promoted right away. If they sign up later (or sign up again), a trigger
   fires at the moment the account is created and gives the profile the
   founder role automatically — so no manual step is ever needed.

2. Modified Tables
   - `profiles`: rows for this email get role = 'founder' (via the matching
     auth.users row); new sign-ups for this email get it from the trigger.

3. Security
   - No policy changes. The trigger runs as a security definer and only
     matches one hard-coded email address, so no one else is affected and no
     member can trigger it for themselves.
*/

CREATE OR REPLACE FUNCTION promote_founder() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF lower(new.email) = 'rileydeanwatts04@gmail.com' THEN
    UPDATE profiles SET role = 'founder' WHERE id = new.id;
  END IF;
  RETURN new;
END $$;

DROP TRIGGER IF EXISTS on_signup_promote_founder ON auth.users;
CREATE TRIGGER on_signup_promote_founder AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION promote_founder();

-- If the account already exists, promote it now.
UPDATE profiles SET role = 'founder'
WHERE id IN (SELECT id FROM auth.users WHERE lower(email) = 'rileydeanwatts04@gmail.com');
