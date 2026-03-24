import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "../ui/form";
import { toast } from 'sonner';
import { UserPlus, Plus } from 'lucide-react';
import { CreateCompanyDialog } from './CreateCompanyDialog';
import { supabase } from '../../integrations/supabase/client';

const userSchema = z.object({
  name: z.string().min(1, 'Nome ÃƒÂ© obrigatÃƒÂ³rio'),
  email: z.string().email('Email invÃƒÂ¡lido'),
  password: z.string().min(6, 'Senha deve ter no mÃƒÂ­nimo 6 caracteres'),
  role: z.enum(['admin', 'user', 'colaborador']),
  companyId: z.string().min(1, 'Selecione uma empresa'),
});

type UserFormData = z.infer<typeof userSchema>;

interface CreateUserFormProps {
  companies: any[];
  onUserCreated: () => void;
  onCompanyCreated: () => void;
}

export function CreateUserForm({ companies, onUserCreated, onCompanyCreated }: CreateUserFormProps) {
  const [loading, setLoading] = useState(false);
  const [showCreateCompany, setShowCreateCompany] = useState(false);

  const form = useForm<UserFormData>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'user',
      companyId: '',
    },
  });

  const handleSubmit = async (data: UserFormData) => {
    setLoading(true);
    try {
      const { data: result, error } = await supabase.functions.invoke('admin-manage-users', {
        body: {
          action: 'create',
          email: data.email,
          password: data.password,
          role: data.role,
          name: data.name,
          companyId: data.companyId,
        },
      });

      if (error) {
        console.error('Error creating user:', error);
        throw new Error(error.message || 'Falha ao criar usuÃƒÂ¡rio');
      }

      if (result?.error) {
        console.error('API Error:', result.error);
        throw new Error(result.error);
      }

      toast.success('UsuÃƒÂ¡rio criado com sucesso!');
      form.reset();
      onUserCreated();
    } catch (error: any) {
      console.error('Error in handleSubmit:', error);
      toast.error(error.message || 'Erro ao criar usuÃƒÂ¡rio');
    } finally {
      setLoading(false);
    }
  };

  const handleCompanyCreated = () => {
    setShowCreateCompany(false);
    onCompanyCreated();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserPlus className="w-5 h-5" />
          Criar Novo UsuÃƒÂ¡rio
        </CardTitle>
        <CardDescription>
          Crie um novo usuÃƒÂ¡rio e vincule a uma empresa
        </CardDescription>
      </CardHeader>
      <CardContent>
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
                    <FormLabel>Senha</FormLabel>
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
                    <div className="flex gap-2">
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="flex-1">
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
                      <Dialog open={showCreateCompany} onOpenChange={setShowCreateCompany}>
                        <DialogTrigger asChild>
                          <Button type="button" variant="outline" size="icon">
                            <Plus className="w-4 h-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle>Criar Nova Empresa</DialogTitle>
                          </DialogHeader>
                          <CreateCompanyDialog 
                            onCompanyCreated={handleCompanyCreated}
                          />
                        </DialogContent>
                      </Dialog>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Button type="submit" disabled={loading}>
              {loading ? 'Criando...' : 'Criar UsuÃƒÂ¡rio'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
