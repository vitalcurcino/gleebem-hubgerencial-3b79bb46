
-- Remove the unique constraint on user_id in partner_users to allow same user in multiple orgs
-- or multiple entries
ALTER TABLE public.partner_users DROP CONSTRAINT IF EXISTS partner_users_user_id_key;
