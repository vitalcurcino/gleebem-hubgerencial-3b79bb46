import { useEffect, useMemo, useState } from "react";
import { GripVertical, Pencil, Plus, Settings2, Trash2 } from "lucide-react";
import { DashboardSidebar } from "../components/DashboardSidebar";
import { Header } from "../components/Header";
import { MobileBottomNav } from "../components/MobileBottomNav";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../components/ui/alert-dialog";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Switch } from "../components/ui/switch";
import { useToast } from "../hooks/use-toast";
import { useFieldConfig } from "../hooks/useFieldConfig";
import { cn } from "../lib/utils";
import {
  BITRIX_NATIVE_FIELDS,
  FIELD_ENTITY_LABELS,
  type CustomField,
  type FieldEntityType,
  type FieldOption,
  type FieldType,
} from "../types/fields";

const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  enumeration: "Seleção",
  string: "Texto",
  double: "Número",
  integer: "Inteiro",
  date: "Data",
  datetime: "Data e hora",
  boolean: "Booleano",
  user: "Usuário",
  url: "URL",
  address: "Endereço",
};

const FIELD_TYPE_TONES: Record<FieldType, string> = {
  enumeration: "bg-sky-100 text-sky-700",
  string: "bg-slate-100 text-slate-700",
  double: "bg-emerald-100 text-emerald-700",
  integer: "bg-emerald-100 text-emerald-700",
  date: "bg-amber-100 text-amber-700",
  datetime: "bg-amber-100 text-amber-700",
  boolean: "bg-violet-100 text-violet-700",
  user: "bg-indigo-100 text-indigo-700",
  url: "bg-cyan-100 text-cyan-700",
  address: "bg-rose-100 text-rose-700",
};

const createOption = (value = "", sort = 0): FieldOption => ({
  id: `field-option-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  value,
  sort,
  isDefault: sort === 0,
});

const emptyField = (): CustomField => ({
  id: `custom-${Date.now()}`,
  bitrixKey: `UF_CRM_${Date.now()}`,
  label: "",
  type: "string",
  isMultiple: false,
  isRequired: false,
  isVisible: true,
  showInFilter: true,
  options: [],
  sort: Date.now(),
});

const InlineLabelEditor = ({
  value,
  onSave,
}: {
  value: string;
  onSave: (value: string) => void;
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  if (editing) {
    return (
      <Input
        autoFocus
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          setEditing(false);
          if (draft.trim() && draft !== value) onSave(draft.trim());
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            setEditing(false);
            if (draft.trim() && draft !== value) onSave(draft.trim());
          }
        }}
        className="h-9 border-slate-200 bg-white text-slate-900"
      />
    );
  }

  return (
    <button type="button" onClick={() => setEditing(true)} className="text-left font-medium text-slate-900">
      {value}
    </button>
  );
};

const FieldSettingsPage = () => {
  const { toast } = useToast();
  const [entityType, setEntityType] = useState<FieldEntityType>("deal");
  const { config, updateNativeField, updateCustomField, addCustomField, removeCustomField } =
    useFieldConfig(entityType);
  const [isSourceModalOpen, setIsSourceModalOpen] = useState(false);
  const [sourceDraft, setSourceDraft] = useState<FieldOption[]>([]);
  const [editingField, setEditingField] = useState<CustomField | null>(null);
  const [isFieldModalOpen, setIsFieldModalOpen] = useState(false);
  const [fieldDraft, setFieldDraft] = useState<CustomField>(emptyField());
  const [fieldPendingRemoval, setFieldPendingRemoval] = useState<CustomField | null>(null);
  const [draggedOptionId, setDraggedOptionId] = useState<string | null>(null);

  const openCreateModal = () => {
    setFieldDraft(emptyField());
    setEditingField(null);
    setIsFieldModalOpen(true);
  };

  const openEditModal = (field: CustomField) => {
    setFieldDraft(JSON.parse(JSON.stringify(field)) as CustomField);
    setEditingField(field);
    setIsFieldModalOpen(true);
  };

  const openSourceModal = () => {
    setSourceDraft(
      (sourceField?.options ?? []).map((option, index) => ({
        ...option,
        sort: index,
        isDefault: index === 0 ? option.isDefault : option.isDefault,
      })),
    );
    setIsSourceModalOpen(true);
  };

  const addSourceOption = () => {
    setSourceDraft((current) => [
      ...current,
      createOption("", current.length),
    ]);
  };

  const updateSourceOption = (optionId: string, value: string) => {
    setSourceDraft((current) =>
      current.map((option) => (option.id === optionId ? { ...option, value } : option)),
    );
  };

  const removeSourceOption = (optionId: string) => {
    setSourceDraft((current) =>
      current
        .filter((option) => option.id !== optionId)
        .map((option, index) => ({ ...option, sort: index, isDefault: index === 0 ? option.isDefault : option.isDefault })),
    );
  };

  const saveSourceOptions = async () => {
    if (!sourceField) return;

    const normalized = sourceDraft
      .map((option) => option.value.trim())
      .filter(Boolean)
      .map((value, index) => ({
        id: `native-source-${index}-${value}`,
        value,
        sort: index,
        isDefault: index === 0,
      }));

    await updateNativeField(sourceField.key, { options: normalized });
    toast({ title: "Fontes atualizadas", description: "As opções do campo Fonte foram salvas." });
    setIsSourceModalOpen(false);
  };

  const nativeRows = useMemo(
    () =>
      [...(config?.nativeFields ?? [])].sort((a, b) => a.sort - b.sort).map((field) => ({
        config: field,
        definition: BITRIX_NATIVE_FIELDS.find((item) => item.key === field.key),
      })),
    [config?.nativeFields],
  );

  const sourceField = useMemo(
    () => nativeRows.find(({ config: nativeField }) => nativeField.key === "SOURCE_ID")?.config ?? null,
    [nativeRows],
  );

  const customRows = useMemo(
    () => [...(config?.customFields ?? [])].sort((a, b) => a.sort - b.sort),
    [config?.customFields],
  );

  const saveFieldModal = async () => {
    if (!fieldDraft.label.trim()) return;

    const normalized = {
      ...fieldDraft,
      options:
        fieldDraft.type === "enumeration"
          ? (fieldDraft.options ?? []).map((option, index) => ({
              ...option,
              sort: index,
              isDefault: index === 0 ? option.isDefault : option.isDefault,
            }))
          : [],
    };

    if (editingField) {
      await updateCustomField(editingField.id, normalized);
      toast({ title: "Campo atualizado", description: "A configuração foi salva." });
    } else {
      await addCustomField(normalized);
      toast({ title: "Campo criado", description: "O novo campo entrou na configuração." });
    }

    setIsFieldModalOpen(false);
  };

  return (
    <div className="flex min-h-screen w-full bg-[#f6f7f9] text-slate-800">
      <DashboardSidebar />

      <div className="flex min-h-screen flex-1 flex-col">
        <Header />

        <main className="flex-1 overflow-y-auto p-4 pb-24 md:p-6 md:pb-8">
          <div className="mx-auto w-full max-w-7xl space-y-6">
            <section className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Configuração CRM
                  </p>
                  <h1 className="mt-2 text-3xl font-semibold text-slate-950">
                    Campos do CRM
                  </h1>
                  <p className="mt-2 text-sm text-slate-500">
                    Gerencie labels, visibilidade e obrigatoriedade dos campos sincronizados com o Bitrix.
                  </p>
                </div>
                <Button className="bg-slate-950 text-white hover:bg-slate-800" onClick={openCreateModal}>
                  <Plus className="h-4 w-4" />
                  Novo campo personalizado
                </Button>
              </div>
            </section>

            <section className="grid gap-6 lg:grid-cols-[240px_1fr]">
              <aside className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Entidades
                </p>
                <div className="space-y-2">
                  {(Object.keys(FIELD_ENTITY_LABELS) as FieldEntityType[]).map((entity) => (
                    <button
                      key={entity}
                      type="button"
                      onClick={() => setEntityType(entity)}
                      className={cn(
                        "flex w-full items-center justify-between rounded-2xl px-3 py-3 text-left transition-colors",
                        entityType === entity
                          ? "bg-slate-950 text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200",
                      )}
                    >
                      <span>{FIELD_ENTITY_LABELS[entity]}</span>
                      <Settings2 className="h-4 w-4" />
                    </button>
                  ))}
                </div>
              </aside>

              <div className="space-y-6">
                <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-4">
                    <h2 className="text-lg font-semibold text-slate-950">Campos nativos</h2>
                    <p className="text-sm text-slate-500">
                      Campos do Bitrix exibíveis e renomeáveis no CRM Gleebem.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {nativeRows.map(({ config: nativeField, definition }) => (
                      <div
                        key={nativeField.key}
                        className="grid gap-3 rounded-2xl border border-slate-200 p-4 md:grid-cols-[1.6fr_120px_180px_120px]"
                      >
                        <InlineLabelEditor
                          value={nativeField.label}
                          onSave={(label) => void updateNativeField(nativeField.key, { label })}
                        />
                        <Badge variant="outline" className="w-fit border-slate-200 bg-slate-50 text-slate-700">
                          {definition?.type ?? "desconhecido"}
                        </Badge>
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-slate-500">Visível no card</span>
                          <Switch
                            checked={nativeField.isVisible}
                            onCheckedChange={(checked) =>
                              void updateNativeField(nativeField.key, { isVisible: checked })
                            }
                          />
                        </div>
                        {nativeField.key === "SOURCE_ID" ? (
                          <Button variant="outline" className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900" onClick={openSourceModal}>
                            Ver opções
                          </Button>
                        ) : (
                          <div className="text-sm text-slate-400">Somente leitura</div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-semibold text-slate-950">Campos personalizados</h2>
                      <p className="text-sm text-slate-500">
                        Labels, opções, filtros e visibilidade dos campos `UF_CRM`.
                      </p>
                    </div>
                    <Button variant="outline" className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900" onClick={openCreateModal}>
                      <Plus className="h-4 w-4" />
                      Adicionar campo
                    </Button>
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-slate-200">
                    <div className="hidden grid-cols-[1.8fr_120px_1.6fr_1.5fr_140px] gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400 md:grid">
                      <span>Campo</span>
                      <span>Tipo</span>
                      <span>Opções / Preview</span>
                      <span>Visível / Obrigatório</span>
                      <span>Ações</span>
                    </div>

                    <div className="divide-y divide-slate-200">
                      {customRows.map((field) => (
                        <div
                          key={field.id}
                          className="grid gap-3 px-4 py-4 md:grid-cols-[1.8fr_120px_1.6fr_1.5fr_140px] md:items-center"
                        >
                          <div className="space-y-1">
                            <InlineLabelEditor
                              value={field.label}
                              onSave={(label) => void updateCustomField(field.id, { label })}
                            />
                            <p className="text-xs text-slate-400">{field.bitrixKey}</p>
                          </div>
                          <Badge className={cn("w-fit border-0", FIELD_TYPE_TONES[field.type])}>
                            {FIELD_TYPE_LABELS[field.type]}
                          </Badge>
                          <div className="flex flex-wrap gap-2">
                            {field.options?.slice(0, 4).map((option) => (
                              <span
                                key={option.id}
                                className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600"
                              >
                                {option.value}
                              </span>
                            ))}
                            {(field.options?.length ?? 0) > 4 && (
                              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">
                                +{(field.options?.length ?? 0) - 4} mais
                              </span>
                            )}
                            {!field.options?.length && (
                              <span className="text-sm text-slate-400">Sem opções</span>
                            )}
                          </div>
                          <div className="space-y-2">
                            {[
                              { label: "Card", checked: field.isVisible, key: "isVisible" as const },
                              { label: "Obrigatório", checked: field.isRequired, key: "isRequired" as const },
                              { label: "Filtro", checked: field.showInFilter, key: "showInFilter" as const },
                            ].map((toggle) => (
                              <div key={toggle.key} className="flex items-center justify-between gap-3">
                                <span className="text-sm text-slate-500">{toggle.label}</span>
                                <Switch
                                  checked={toggle.checked}
                                  onCheckedChange={(checked) =>
                                    void updateCustomField(field.id, { [toggle.key]: checked })
                                  }
                                />
                              </div>
                            ))}
                          </div>
                          <div className="flex items-center gap-2">
                            <Button variant="outline" size="sm" className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900" onClick={() => openEditModal(field)}>
                              <Pencil className="h-4 w-4" />
                              Editar
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="border-rose-200 text-rose-700 hover:bg-rose-50"
                              onClick={() => setFieldPendingRemoval(field)}
                            >
                              <Trash2 className="h-4 w-4" />
                              Remover
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            </section>
          </div>
        </main>

        <MobileBottomNav />
      </div>

      <Dialog open={isSourceModalOpen} onOpenChange={setIsSourceModalOpen}>
        <DialogContent className="border-slate-200 bg-white text-slate-900">
          <DialogHeader>
            <DialogTitle>Opções de Fonte</DialogTitle>
            <DialogDescription>
              Lista mockada do `crm.status.list` do Bitrix para `SOURCE_ID`.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-700">Fontes disponiveis</p>
              <Button
                variant="outline"
                size="sm"
                className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                onClick={addSourceOption}
              >
                <Plus className="h-4 w-4" />
                Adicionar fonte
              </Button>
            </div>

            <div className="space-y-2">
              {sourceDraft.map((option) => (
                <div key={option.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
                  <Input
                    value={option.value}
                    onChange={(event) => updateSourceOption(option.id, event.target.value)}
                    placeholder="Nome da fonte"
                    className="border-slate-200 bg-white text-slate-900"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-rose-200 bg-white text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                    onClick={() => removeSourceOption(option.id)}
                  >
                    Remover
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              onClick={() => setIsSourceModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button className="bg-slate-950 text-white hover:bg-slate-800" onClick={() => void saveSourceOptions()}>
              Salvar fontes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isFieldModalOpen} onOpenChange={setIsFieldModalOpen}>
        <DialogContent className="max-w-3xl border-slate-200 bg-white text-slate-900">
          <DialogHeader>
            <DialogTitle>
              {editingField ? "Editar campo personalizado" : "Novo campo personalizado"}
            </DialogTitle>
            <DialogDescription>
              Configure tipo, visibilidade e comportamento do campo no CRM.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Nome do campo</p>
              <Input
                value={fieldDraft.label}
                onChange={(event) =>
                  setFieldDraft((current) => ({ ...current, label: event.target.value }))
                }
                className="border-slate-200 bg-white text-slate-900"
              />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Tipo</p>
              <Select
                value={fieldDraft.type}
                onValueChange={(value) =>
                  setFieldDraft((current) => ({
                    ...current,
                    type: value as FieldType,
                    options: value === "enumeration" ? current.options ?? [createOption("", 0)] : [],
                  }))
                }
              >
                <SelectTrigger className="border-slate-200 bg-white text-slate-900">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white text-slate-900">
                  {(Object.keys(FIELD_TYPE_LABELS) as FieldType[]).map((type) => (
                    <SelectItem key={type} value={type}>
                      {FIELD_TYPE_LABELS[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {fieldDraft.type === "enumeration" && (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-700">Opções</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                  onClick={() =>
                    setFieldDraft((current) => ({
                      ...current,
                      options: [...(current.options ?? []), createOption("", (current.options ?? []).length)],
                    }))
                  }
                >
                  <Plus className="h-4 w-4" />
                  Adicionar opção
                </Button>
              </div>

              <div className="space-y-2">
                {(fieldDraft.options ?? []).map((option, index) => (
                  <div
                    key={option.id}
                    draggable
                    onDragStart={() => setDraggedOptionId(option.id)}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={() => {
                      if (!draggedOptionId || draggedOptionId === option.id) return;
                      setFieldDraft((current) => {
                        const options = [...(current.options ?? [])];
                        const from = options.findIndex((item) => item.id === draggedOptionId);
                        const to = options.findIndex((item) => item.id === option.id);
                        if (from < 0 || to < 0) return current;
                        const next = [...options];
                        const [moved] = next.splice(from, 1);
                        next.splice(to, 0, moved);
                        return {
                          ...current,
                          options: next.map((item, optionIndex) => ({
                            ...item,
                            sort: optionIndex,
                          })),
                        };
                      });
                      setDraggedOptionId(null);
                    }}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3"
                  >
                    <GripVertical className="h-4 w-4 text-slate-400" />
                    <Input
                      value={option.value}
                      onChange={(event) =>
                        setFieldDraft((current) => ({
                          ...current,
                          options: (current.options ?? []).map((item) =>
                            item.id === option.id ? { ...item, value: event.target.value } : item,
                          ),
                        }))
                      }
                      className="border-slate-200 bg-white text-slate-900"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-rose-200 text-rose-700 hover:bg-rose-50"
                      onClick={() =>
                        setFieldDraft((current) => ({
                          ...current,
                          options: (current.options ?? []).filter((item) => item.id !== option.id),
                        }))
                      }
                    >
                      Remover
                    </Button>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Permitir múltipla seleção</span>
                <Switch
                  checked={fieldDraft.isMultiple}
                  onCheckedChange={(checked) =>
                    setFieldDraft((current) => ({ ...current, isMultiple: checked }))
                  }
                />
              </div>
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-3">
            {[
              { label: "Exibir no card do deal", key: "isVisible" as const },
              { label: "Obrigatório ao criar deal", key: "isRequired" as const },
              { label: "Exibir no filtro", key: "showInFilter" as const },
            ].map((toggle) => (
              <div key={toggle.key} className="flex items-center justify-between rounded-2xl border border-slate-200 px-4 py-3">
                <span className="text-sm text-slate-600">{toggle.label}</span>
                <Switch
                  checked={fieldDraft[toggle.key]}
                  onCheckedChange={(checked) =>
                    setFieldDraft((current) => ({ ...current, [toggle.key]: checked }))
                  }
                />
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button variant="outline" className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900" onClick={() => setIsFieldModalOpen(false)}>
              Cancelar
            </Button>
            <Button className="bg-slate-950 text-white hover:bg-slate-800" onClick={() => void saveFieldModal()}>
              Salvar campo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(fieldPendingRemoval)} onOpenChange={() => setFieldPendingRemoval(null)}>
        <AlertDialogContent className="border-slate-200 bg-white text-slate-900">
          <AlertDialogHeader>
            <AlertDialogTitle>Remover campo</AlertDialogTitle>
            <AlertDialogDescription>
              Isso remove o campo da configuração salva desta entidade.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-rose-600 text-white hover:bg-rose-700"
              onClick={async () => {
                if (!fieldPendingRemoval) return;
                await removeCustomField(fieldPendingRemoval.id);
                toast({ title: "Campo removido", description: "A configuração foi atualizada." });
                setFieldPendingRemoval(null);
              }}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default FieldSettingsPage;
