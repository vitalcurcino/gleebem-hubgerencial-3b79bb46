import { useState, useEffect } from "react";
import { supabase } from "../../integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Loader2 } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface HistoryEntry {
  id: string;
  goal_id: string;
  previous_value: number | null;
  new_value: number | null;
  updated_by: string;
  notes: string | null;
  created_at: string;
}

interface PDIGoalHistoryDialogProps {
  goalId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PDIGoalHistoryDialog({ goalId, open, onOpenChange }: PDIGoalHistoryDialogProps) {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (open && goalId) {
      loadHistory();
    }
  }, [open, goalId]);

  const loadHistory = async () => {
    if (!goalId) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("pdi_goal_history")
        .select("*")
        .eq("goal_id", goalId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setHistory(data || []);
    } catch (error) {
      console.error("Error loading history:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>HistÃƒÂ³rico de AtualizaÃƒÂ§ÃƒÂµes</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : history.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">
            Nenhuma atualizaÃƒÂ§ÃƒÂ£o registrada
          </div>
        ) : (
          <div className="space-y-4 max-h-[60vh] overflow-y-auto">
            {history.map((entry) => (
              <div 
                key={entry.id} 
                className="border-l-2 border-primary/30 pl-4 py-2"
              >
                <div className="flex items-center justify-between">
                  <div className="text-sm">
                    <span className="text-muted-foreground">
                      {entry.previous_value ?? 0}
                    </span>
                    <span className="mx-2">Ã¢â€ â€™</span>
                    <span className="font-semibold text-primary">
                      {entry.new_value ?? 0}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {format(new Date(entry.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                  </div>
                </div>
                {entry.notes && (
                  <p className="text-xs text-muted-foreground mt-1">
                    {entry.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
