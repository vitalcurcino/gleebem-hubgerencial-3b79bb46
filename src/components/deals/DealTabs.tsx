import { Suspense, lazy, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Skeleton } from "../ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { cn } from "../../lib/utils";
import { DEAL_TABS, type DealTabId } from "./deal-utils";
import type { DealTabProps } from "./deal-tab-types";

const ActivityTab = lazy(() => import("./tabs/ActivityTab"));
const NotesTab = lazy(() => import("./tabs/NotesTab"));
const CallsTab = lazy(() => import("./tabs/CallsTab"));
const EmailTab = lazy(() => import("./tabs/EmailTab"));
const FilesTab = lazy(() => import("./tabs/FilesTab"));
const DocumentsTab = lazy(() => import("./tabs/DocumentsTab"));
const InvoiceTab = lazy(() => import("./tabs/InvoiceTab"));

const TAB_COMPONENTS: Record<
  DealTabId,
  React.LazyExoticComponent<(props: DealTabProps) => JSX.Element>
> = {
  activity: ActivityTab,
  notes: NotesTab,
  calls: CallsTab,
  email: EmailTab,
  files: FilesTab,
  documents: DocumentsTab,
  invoice: InvoiceTab,
};

const TabPanelFallback = () => (
  <div className="space-y-4">
    <Skeleton className="h-12 rounded-2xl" />
    <Skeleton className="h-36 rounded-3xl" />
    <Skeleton className="h-36 rounded-3xl" />
  </div>
);

export const DealTabs = (props: DealTabProps) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = useMemo<DealTabId>(() => {
    const param = searchParams.get("tab");
    return DEAL_TABS.some((tab) => tab.id === param)
      ? (param as DealTabId)
      : "activity";
  }, [searchParams]);

  const ActiveComponent = TAB_COMPONENTS[activeTab];

  const setActiveTab = (nextTab: DealTabId) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("tab", nextTab);
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm md:p-6">
      <div className="border-b border-slate-100 pb-4">
        <div className="md:hidden">
          <Select value={activeTab} onValueChange={(value) => setActiveTab(value as DealTabId)}>
            <SelectTrigger className="border-slate-300">
              <SelectValue placeholder="Selecione uma aba" />
            </SelectTrigger>
            <SelectContent>
              {DEAL_TABS.map((tab) => (
                <SelectItem key={tab.id} value={tab.id}>
                  {tab.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="hidden flex-wrap gap-2 md:flex">
          {DEAL_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "rounded-xl px-4 py-2 text-sm font-medium transition-colors",
                activeTab === tab.id
                  ? "bg-[#133c95] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-6">
        <Suspense fallback={<TabPanelFallback />}>
          <ActiveComponent {...props} />
        </Suspense>
      </div>
    </section>
  );
};
