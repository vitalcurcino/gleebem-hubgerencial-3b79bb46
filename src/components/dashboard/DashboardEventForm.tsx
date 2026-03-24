import { useState, useEffect } from "react";
import { format } from "date-fns";
import { supabase } from "../../integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { toast } from "sonner";
import { Loader2, Trash2, Send } from "lucide-react";
import { EventAttendeesSelector, Attendee } from "./EventAttendeesSelector";

interface CompanyEvent {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  event_time: string | null;
  end_date: string | null;
  end_time: string | null;
  event_type: string;
  color: string | null;
}

interface DashboardEventFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultDate?: Date | null;
  event?: CompanyEvent | null;
}

const EVENT_TYPES = [
  { value: "general", label: "Geral", color: "bg-blue-500" },
  { value: "meeting", label: "ReuniÃƒÂ£o", color: "bg-purple-500" },
  { value: "deadline", label: "Prazo", color: "bg-red-500" },
  { value: "celebration", label: "CelebraÃƒÂ§ÃƒÂ£o", color: "bg-blue-500" },
  { value: "training", label: "Treinamento", color: "bg-orange-500" },
];

export function DashboardEventForm({ open, onClose, onSuccess, defaultDate, event }: DashboardEventFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSendingInvite, setIsSendingInvite] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    event_date: defaultDate ? format(defaultDate, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd"),
    event_time: "",
    end_date: "",
    end_time: "",
    event_type: "general",
  });

  const isEditing = !!event;

  useEffect(() => {
    if (event) {
      setFormData({
        title: event.title,
        description: event.description || "",
        event_date: event.event_date,
        event_time: event.event_time || "",
        end_date: event.end_date || "",
        end_time: event.end_time || "",
        event_type: event.event_type,
      });
      // Load attendees for existing event
      loadAttendees(event.id);
    } else if (defaultDate) {
      setFormData(prev => ({
        ...prev,
        event_date: format(defaultDate, "yyyy-MM-dd"),
      }));
      setAttendees([]);
    }
  }, [event, defaultDate]);

  const loadAttendees = async (eventId: string) => {
    const { data, error } = await supabase
      .from("event_attendees")
      .select("profile_id, email, name")
      .eq("event_id", eventId);
    
    if (!error && data) {
      setAttendees(data.map(a => ({
        profile_id: a.profile_id || "",
        email: a.email,
        name: a.name || a.email.split("@")[0],
      })));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      toast.error("TÃƒÂ­tulo ÃƒÂ© obrigatÃƒÂ³rio");
      return;
    }

    if (!formData.event_date) {
      toast.error("Data ÃƒÂ© obrigatÃƒÂ³ria");
      return;
    }

    setIsSubmitting(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast.error("UsuÃƒÂ¡rio nÃƒÂ£o autenticado");
        return;
      }

      const eventData = {
        title: formData.title.trim(),
        description: formData.description.trim() || null,
        event_date: formData.event_date,
        event_time: formData.event_time || null,
        end_date: formData.end_date || null,
        end_time: formData.end_time || null,
        event_type: formData.event_type,
      };

      if (isEditing) {
        const { error } = await supabase
          .from("company_events")
          .update(eventData)
          .eq("id", event.id);

        if (error) throw error;
        
        // Update attendees - delete existing and insert new
        await supabase
          .from("event_attendees")
          .delete()
          .eq("event_id", event.id);

        if (attendees.length > 0) {
          const attendeesData = attendees.map(a => ({
            event_id: event.id,
            profile_id: a.profile_id || null,
            email: a.email,
            name: a.name,
          }));
          await supabase.from("event_attendees").insert(attendeesData);
        }

        toast.success("Evento atualizado!");
      } else {
        const { data: newEvent, error } = await supabase
          .from("company_events")
          .insert({
            ...eventData,
            created_by: user.id,
          })
          .select()
          .single();

        if (error) throw error;

        // Insert attendees for new event
        if (attendees.length > 0 && newEvent) {
          const attendeesData = attendees.map(a => ({
            event_id: newEvent.id,
            profile_id: a.profile_id || null,
            email: a.email,
            name: a.name,
          }));
          await supabase.from("event_attendees").insert(attendeesData);
        }

        toast.success("Evento criado!");
      }

      onSuccess();
    } catch (error: any) {
      console.error("Error saving event:", error);
      toast.error(error.message || "Erro ao salvar evento");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!event) return;
    
    setIsDeleting(true);

    try {
      const { error } = await supabase
        .from("company_events")
        .delete()
        .eq("id", event.id);

      if (error) throw error;
      
      toast.success("Evento excluÃƒÂ­do!");
      onSuccess();
    } catch (error: any) {
      console.error("Error deleting event:", error);
      toast.error(error.message || "Erro ao excluir evento");
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleSendInvite = async () => {
    if (!event || attendees.length === 0) return;
    
    setIsSendingInvite(true);

    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session?.session?.access_token) {
        toast.error("SessÃƒÂ£o expirada, faÃƒÂ§a login novamente");
        return;
      }

      const response = await supabase.functions.invoke("send-event-invite", {
        body: { event_id: event.id },
      });

      if (response.error) throw response.error;

      const result = response.data;
      if (result.success) {
        toast.success(result.message);
        // Reload attendees to get updated invite_sent_at
        loadAttendees(event.id);
      } else {
        toast.error(result.message || "Erro ao enviar convites");
      }
    } catch (error: any) {
      console.error("Error sending invite:", error);
      toast.error(error.message || "Erro ao enviar convites");
    } finally {
      setIsSendingInvite(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{isEditing ? "Editar Evento" : "Novo Evento"}</DialogTitle>
            <DialogDescription>
              {isEditing ? "Atualize as informaÃƒÂ§ÃƒÂµes do evento" : "Adicione um novo evento ao calendÃƒÂ¡rio da empresa"}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">TÃƒÂ­tulo *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Nome do evento"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">DescriÃƒÂ§ÃƒÂ£o</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Detalhes do evento (opcional)"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="event_date">Data *</Label>
                <Input
                  id="event_date"
                  type="date"
                  value={formData.event_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, event_date: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="event_time">HorÃƒÂ¡rio</Label>
                <Input
                  id="event_time"
                  type="time"
                  value={formData.event_time}
                  onChange={(e) => setFormData(prev => ({ ...prev, event_time: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="end_date">Data Fim</Label>
                <Input
                  id="end_date"
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, end_date: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="end_time">HorÃƒÂ¡rio Fim</Label>
                <Input
                  id="end_time"
                  type="time"
                  value={formData.end_time}
                  onChange={(e) => setFormData(prev => ({ ...prev, end_time: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="event_type">Tipo de Evento</Label>
              <Select
                value={formData.event_type}
                onValueChange={(value) => setFormData(prev => ({ ...prev, event_type: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${type.color}`} />
                        {type.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <EventAttendeesSelector
              selectedAttendees={attendees}
              onChange={setAttendees}
            />

            <div className="flex justify-between pt-4">
              <div>
                {isEditing && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => setShowDeleteConfirm(true)}
                    disabled={isDeleting}
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Excluir
                  </Button>
                )}
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={onClose}>
                  Cancelar
                </Button>
                {isEditing && attendees.length > 0 && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleSendInvite}
                    disabled={isSendingInvite}
                  >
                    {isSendingInvite ? (
                      <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4 mr-1" />
                    )}
                    Enviar Convite
                  </Button>
                )}
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  {isEditing ? "Salvar" : "Criar Evento"}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir evento?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta aÃƒÂ§ÃƒÂ£o nÃƒÂ£o pode ser desfeita. O evento "{event?.title}" serÃƒÂ¡ excluÃƒÂ­do permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {isDeleting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}