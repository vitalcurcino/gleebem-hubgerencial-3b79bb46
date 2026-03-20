
Objetivo: eliminar de forma definitiva o erro ao registrar contato/NPS no CISC.

Diagnóstico confirmado
- O backend está retornando 401 na função `sync-cs-to-sheets` (não é erro de UI nem de n8n).
- A requisição chega com JWT válido, mas a função valida com `auth.getUser()` sem passar o token explicitamente; isso pode falhar no runtime server-side.
- Resultado: o front recebe `FunctionsHttpError: Edge Function returned a non-2xx status code`.

Plano de implementação (definitivo)
1) Corrigir autenticação na função `sync-cs-to-sheets`
- Arquivo: `supabase/functions/sync-cs-to-sheets/index.ts`
- Trocar validação atual por:
  - extrair token de `Authorization: Bearer ...`
  - validar com `auth.getUser(token)` (token explícito)
- Manter `verify_jwt = false` e validação manual no código.
- Adicionar logs objetivos de diagnóstico (ex.: “token ausente”, “token inválido”), sem expor segredos.

2) Remover dependência de dados sensíveis vindos do cliente
- Na função, ignorar `csUserId/csUserName/csUserEmail` enviados pelo front.
- Usar o usuário autenticado validado no token e buscar nome/email no `profiles` via client de serviço.
- Isso evita inconsistência e spoofing.

3) Blindar chamada do front para evitar falha por header ausente
- Arquivos:
  - `src/components/cisc/ContactDialog.tsx`
  - `src/components/cisc/NPSInput.tsx`
- Enviar `Authorization: Bearer <session.access_token>` explicitamente no `supabase.functions.invoke(...)`.
- Preservar UX atual (loading, toast, reset de formulário).

4) Melhorar tratamento de erro no front
- Diferenciar 401 de erro genérico:
  - 401: mensagem clara (“sessão expirada, faça login novamente”).
  - outros: manter mensagem de falha operacional.
- Isso evita novo ciclo de tentativa sem causa clara.

5) Validação pós-correção (fim-a-fim)
- Teste 1: Registrar contato (whatsapp + sentimento + observação) e confirmar sucesso.
- Teste 2: Registrar NPS e confirmar sucesso.
- Teste 3: Validar inserção nas tabelas `cs_contact_logs` e `cs_nps_logs`.
- Teste 4: Simular falha de webhook externo e confirmar que o registro no banco continua funcionando (best-effort mantido).
- Teste 5: Verificar aba Histórico refletindo os novos registros.

Detalhes técnicos
- Não requer migração de banco.
- Não altera políticas RLS.
- A correção é centrada em autenticação server-side da função + envio explícito do token no cliente.
- Impacto esperado: eliminar 401 intermitente/persistente e estabilizar o fluxo de registro no CISC.
