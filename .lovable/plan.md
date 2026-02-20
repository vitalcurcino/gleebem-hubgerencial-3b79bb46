
# Correção definitiva — Tela de confirmação do fluxo de importação por planilha

## Causa raiz identificada (após teste direto no browser)

Ao clicar "Revisar e Enviar" sem arquivo selecionado, o botão visualmente parece ativo (o CSS do gradient `bg-gradient-to-r from-primary to-primary/80` sobrescreve o `disabled:opacity-50`), então o usuário tenta clicar. O `disabled` bloqueia o clique via `pointer-events-none`, mas ele não percebe.

Quando o usuário seleciona um arquivo e clica, `setShowImportConfirm(true)` é chamado. A condição na linha 355 é:

```ts
if (showImportConfirm && selectedFile) { return <ConfirmScreen /> }
```

**O problema real:** Essa condição aparece DEPOIS do bloco `if (showSummary)`. Se por qualquer motivo `showSummary` estiver `true` (estado residual), a tela de resumo aparece antes mesmo da confirmação. Além disso, ao dar "Voltar" na tela de confirmação (`setShowImportConfirm(false)`), o wizard volta ao step 0 mas `currentStep` ainda é 0 — OK. Mas se o usuário clicar "Revisar e Enviar" novamente com arquivo, `showImportConfirm` fica `true` e deveria funcionar.

**Segundo problema crítico:** O `showSummary` pode ser ativado pelo botão "Ver lista" (linha 546) mesmo com 0 registros, como visto na screenshot do usuário — o estado persiste porque o componente não foi desmontado entre sessões na mesma visita.

## Solução definitiva

### 1. Simplificar completamente a lógica de estados conflitantes

Substituir os dois estados booleanos (`showSummary` e `showImportConfirm`) por um único estado de "tela atual":

```ts
type WizardScreen = 'wizard' | 'import-confirm' | 'summary';
const [currentScreen, setCurrentScreen] = useState<WizardScreen>('wizard');
```

Isso elimina completamente qualquer possibilidade de estados conflitantes.

### 2. Corrigir o botão "Revisar e Enviar"

Mudar o visual do botão quando desabilitado — usar estilo explícito que deixe claro que está inativo:

```tsx
<Button
  onClick={() => setCurrentScreen('import-confirm')}
  disabled={!selectedFile || isSubmitting}
  variant="default"
  className={cn(
    "gap-2 shadow-lg",
    selectedFile
      ? "bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-primary/25"
      : "bg-muted text-muted-foreground cursor-not-allowed"
  )}
>
```

### 3. Simplificar o renderizador principal

```tsx
// Tela de resumo
if (currentScreen === 'summary') {
  return <SessionSummary ... />;
}

// Tela de confirmação de importação  
if (currentScreen === 'import-confirm' && selectedFile) {
  return <ImportConfirmScreen
    file={selectedFile}
    company={...}
    form={form}
    isSubmitting={isSubmitting}
    onBack={() => setCurrentScreen('wizard')}
    onConfirm={handleSubmitAll}
  />;
}

// Wizard principal
return <WizardContent ... />;
```

### 4. Garantir reset de estado correto

```ts
const handleStartNew = () => {
  setPendingRegistrations([]);
  setFormData(emptyRegistration);
  setSelectedFile(null);
  setCurrentStep(0);
  setCurrentScreen('wizard'); // um único estado a resetar
};
```

### 5. Corrigir `handleSubmitAll` para navegar para 'summary'

```ts
// Em vez de setShowSummary(true):
setCurrentScreen('summary');
```

## Arquivos a modificar

| Arquivo | Mudança |
|---|---|
| `src/components/public/PublicRegistrationWizard.tsx` | Substituir `showSummary` + `showImportConfirm` por `currentScreen: WizardScreen`; corrigir visual do botão; simplificar renderização |

## Por que essa abordagem resolve definitivamente

- Estado único elimina condições de corrida e estados conflitantes
- Não é possível ter `summary` e `import-confirm` ativos simultaneamente
- O reset é atômico — um único `setCurrentScreen('wizard')` limpa tudo
- O botão "Revisar e Enviar" fica visivelmente cinza/desabilitado quando não há arquivo
