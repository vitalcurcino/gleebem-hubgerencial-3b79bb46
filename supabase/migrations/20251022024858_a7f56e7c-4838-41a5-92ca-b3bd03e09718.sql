-- Corrigir avisos de segurança: definir security_invoker = true nas views RFV

ALTER VIEW public.rfv_matrix_from_pipeline_v1 SET (security_invoker = true);
ALTER VIEW public.rfv_matrix_cell_details_v1 SET (security_invoker = true);
ALTER VIEW public.rfv_matrix_segment_breakdown_v1 SET (security_invoker = true);