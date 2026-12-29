-- Create an admin login, or change its password. Run supabase/setup.sql first.
-- 1. Paste this into Supabase > SQL Editor > New query.
-- 2. Type your username and password between the quotes. Type any ' in the password twice.
-- 3. Press Run, then clear the query so the password does not stay in the editor.
-- Password: at least 10 characters. Do not save your real password in this file.

select public.set_admin(
  username => '',
  password => ''
);

-- To remove a login:  delete from public.admin_users where username = 'name';
