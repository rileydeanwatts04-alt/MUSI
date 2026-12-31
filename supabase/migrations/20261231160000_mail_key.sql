-- The Musi email's Google app password, locked in the vault. Only the server functions can read it.
create function public.mail_key(fresh text default null) returns text language plpgsql security definer set search_path = '' as $$ declare i uuid; begin
 if fresh is not null then select id into i from vault.secrets where name = 'musi_mail_key'; if i is null then perform vault.create_secret(fresh, 'musi_mail_key'); else perform vault.update_secret(i, fresh); end if; return null; end if;
 return (select decrypted_secret from vault.decrypted_secrets where name = 'musi_mail_key'); end $$;
revoke all on function public.mail_key(text) from public, anon, authenticated; grant execute on function public.mail_key(text) to service_role;
