-- Assign admin role to suporte@gleebem.com.br
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role
FROM auth.users
WHERE email = 'suporte@gleebem.com.br'
ON CONFLICT (user_id, role) DO NOTHING;