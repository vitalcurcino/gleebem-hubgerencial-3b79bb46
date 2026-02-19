
# Correção do Fluxo de Importação por Planilha

## Problema 1: Tela de Confirmação Antes do Resumo

**Causa raiz:** No modo `isImportMode`, o botão "Enviar Planilha" chama diretamente `handleSubmitAll`, que executa o upload e salta para `setShowSummary(true)`. A `PublicConfirmationStep` (step 3) só renderiza quando `!isImportMode`. Não há etapa de revisão antes do envio.

**Solução:** Inserir uma etapa de confirmação específica para o modo planilha. Quando o arquivo estiver selecionado, o botão mostra "Revisar" em vez de "Enviar". Ao clicar em "Revisar", exibe uma tela de confirmação mostrando: nome do arquivo, tamanho, empresa de destino e formulário. Só então o botão "Confirmar e Enviar" executa o `handleSubmitAll`. Isso replica o mesmo padrão do fluxo individual (step 3 = confirmação → envio).

---

## Problema 2: Planilha Não Aparece na Aba de Cadastros

**Causa raiz:** O `upload-and-forward` apenas repassa o arquivo para o n8n via multipart. Ele não insere nada na tabela `vida_registrations`. Portanto, o painel `VidaRegistrationsPanel` (aba Cadastros) e o `FormRegistrationsSheet` (Relatório) ficam vazios para submissões por planilha.

**Solução em 3 partes:**

### Parte A — Criar bucket de storage e salvar o arquivo
- Criar o bucket `spreadsheet-imports` (privado) no storage
- No `upload-and-forward`, antes de repassar ao n8n, fazer upload do arquivo para o bucket usando o service role key
- Gerar URL assinada temporária ou usar o path interno

### Parte B — Inserir linha na `vida_registrations` para rastrear o lote
- Após salvar o arquivo, inserir **um registro único** na tabela `vida_registrations` com:
  - `registration_type: 'importacao'`
  - `action_type: 'cadastro'`
  - `full_name: '[Importação] Nome do arquivo'`
  - `file_name: nome do arquivo`
  - `file_url: path do storage`
  - `form_id` ou `partner_form_id` (conforme o caso)
  - `company_name`, `company_id` (resolvidos)
  - `status: 'pendente'`
  - `source: 'spreadsheet_import'`
- Isso faz com que o lote apareça na aba Cadastros para aprovação

### Parte C — Botão de download na VidaRegistrationsPanel
- No dialog de detalhes do cadastro, quando `registration_type === 'importacao'` e há `file_url`, exibir um botão "Baixar Planilha"
- Gerar uma URL assinada do storage e abrir em nova aba

---

## Arquivos a Modificar

| Arquivo | Mudança |
|---|---|
| `supabase/functions/upload-and-forward/index.ts` | Fazer upload para storage + inserir linha em `vida_registrations` |
| `src/components/public/PublicRegistrationWizard.tsx` | Adicionar tela de confirmação antes do envio no modo planilha |
| `src/components/cisc/VidaRegistrationsPanel.tsx` | Mostrar badge "Importação" e botão "Baixar Planilha" quando `registration_type = 'importacao'` |
| Migration SQL | Criar bucket `spreadsheet-imports` via migration |

---

## Detalhes Técnicos

### Fluxo novo (modo planilha)

```text
Step 0: Selecionar ação + tipo = Importação
↓ (upload da planilha no mesmo step)
Arquivo selecionado → botão "Revisar" ativo
↓
[NOVO] Tela de confirmação (showImportConfirm = true)
  - Exibe: arquivo, empresa, formulário
  - Botão "Confirmar e Enviar" → handleSubmitAll()
↓
upload-and-forward Edge Function:
  1. Resolve empresa/formulário (já existe)
  2. Faz upload do arquivo para storage bucket (NOVO)
  3. Insere linha em vida_registrations com file_url (NOVO)
  4. Encaminha para n8n (já existe)
↓
setShowSummary(true)
```

### Tela de confirmação de planilha (novo estado)

No `PublicRegistrationWizard`, adicionar estado `showImportConfirm: boolean`. Quando `isImportMode && selectedFile`:
- Botão passa a ser "Revisar" (não executa envio)
- Ao clicar, `setShowImportConfirm(true)` que renderiza uma tela sobrepondo o wizard com:
  - Ícone de planilha grande
  - Nome e tamanho do arquivo
  - Empresa de destino
  - Formulário
  - Botão "Voltar" e "Confirmar e Enviar"

### Edge Function — upload para storage e insert

```typescript
// Após resolver companyName/formName:

// 1. Upload para storage
const fileBuffer = await main.arrayBuffer();
const filePath = `${Date.now()}-${main.name}`;
const { data: uploadData, error: uploadError } = await supabase
  .storage
  .from('spreadsheet-imports')
  .upload(filePath, fileBuffer, {
    contentType: main.type || 'application/octet-stream',
    upsert: false
  });

const storagePath = uploadData?.path || null;

// 2. Inserir linha de rastreamento em vida_registrations
const trackingRecord = {
  company_id: resolvedCompanyId,
  company_name: companyName || 'Empresa não identificada',
  action_type: 'cadastro',
  registration_type: 'importacao',
  full_name: `[Planilha] ${main.name}`,
  file_name: main.name,
  file_url: storagePath,
  form_id: payload.formId || null,
  partner_form_id: payload.partnerFormId || null,
  source: 'spreadsheet_import',
  status: 'pendente',
  session_id: payload.sessionId || crypto.randomUUID(),
  n8n_sent: false,
};
await supabase.from('vida_registrations').insert(trackingRecord);
```

### VidaRegistrationsPanel — download de planilha

No dialog de detalhes, adicionar campo `file_url` ao tipo `Registration` e:
```tsx
{reg.registration_type === 'importacao' && reg.file_url && (
  <Button size="sm" variant="outline" onClick={async () => {
    const { data } = await supabase.storage
      .from('spreadsheet-imports')
      .createSignedUrl(reg.file_url, 300); // 5 min
    if (data?.signedUrl) window.open(data.signedUrl, '_blank');
  }}>
    <Download className="h-4 w-4 mr-2" />
    Baixar Planilha
  </Button>
)}
```

### Migration SQL necessária

```sql
-- Criar bucket de storage para planilhas importadas
INSERT INTO storage.buckets (id, name, public)
VALUES ('spreadsheet-imports', 'spreadsheet-imports', false)
ON CONFLICT (id) DO NOTHING;

-- RLS: service role pode inserir (via edge function com service key)
-- Admins autenticados podem ler
CREATE POLICY "Admins can read spreadsheets"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'spreadsheet-imports' AND auth.role() = 'authenticated');
```

---

## Resultado Esperado

1. Modo planilha exibe tela de confirmação mostrando arquivo + empresa antes de enviar (igual ao fluxo individual)
2. Cada importação por planilha gera uma linha na aba "Cadastros" com tipo "Importação", status "Pendente" e o nome do arquivo
3. O agente pode abrir o detalhe dessa linha e clicar em "Baixar Planilha" para acessar o arquivo original enviado pelo parceiro
4. O `FormRegistrationsSheet` (Relatório por formulário) também exibirá essas importações no total de envios
