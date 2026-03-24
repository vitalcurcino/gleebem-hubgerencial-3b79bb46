import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "../../ui/button";
import { Textarea } from "../../ui/textarea";
import { useToast } from "../../../hooks/use-toast";
import type { DealTabProps } from "../deal-tab-types";
import { formatDateTime } from "../deal-utils";

const NotesTab = ({ notes, onAddNote, onUpdateNote }: DealTabProps) => {
  const { toast } = useToast();
  const [isCreating, setIsCreating] = useState(false);
  const [newNoteBody, setNewNoteBody] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingBody, setEditingBody] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingNoteId) {
      const note = notes.find((item) => item.id === editingNoteId);
      setEditingBody(note?.body ?? "");
    }
  }, [editingNoteId, notes]);

  const createNote = async () => {
    const body = newNoteBody.trim();
    if (!body) return;

    try {
      setSubmitting(true);
      await onAddNote(body);
      setNewNoteBody("");
      setIsCreating(false);
      toast({
        title: "Nota criada",
        description: "A nota foi salva na negociação.",
      });
    } catch {
      toast({
        title: "Falha ao criar nota",
        description: "Não foi possível salvar a nota.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const saveEditedNote = async (noteId: string) => {
    const body = editingBody.trim();
    if (!body) return;

    try {
      setSubmitting(true);
      await onUpdateNote(noteId, body);
      setEditingNoteId(null);
      toast({
        title: "Nota atualizada",
        description: "O conteúdo foi salvo.",
      });
    } catch {
      toast({
        title: "Falha ao atualizar",
        description: "Não foi possível atualizar a nota.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Notas</h2>
          <p className="text-sm text-slate-500">Registre contexto e próximos passos internos.</p>
        </div>
        <Button variant="outline" onClick={() => setIsCreating((current) => !current)}>
          <Plus className="h-4 w-4" />
          Nova nota
        </Button>
      </div>

      {isCreating && (
        <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
          <Textarea
            value={newNoteBody}
            onChange={(event) => setNewNoteBody(event.target.value)}
            placeholder="Escreva a nota..."
            className="min-h-[120px] border-slate-200 bg-white"
          />
          <div className="mt-3 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsCreating(false)}>
              Cancelar
            </Button>
            <Button onClick={() => void createNote()} disabled={submitting || !newNoteBody.trim()}>
              {submitting ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {notes.map((note) => {
          const isEditing = editingNoteId === note.id;

          return (
            <article
              key={note.id}
              className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{note.author}</p>
                  <p className="text-sm text-slate-500">{formatDateTime(note.createdAt)}</p>
                </div>
                {!isEditing && (
                  <Button variant="ghost" size="sm" onClick={() => setEditingNoteId(note.id)}>
                    Editar
                  </Button>
                )}
              </div>

              {isEditing ? (
                <div className="mt-3 space-y-3">
                  <Textarea
                    autoFocus
                    value={editingBody}
                    onChange={(event) => setEditingBody(event.target.value)}
                    onBlur={() => void saveEditedNote(note.id)}
                    className="min-h-[120px] border-slate-200"
                  />
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setEditingNoteId(null)}>
                      Cancelar
                    </Button>
                    <Button onClick={() => void saveEditedNote(note.id)} disabled={submitting}>
                      Confirmar
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                  {note.body}
                </p>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};

export default NotesTab;
