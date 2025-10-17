-- Corrigir Security Definer em Views
-- Adicionar security_invoker = true para que as views usem as permissões do usuário que consulta
-- ao invés das permissões do criador da view (SECURITY DEFINER)

-- 1. rfv_matrix_cell_details_v1
ALTER VIEW public.rfv_matrix_cell_details_v1 SET (security_invoker = true);

-- 2. rfv_matrix_details_v1
ALTER VIEW public.rfv_matrix_details_v1 SET (security_invoker = true);

-- 3. rfv_matrix_from_pipeline_v1
ALTER VIEW public.rfv_matrix_from_pipeline_v1 SET (security_invoker = true);

-- 4. rfv_matrix_segment_breakdown_v1
ALTER VIEW public.rfv_matrix_segment_breakdown_v1 SET (security_invoker = true);

-- 5. rfv_matrix_v1
ALTER VIEW public.rfv_matrix_v1 SET (security_invoker = true);