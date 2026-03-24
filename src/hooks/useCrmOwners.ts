import { useEffect, useMemo, useState } from "react";
import { crmDeals } from "../data/crmMockData";

export interface CrmOwner {
  id: string;
  name: string;
  email: string;
}

const STORAGE_KEY = "gleebem-crm-owners";
const UPDATE_EVENT = "gleebem-crm-owners-updated";

const slugify = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const buildDefaultOwners = (): CrmOwner[] =>
  Array.from(new Set(crmDeals.map((deal) => deal.owner))).map((name) => ({
    id: slugify(name) || `owner-${Math.random().toString(36).slice(2, 8)}`,
    name,
    email: `${slugify(name).replace(/-/g, ".")}@gleebem.com.br`,
  }));

const readOwners = (): CrmOwner[] => {
  if (typeof window === "undefined") return buildDefaultOwners();

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return buildDefaultOwners();

  try {
    const parsed = JSON.parse(raw) as CrmOwner[];
    return parsed.length > 0 ? parsed : buildDefaultOwners();
  } catch {
    return buildDefaultOwners();
  }
};

const persistOwners = (owners: CrmOwner[]) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(owners));
  window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
};

export const useCrmOwners = () => {
  const [owners, setOwners] = useState<CrmOwner[]>([]);

  useEffect(() => {
    const sync = () => setOwners(readOwners());

    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(UPDATE_EVENT, sync);

    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(UPDATE_EVENT, sync);
    };
  }, []);

  const saveOwners = (nextOwners: CrmOwner[]) => {
    const orderedOwners = [...nextOwners].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    setOwners(orderedOwners);
    persistOwners(orderedOwners);
  };

  const addOwner = (payload: { name: string; email?: string }) => {
    const trimmedName = payload.name.trim();
    if (!trimmedName) return false;
    if (owners.some((owner) => owner.name.toLowerCase() === trimmedName.toLowerCase())) {
      return false;
    }

    saveOwners([
      ...owners,
      {
        id: `${slugify(trimmedName)}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmedName,
        email: payload.email?.trim() || `${slugify(trimmedName).replace(/-/g, ".")}@gleebem.com.br`,
      },
    ]);

    return true;
  };

  const updateOwner = (ownerId: string, patch: Partial<Omit<CrmOwner, "id">>) => {
    saveOwners(
      owners.map((owner) =>
        owner.id === ownerId
          ? {
              ...owner,
              ...patch,
              name: patch.name?.trim() || owner.name,
              email: patch.email?.trim() || owner.email,
            }
          : owner,
      ),
    );
  };

  const removeOwner = (ownerId: string) => {
    saveOwners(owners.filter((owner) => owner.id !== ownerId));
  };

  return {
    owners: useMemo(() => clone(owners), [owners]),
    addOwner,
    updateOwner,
    removeOwner,
  };
};
