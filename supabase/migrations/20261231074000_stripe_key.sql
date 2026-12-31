-- The founder's Stripe key, saved from the admin panel. Encrypted in the vault, and only the payment service can read it.
create function public.stripe_key(fresh text default null) returns text language plpgsql security definer set search_path to '' as $$ declare i uuid; begin
 if fresh is not null then select id into i from vault.secrets where name = 'musi_stripe_key'; if i is null then perform vault.create_secret(fresh, 'musi_stripe_key'); else perform vault.update_secret(i, fresh); end if; return null; end if;
 return (select decrypted_secret from vault.decrypted_secrets where name = 'musi_stripe_key'); end $$;
revoke all on function public.stripe_key(text) from public, anon, authenticated;
grant execute on function public.stripe_key(text) to service_role;
