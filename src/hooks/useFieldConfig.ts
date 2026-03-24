import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BITRIX_NATIVE_FIELDS,
  BITRIX_SOURCE_OPTIONS,
  CUSTOM_FIELDS,
  type CustomField,
  type FieldConfig,
  type FieldEntityType,
  type NativeFieldConfig,
} from "../types/fields";

const STORAGE_KEY = "gleebem-field-configs";

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const defaultNativeFields: NativeFieldConfig[] = BITRIX_NATIVE_FIELDS.map((field, index) => ({
  key: field.key,
  label: field.label,
  isVisible: ["TITLE", "SOURCE_ID", "SOURCE_DESCRIPTION", "ASSIGNED_BY_ID", "COMPANY_ID", "CONTACT_IDS", "DATE_CREATE"].includes(
    field.key,
  ),
  sort: index,
  options:
    field.key === "SOURCE_ID"
      ? BITRIX_SOURCE_OPTIONS.map((option, optionIndex) => ({
          id: `native-source-${optionIndex}-${option}`,
          value: option,
          sort: optionIndex,
          isDefault: optionIndex === 0,
        }))
      : undefined,
}));

const makeDefaultConfigs = (): Record<FieldEntityType, FieldConfig> => ({
  deal: {
    entityType: "deal",
    nativeFields: clone(defaultNativeFields),
    customFields: clone(CUSTOM_FIELDS),
  },
  contact: {
    entityType: "contact",
    nativeFields: [],
    customFields: [],
  },
  company: {
    entityType: "company",
    nativeFields: [],
    customFields: [],
  },
  lead: {
    entityType: "lead",
    nativeFields: [],
    customFields: [],
  },
});

const readConfigs = (): Record<FieldEntityType, FieldConfig> => {
  if (typeof window === "undefined") {
    return makeDefaultConfigs();
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return makeDefaultConfigs();
  }

  try {
    const parsed = JSON.parse(raw) as Record<FieldEntityType, FieldConfig>;
    return {
      ...makeDefaultConfigs(),
      ...parsed,
    };
  } catch {
    return makeDefaultConfigs();
  }
};

const saveConfigs = (configs: Record<FieldEntityType, FieldConfig>) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(configs));
};

export const useFieldConfig = (entityType: FieldEntityType) => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["field-configs"],
    queryFn: async () => readConfigs(),
    staleTime: Infinity,
  });

  const config = useMemo(() => {
    const configs = query.data ?? makeDefaultConfigs();
    return configs[entityType];
  }, [entityType, query.data]);

  const updateConfig = async (updater: (current: FieldConfig) => FieldConfig) => {
    const current = queryClient.getQueryData<Record<FieldEntityType, FieldConfig>>(["field-configs"]) ?? makeDefaultConfigs();
    const next = {
      ...current,
      [entityType]: updater(clone(current[entityType])),
    };
    saveConfigs(next);
    queryClient.setQueryData(["field-configs"], next);
    return next[entityType];
  };

  const updateNativeField = async (key: string, patch: Partial<NativeFieldConfig>) => {
    await updateConfig((current) => ({
      ...current,
      nativeFields: current.nativeFields.map((field) =>
        field.key === key ? { ...field, ...patch } : field,
      ),
    }));
  };

  const addCustomField = async (field: CustomField) => {
    await updateConfig((current) => ({
      ...current,
      customFields: [...current.customFields, field].sort((a, b) => a.sort - b.sort),
    }));
  };

  const updateCustomField = async (fieldId: string, patch: Partial<CustomField>) => {
    await updateConfig((current) => ({
      ...current,
      customFields: current.customFields
        .map((field) => (field.id === fieldId ? { ...field, ...patch } : field))
        .sort((a, b) => a.sort - b.sort),
    }));
  };

  const removeCustomField = async (fieldId: string) => {
    await updateConfig((current) => ({
      ...current,
      customFields: current.customFields.filter((field) => field.id !== fieldId),
    }));
  };

  return {
    isLoading: query.isLoading,
    config,
    updateConfig,
    updateNativeField,
    addCustomField,
    updateCustomField,
    removeCustomField,
  };
};
