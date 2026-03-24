import { useEffect, useMemo, useState } from "react";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Textarea } from "../ui/textarea";
import { useCrmOwners } from "../../hooks/useCrmOwners";
import { useFieldConfig } from "../../hooks/useFieldConfig";
import { cn } from "../../lib/utils";
import type { Deal } from "../../types/deal";
import { BITRIX_NATIVE_FIELDS, type FieldType } from "../../types/fields";
import { formatCurrency, getScoreTone } from "./deal-utils";

interface DealSidebarProps {
  deal: Deal;
  onUpdateDeal: (patch: Partial<Deal>) => Promise<void>;
  onUpdateNativeField: (
    fieldKey: string,
    value: string | number | boolean | string[] | null,
  ) => Promise<void>;
  onUpdateCustomField: (
    fieldKey: string,
    value: string | number | boolean | string[] | null,
  ) => Promise<void>;
}

interface InlineEditableFieldProps {
  label: string;
  value: string;
  displayValue?: string;
  onSave: (value: string) => Promise<void>;
  multiline?: boolean;
  placeholder?: string;
  className?: string;
  displayClassName?: string;
  editClassName?: string;
}

const InlineEditableField = ({
  label,
  value,
  displayValue,
  onSave,
  multiline = false,
  placeholder,
  className,
  displayClassName,
  editClassName,
}: InlineEditableFieldProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const submit = async () => {
    setIsEditing(false);
    if (draft !== value) {
      await onSave(draft);
    }
  };

  return (
    <div className={cn("space-y-1", className)}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
        {label}
      </p>
      {isEditing ? (
        multiline ? (
          <Textarea
            autoFocus
            value={draft}
            placeholder={placeholder}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => void submit()}
            className={cn("min-h-[96px] border-slate-300 text-sm text-slate-900", editClassName)}
          />
        ) : (
          <Input
            autoFocus
            value={draft}
            placeholder={placeholder}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => void submit()}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void submit();
              }
              if (event.key === "Escape") {
                setDraft(value);
                setIsEditing(false);
              }
            }}
            className={cn("border-slate-300 text-sm text-slate-900", editClassName)}
          />
        )
      ) : (
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className={cn(
            "w-full rounded-xl border border-dashed border-transparent px-0 py-1 text-left transition hover:border-slate-200 hover:bg-slate-50",
            displayClassName,
          )}
        >
          <span className="block text-sm leading-relaxed text-slate-700">
            {displayValue || value || placeholder || "Adicionar"}
          </span>
        </button>
      )}
    </div>
  );
};

const MetricField = ({
  label,
  value,
  onSave,
}: {
  label: string;
  value: number;
  onSave: (value: number) => Promise<void>;
}) => (
  <InlineEditableField
    label={label}
    value={String(value)}
    displayValue={formatCurrency(value)}
    onSave={async (nextValue) => {
      const parsed = Number(nextValue.replace(/\D/g, ""));
      await onSave(Number.isNaN(parsed) ? value : parsed);
    }}
    displayClassName="rounded-xl border border-slate-200 px-3 py-2"
  />
);

const NATIVE_FIELD_BINDINGS: Record<
  string,
  { dealKey?: keyof Deal; type?: FieldType; multiline?: boolean; options?: string[] }
> = {
  TITLE: { dealKey: "title", type: "string" },
  SOURCE_ID: {
    type: "enumeration",
    options: ["Formulário do site", "SDR outbound", "Indicação interna", "Referral", "Parceiro"],
  },
  SOURCE_DESCRIPTION: { type: "string", multiline: true },
  OPPORTUNITY: { dealKey: "value", type: "double" },
  PROBABILITY: { dealKey: "score", type: "integer" },
  ASSIGNED_BY_ID: { dealKey: "owner", type: "user" },
  COMPANY_ID: { dealKey: "company", type: "string" },
  CONTACT_IDS: { dealKey: "contact", type: "string" },
  BEGINDATE: { type: "date" },
  CLOSEDATE: { type: "date" },
  COMMENTS: { dealKey: "nextAction", type: "string", multiline: true },
  DATE_CREATE: { dealKey: "createdAt", type: "datetime" },
  UTM_SOURCE: { type: "string" },
  UTM_CAMPAIGN: { type: "string" },
  UTM_MEDIUM: { type: "string" },
};

const formatFieldValue = (
  value: string | number | boolean | string[] | null | undefined,
  type: FieldType | "crm_status" | "crm_company" | "crm_contact" | "crm_currency",
) => {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "Sim" : "Não";
  if (value === null || value === undefined || value === "") return "";
  if (type === "double" || type === "integer") return String(value);
  return String(value);
};

const FieldRenderer = ({
  label,
  value,
  fieldType,
  options,
  onSave,
}: {
  label: string;
  value: string | number | boolean | string[] | null | undefined;
  fieldType: FieldType | "crm_status" | "crm_company" | "crm_contact" | "crm_currency";
  options?: string[];
  onSave: (value: string | number | boolean | string[] | null) => Promise<void>;
}) => {
  const normalizedValue = Array.isArray(value) ? value[0] ?? "" : value ?? "";

  if ((fieldType === "enumeration" || fieldType === "crm_status" || fieldType === "user") && options?.length) {
    return (
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
          {label}
        </p>
        <Select value={String(normalizedValue)} onValueChange={(nextValue) => void onSave(nextValue)}>
          <SelectTrigger className="border-slate-200 bg-white text-slate-700">
            <SelectValue placeholder="Selecione" />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  if (fieldType === "date") {
    return (
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
          {label}
        </p>
        <Input
          type="date"
          value={String(normalizedValue).slice(0, 10)}
          onChange={(event) => void onSave(event.target.value)}
          className="border-slate-200 bg-white text-slate-700"
        />
      </div>
    );
  }

  if (fieldType === "boolean") {
    return (
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
          {label}
        </p>
        <Select
          value={String(Boolean(normalizedValue))}
          onValueChange={(nextValue) => void onSave(nextValue === "true")}
        >
          <SelectTrigger className="border-slate-200 bg-white text-slate-700">
            <SelectValue placeholder="Selecione" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="true">Sim</SelectItem>
            <SelectItem value="false">Não</SelectItem>
          </SelectContent>
        </Select>
      </div>
    );
  }

  return (
    <InlineEditableField
      label={label}
      value={formatFieldValue(value, fieldType)}
      onSave={async (nextValue) => {
        if (fieldType === "double" || fieldType === "integer") {
          await onSave(Number(nextValue) || 0);
          return;
        }
        await onSave(nextValue);
      }}
      multiline={fieldType === "address" || fieldType === "string" ? String(value).length > 40 : false}
      displayClassName="rounded-xl border border-slate-200 px-3 py-2"
    />
  );
};

export const DealSidebar = ({
  deal,
  onUpdateDeal,
  onUpdateNativeField,
  onUpdateCustomField,
}: DealSidebarProps) => {
  const { config } = useFieldConfig("deal");
  const { owners } = useCrmOwners();

  const visibleNativeFields = useMemo(
    () =>
      [...(config?.nativeFields ?? [])]
        .filter((field) => field.isVisible)
        .sort((a, b) => a.sort - b.sort),
    [config?.nativeFields],
  );

  const visibleCustomFields = useMemo(
    () =>
      [...(config?.customFields ?? [])]
        .filter((field) => field.isVisible)
        .sort((a, b) => a.sort - b.sort),
    [config?.customFields],
  );

  return (
    <aside className="space-y-4 md:w-[300px] md:flex-none">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="space-y-2 border-b border-slate-100 pb-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            Valor do negócio
          </p>
          <InlineEditableField
            label=""
            value={String(deal.value)}
            displayValue={formatCurrency(deal.value)}
            onSave={async (nextValue) => {
              const parsed = Number(nextValue.replace(/\D/g, ""));
              await onUpdateDeal({ value: Number.isNaN(parsed) ? deal.value : parsed });
              await onUpdateNativeField("OPPORTUNITY", Number.isNaN(parsed) ? deal.value : parsed);
            }}
            displayClassName="rounded-2xl border border-[#d9e5ff] bg-[#eef4ff] px-4 py-4 text-3xl font-semibold text-[#133c95]"
            editClassName="h-14 border-[#bfd1ff] bg-white text-2xl font-semibold text-slate-900"
          />

          <div className="grid grid-cols-3 gap-2">
            <MetricField label="ACV" value={deal.acv} onSave={(acv) => onUpdateDeal({ acv })} />
            <MetricField label="ARR" value={deal.arr} onSave={(arr) => onUpdateDeal({ arr })} />
            <MetricField label="MRR" value={deal.mrr} onSave={(mrr) => onUpdateDeal({ mrr })} />
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              Score do negócio
            </p>
            <button
              type="button"
              onClick={async () => {
                const nextScore = window.prompt("Novo score do negócio (0 a 100)", String(deal.score));
                if (!nextScore) return;
                const parsed = Number(nextScore);
                if (Number.isNaN(parsed)) return;
                const bounded = Math.max(0, Math.min(100, parsed));
                await onUpdateDeal({ score: bounded });
                await onUpdateNativeField("PROBABILITY", bounded);
              }}
              className="rounded-xl"
            >
              <Badge
                variant="outline"
                className={cn("border px-3 py-1 text-sm font-semibold", getScoreTone(deal.score))}
              >
                {deal.score}/100
              </Badge>
            </button>
          </div>

          {visibleNativeFields.map((field) => {
            const definition = BITRIX_NATIVE_FIELDS.find((item) => item.key === field.key);
            if (!definition) return null;

            const binding = NATIVE_FIELD_BINDINGS[field.key];
            const value =
              binding?.dealKey && typeof deal[binding.dealKey] !== "undefined"
                ? deal[binding.dealKey]
                : deal.nativeFieldValues[field.key];

            return (
              <FieldRenderer
                key={field.key}
                label={field.label}
                value={value as string | number | boolean | string[] | null | undefined}
                fieldType={binding?.type ?? definition.type}
                options={
                  field.key === "ASSIGNED_BY_ID"
                    ? owners.map((owner) => owner.name)
                    : binding?.options
                }
                onSave={async (nextValue) => {
                  if (binding?.dealKey) {
                    await onUpdateDeal({ [binding.dealKey]: nextValue } as Partial<Deal>);
                  }
                  await onUpdateNativeField(field.key, nextValue);
                }}
              />
            );
          })}

          {visibleCustomFields.length > 0 && (
            <div className="border-t border-slate-100 pt-4">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                Campos personalizados
              </p>
              <div className="space-y-4">
                {visibleCustomFields.map((field) => (
                  <FieldRenderer
                    key={field.id}
                    label={field.label}
                    value={deal.customFieldValues[field.bitrixKey]}
                    fieldType={field.type}
                    options={field.options?.map((option) => option.value)}
                    onSave={(nextValue) => onUpdateCustomField(field.bitrixKey, nextValue)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
