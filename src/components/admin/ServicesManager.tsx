import { useState, useEffect } from 'react';
import { supabase } from '../../integrations/supabase/client';
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";
import { toast } from 'sonner';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { Switch } from "../ui/switch";

export const ServicesManager = () => {
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingService, setEditingService] = useState<any>(null);
  const [formData, setFormData] = useState({ name: '', description: '', is_active: true });

  useEffect(() => {
    loadServices();
  }, []);

  const loadServices = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .order('name');

      if (error) throw error;
      setServices(data || []);
    } catch (error: any) {
      console.error('Erro ao carregar serviÃƒÂ§os:', error);
      toast.error('Erro ao carregar serviÃƒÂ§os');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingService) {
        // Atualizar serviÃƒÂ§o existente
        const { error } = await supabase
          .from('services')
          .update({
            name: formData.name,
            description: formData.description,
            is_active: formData.is_active,
          })
          .eq('id', editingService.id);

        if (error) throw error;
        toast.success('ServiÃƒÂ§o atualizado com sucesso!');
      } else {
        // Criar novo serviÃƒÂ§o
        const { error } = await supabase
          .from('services')
          .insert({
            name: formData.name,
            description: formData.description,
            is_active: formData.is_active,
          });

        if (error) throw error;
        toast.success('ServiÃƒÂ§o criado com sucesso!');
      }

      setFormData({ name: '', description: '', is_active: true });
      setEditingService(null);
      setShowCreateDialog(false);
      loadServices();
    } catch (error: any) {
      console.error('Erro ao salvar serviÃƒÂ§o:', error);
      toast.error(error.message || 'Erro ao salvar serviÃƒÂ§o');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (service: any) => {
    setEditingService(service);
    setFormData({
      name: service.name,
      description: service.description || '',
      is_active: service.is_active,
    });
    setShowCreateDialog(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este serviÃƒÂ§o?')) return;

    try {
      const { error } = await supabase
        .from('services')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('ServiÃƒÂ§o excluÃƒÂ­do com sucesso!');
      loadServices();
    } catch (error: any) {
      console.error('Erro ao excluir serviÃƒÂ§o:', error);
      toast.error('Erro ao excluir serviÃƒÂ§o');
    }
  };

  const handleDialogClose = () => {
    setShowCreateDialog(false);
    setEditingService(null);
    setFormData({ name: '', description: '', is_active: true });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Gerenciar ServiÃƒÂ§os</CardTitle>
            <CardDescription>
              Adicione, edite ou remova serviÃƒÂ§os disponÃƒÂ­veis
            </CardDescription>
          </div>
          <Dialog open={showCreateDialog} onOpenChange={handleDialogClose}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Novo ServiÃƒÂ§o
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingService ? 'Editar ServiÃƒÂ§o' : 'Criar Novo ServiÃƒÂ§o'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name">Nome do ServiÃƒÂ§o</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="description">DescriÃƒÂ§ÃƒÂ£o</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="is_active"
                    checked={formData.is_active}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                  />
                  <Label htmlFor="is_active">ServiÃƒÂ§o ativo</Label>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={loading}>
                    {loading ? 'Salvando...' : 'Salvar'}
                  </Button>
                  <Button type="button" variant="outline" onClick={handleDialogClose}>
                    Cancelar
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>DescriÃƒÂ§ÃƒÂ£o</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>AÃƒÂ§ÃƒÂµes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {services.map((service) => (
              <TableRow key={service.id}>
                <TableCell className="font-medium">{service.name}</TableCell>
                <TableCell>{service.description || '-'}</TableCell>
                <TableCell>
                  <span className={`px-2 py-1 rounded text-xs ${service.is_active ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                    {service.is_active ? 'Ativo' : 'Inativo'}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(service)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(service.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
