import { useMemo, useState } from "react";
import { ChevronLeft, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Skeleton } from "../components/ui/skeleton";
import { DealPipeline } from "../components/deals/DealPipeline";
import { DealSidebar } from "../components/deals/DealSidebar";
import { DealTabs } from "../components/deals/DealTabs";
import { useCrmOwners } from "../hooks/useCrmOwners";
import { useCrmPipelineConfig } from "../hooks/useCrmPipelineConfig";
import { useDeal } from "../hooks/useDeal";
import { formatShortDate } from "../components/deals/deal-utils";

const LoadingLayout = () => (
  <div className="space-y-6">
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="mt-4 h-10 w-80" />
      <Skeleton className="mt-3 h-5 w-60" />
    </div>

    <div className="flex flex-col gap-6 xl:flex-row">
      <div className="space-y-4 xl:w-[240px] xl:flex-none">
        <Skeleton className="h-36 rounded-3xl" />
        <Skeleton className="h-[640px] rounded-3xl" />
      </div>
      <div className="flex-1">
        <Skeleton className="h-[760px] rounded-3xl" />
      </div>
    </div>
  </div>
);

const DealDetailPage = () => {
  const { id = "deal-1" } = useParams();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { dealStageLabels } = useCrmPipelineConfig();
  const { owners } = useCrmOwners();
  const {
    record,
    isLoading,
    isSaving,
    updateDeal,
    updateNativeField,
    updateCustomField,
    updateStage,
    markOutcome,
    addActivity,
    addNote,
    updateNote,
    addCall,
    addEmail,
    addFiles,
    addDocument,
    addInvoiceItem,
    updateInvoiceItem,
    updateInvoiceStatus,
  } = useDeal(id);

  if (isLoading || !record) {
    return (
      <main className="min-h-screen bg-slate-100">
        <div className="mx-auto max-w-[1600px] px-4 py-6 md:px-6 md:py-8">
          <LoadingLayout />
        </div>
      </main>
    );
  }

  const { deal } = record;
  const ownerOptions = useMemo(() => {
    if (owners.some((owner) => owner.name === deal.owner)) {
      return owners;
    }

    return [
      ...owners,
      {
        id: `current-${deal.owner}`,
        name: deal.owner,
        email: "",
      },
    ];
  }, [deal.owner, owners]);

  return (
    <main className="min-h-screen bg-slate-100">
      <div className="mx-auto max-w-[1600px] px-4 py-6 md:px-6 md:py-8">
        <header className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Link to="/crm/pipeline" className="inline-flex items-center gap-1 hover:text-slate-900">
                  <ChevronLeft className="h-4 w-4" />
                  Negócios
                </Link>
                <span>›</span>
                <span>{dealStageLabels[deal.stage]}</span>
              </div>

              <div>
                <h1 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">
                  {deal.title}
                </h1>
                <p className="mt-2 text-base text-slate-500">
                  {deal.company} · {deal.contact}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
                <span>Criado em {formatShortDate(deal.createdAt)}</span>
                <span>·</span>
                <span>ID {deal.id}</span>
              </div>
            </div>

            <div className="flex flex-col items-start gap-3 xl:items-end">
              <div className="flex flex-wrap items-center gap-2">
                <div className="min-w-[220px] rounded-xl border border-slate-200 bg-slate-50 p-2">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Dono
                  </p>
                  <Select
                    value={deal.owner}
                    onValueChange={(nextOwner) => {
                      void updateDeal({ owner: nextOwner });
                      void updateNativeField("ASSIGNED_BY_ID", nextOwner);
                    }}
                  >
                    <SelectTrigger className="h-9 border-slate-200 bg-white text-slate-900">
                      <SelectValue placeholder="Selecione o responsável" />
                    </SelectTrigger>
                    <SelectContent>
                      {ownerOptions.map((owner) => (
                        <SelectItem key={owner.id} value={owner.name}>
                          {owner.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {deal.outcome !== "open" && (
                  <Badge
                    variant="outline"
                    className={
                      deal.outcome === "won"
                        ? "border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-700"
                        : "border-rose-200 bg-rose-50 px-3 py-1 text-rose-700"
                    }
                  >
                    {deal.outcome === "won" ? "Ganho" : "Perdido"}
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  className="border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800"
                  onClick={() => void markOutcome("won")}
                  disabled={isSaving}
                >
                  Ganho
                </Button>
                <Button
                  variant="outline"
                  className="border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 hover:text-rose-800"
                  onClick={() => void markOutcome("lost")}
                  disabled={isSaving}
                >
                  Perdido
                </Button>
                <Button
                  variant="outline"
                  className="xl:hidden"
                  onClick={() => setIsSidebarOpen((current) => !current)}
                >
                  {isSidebarOpen ? (
                    <>
                      <PanelLeftClose className="h-4 w-4" />
                      Ocultar resumo
                    </>
                  ) : (
                    <>
                      <PanelLeftOpen className="h-4 w-4" />
                      Mostrar resumo
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </header>

        <div className="mt-6">
          <DealPipeline
            currentStage={deal.stage}
            onStageChange={updateStage}
            disabled={isSaving}
            stageLabels={dealStageLabels}
          />
        </div>

        <div className="mt-6 flex flex-col gap-6 xl:flex-row">
          <div className={`${isSidebarOpen ? "block" : "hidden"} xl:block`}>
            <DealSidebar
              deal={deal}
              onUpdateDeal={updateDeal}
              onUpdateNativeField={updateNativeField}
              onUpdateCustomField={updateCustomField}
            />
          </div>

          <div className="min-w-0 flex-1">
            <DealTabs
              activities={record.activities}
              notes={record.notes}
              calls={record.calls}
              emails={record.emails}
              files={record.files}
              documents={record.documents}
              invoice={record.invoice}
              onAddActivity={addActivity}
              onAddNote={addNote}
              onUpdateNote={updateNote}
              onAddCall={addCall}
              onAddEmail={addEmail}
              onAddFiles={addFiles}
              onAddDocument={addDocument}
              onAddInvoiceItem={addInvoiceItem}
              onUpdateInvoiceItem={updateInvoiceItem}
              onUpdateInvoiceStatus={updateInvoiceStatus}
            />
          </div>
        </div>
      </div>
    </main>
  );
};

export default DealDetailPage;
