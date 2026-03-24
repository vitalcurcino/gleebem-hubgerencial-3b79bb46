import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "../ui/form";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../ui/alert-dialog";
import { toast } from 'sonner';
import { supabase } from '../../integrations/supabase/client';
import { Trash2, Loader2 } from 'lucide-react';

const userSchema = z.object({
  name: z.string().min(1, 'Nome ÃƒÂ© obrigatÃƒÂ³rio'),
  email: z.string().email('Email invÃƒÂ¡lido'),
  password: z.string().optional(),
  role: z.enum(['admin', 'user', 'colaborador']),
  companyId: z.string().min(1, 'Selecione uma empresa'),
});

type UserFormData = z.infer<typeof userSchema>;

interface EditUserDialogProps {
  user: any;
  companies: any[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUserUpdated: () => void;
}

export function EditUserDialog({ user, companies, open, onOpenChange, onUserUpdated }: EditUserDialogProps) {
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteAlert, setShowDeleteAlert] = useState(false);

  const form = useForm<UserFormData>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      name: user.name || '',
      email: user.email || '',
      password: '',
      role: user.roles?.[0] || 'user',
      companyId: user.company_id || '',
    },
  });

  const handleSubmit = async (data: UserFormData) => {
    setLoading(true);
    try {
      const updateData: any = {
        action: 'update-user',
        userId: user.id,
        name: data.name,
        companyId: data.companyId,
        email: data.email,
        role: data.role,
      };

      if (data.password && data.password.length > 0) {
        updateData.password = data.password;
      }

      const { data: result, error } = await supabase.functions.invoke('admin-manage-users', {
        body: updateData,
      });

      if (error) {
        console.error('Error updating user:', error);
        throw new Error(error.message || 'Falha ao atualizar usuÃƒÂ¡rio');
      }

      if (result?.error) {
        console.error('API Error:', result.error);
        throw new Error(result.error);
      }

      toast.success('UsuÃƒÂ¡rio atualizado com sucesso!');
      onOpenChange(false);
      onUserUpdated();
    } catch (error: any) {
      console.error('Error in handleSubmit:', error);
      toast.error(error.message || 'Erro ao atualizar usuÃƒÂ¡rio');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const { data: result, error } = await supabase.functions.invoke('admin-manage-users', {
        body: {
          action: 'delete-user',
          userId: user.id,
        },
      });

      if (error) {
        console.error('Error deleting user:', error);
        throw new Error(error.message || 'Falha ao excluir usuÃƒÂ¡rio');
      }

      if (result?.error) {
        console.error('API Error:', result.error);
        throw new Error(result.error);
      }

      toast.success('UsuÃƒÂ¡rio excluÃƒÂ­do com sucesso!');
      setShowDeleteAlert(false);
      onOpenChange(false);
      onUserUpdated();
    } catch (error: any) {
      console.error('Error in handleDelete:', error);
      toast.error(error.message || 'Erro ao excluir usuÃƒÂ¡rio');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editar UsuÃƒÂ¡rio</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome</FormLabel>
                      <FormControl>
                        <Input placeholder="Nome completo" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="email@exemplo.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nova Senha (deixe em branco para manter)</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="MÃƒÂ­nimo 6 caracteres" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="role"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>PermissÃƒÂ£o</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione a permissÃƒÂ£o" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="user">UsuÃƒÂ¡rio</SelectItem>
                          <SelectItem value="colaborador">Colaborador</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="companyId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Empresa</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione uma empresa" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {companies.map((company) => (
                            <SelectItem key={company.id} value={company.id}>
                              {company.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-between pt-4">
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => setShowDeleteAlert(true)}
                  disabled={loading}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Excluir UsuÃƒÂ¡rio
                </Button>

                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={loading}>
                    {loading ? 'Salvando...' : 'Salvar AlteraÃƒÂ§ÃƒÂµes'}
                  </Button>
                </div>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDeleteAlert} onOpenChange={setShowDeleteAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir UsuÃƒÂ¡rio</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o usuÃƒÂ¡rio <strong>{user.name || user.email}</strong>?
              <br />
              <br />
              Esta aÃƒÂ§ÃƒÂ£o nÃƒÂ£o pode ser desfeita. O usuÃƒÂ¡rio perderÃƒÂ¡ acesso ao sistema e todos os dados associados serÃƒÂ£o removidos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Excluindo...
                </>
              ) : (
                'Excluir'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
