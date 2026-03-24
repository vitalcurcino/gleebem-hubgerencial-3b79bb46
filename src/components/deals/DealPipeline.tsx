import { cn } from "../../lib/utils";
import type { PipelineStage } from "../../types/deal";
import { PIPELINE_STAGE_LABELS } from "./deal-utils";

interface DealPipelineProps {
  currentStage: PipelineStage;
  onStageChange: (stage: PipelineStage) => void | Promise<void>;
  disabled?: boolean;
  stageLabels?: Record<PipelineStage, string>;
}

const PIPELINE_STAGES = Object.keys(PIPELINE_STAGE_LABELS) as PipelineStage[];

export const DealPipeline = ({
  currentStage,
  onStageChange,
  disabled = false,
  stageLabels = PIPELINE_STAGE_LABELS,
}: DealPipelineProps) => {
  const currentIndex = PIPELINE_STAGES.findIndex((stage) => stage === currentStage);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
          Funil
        </p>
        <p className="text-xs text-slate-400">
          {stageLabels[currentStage]}
        </p>
      </div>

      <div className="flex overflow-hidden rounded-md border border-slate-200 bg-slate-100">
        {PIPELINE_STAGES.map((stage, index) => {
          const isDone = index <= currentIndex;

          return (
            <button
              key={stage}
              type="button"
              disabled={disabled}
              onClick={() => void onStageChange(stage)}
              className={cn(
                "relative flex min-h-10 flex-1 items-center justify-center px-3 text-center text-[11px] font-medium transition-colors",
                isDone
                  ? "bg-[#2b7a46] text-white hover:bg-[#23633a]"
                  : "bg-slate-200 text-slate-500 hover:bg-slate-300",
                index !== 0 && "-ml-1",
                disabled && "cursor-not-allowed opacity-70",
              )}
              style={{
                clipPath:
                  index === PIPELINE_STAGES.length - 1
                    ? "polygon(0 0, 100% 0, 100% 100%, 0 100%, 6% 50%)"
                    : index === 0
                      ? "polygon(0 0, 94% 0, 100% 50%, 94% 100%, 0 100%)"
                      : "polygon(0 0, 94% 0, 100% 50%, 94% 100%, 0 100%, 6% 50%)",
              }}
              title={stageLabels[stage]}
            >
              {stageLabels[stage]}
            </button>
          );
        })}
      </div>
    </div>
  );
};
