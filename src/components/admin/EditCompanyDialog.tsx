import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

const companySchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  cnpj: z.string().min(1, 'CNPJ é obrigatório'),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')),
  phone: z.string().optional(),
  services_telemedicina_basica: z.boolean(),
  services_telemedicina_intermediaria: z.boolean(),
  services_telemedicina_premium: z.boolean(),
  services_rede_saude_familiar: z.boolean(),
  services_seguro_ap: z.boolean(),
  services_seguro_plano_funeral: z.boolean(),
  services_plano_odontologico: z.boolean(),
  services_checkup_medico_anual: z.boolean(),
});

type CompanyFormData = z.infer<typeof companySchema>;

interface EditCompanyDialogProps {
  company: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCompanyUpdated: () => void;
}

const services = [
  { key: 'services_telemedicina_basica', label: 'Telemedicina Básica' },
  { key: 'services_telemedicina_intermediaria', label: 'Telemedicina Intermediária' },
  { key: 'services_telemedicina_premium', label: 'Telemedicina Premium' },
  { key: 'services_rede_saude_familiar', label: 'Rede Saúde Familiar' },
  { key: 'services_seguro_ap', label: 'Seguro AP' },
  { key: 'services_seguro_plano_funeral', label: 'Seguro Plano Funeral' },
  { key: 'services_plano_odontologico', label: 'Plano Odontológico' },
  { key: 'services_checkup_medico_anual', label: 'Checkup Médico Anual' },
];

export function EditCompanyDialog({ company, open, onOpenChange, onCompanyUpdated }: EditCompanyDialogProps) {
  const [loading, setLoading] = useState(false);

  const form = useForm<CompanyFormData>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: company.name || '',
      cnpj: company.cnpj || '',
      email: company.email || '',
      phone: company.phone || '',
      services_telemedicina_basica: company.services_telemedicina_basica || false,
      services_telemedicina_intermediaria: company.services_telemedicina_intermediaria || false,
      services_telemedicina_premium: company.services_telemedicina_premium || false,
      services_rede_saude_familiar: company.services_rede_saude_familiar || false,
      services_seguro_ap: company.services_seguro_ap || false,
      services_seguro_plano_funeral: company.services_seguro_plano_funeral || false,
      services_plano_odontologico: company.services_plano_odontologico || false,
      services_checkup_medico_anual: company.services_checkup_medico_anual || false,
    },
  });

  useEffect(() => {
    if (company) {
      form.reset({
        name: company.name || '',
        cnpj: company.cnpj || '',
        email: company.email || '',
        phone: company.phone || '',
        services_telemedicina_basica: company.services_telemedicina_basica || false,
        services_telemedicina_intermediaria: company.services_telemedicina_intermediaria || false,
        services_telemedicina_premium: company.services_telemedicina_premium || false,
        services_rede_saude_familiar: company.services_rede_saude_familiar || false,
        services_seguro_ap: company.services_seguro_ap || false,
        services_seguro_plano_funeral: company.services_seguro_plano_funeral || false,
        services_plano_odontologico: company.services_plano_odontologico || false,
        services_checkup_medico_anual: company.services_checkup_medico_anual || false,
      });
    }
  }, [company, form]);

  const handleSubmit = async (data: CompanyFormData) => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('companies')
        .update({
          name: data.name,
          cnpj: data.cnpj,
          email: data.email,
          phone: data.phone,
          services_telemedicina_basica: data.services_telemedicina_basica,
          services_telemedicina_intermediaria: data.services_telemedicina_intermediaria,
          services_telemedicina_premium: data.services_telemedicina_premium,
          services_rede_saude_familiar: data.services_rede_saude_familiar,
          services_seguro_ap: data.services_seguro_ap,
          services_seguro_plano_funeral: data.services_seguro_plano_funeral,
          services_plano_odontologico: data.services_plano_odontologico,
          services_checkup_medico_anual: data.services_checkup_medico_anual,
        })
        .eq('id', company.id);

      if (error) throw error;

      toast.success('Empresa atualizada com sucesso!');
      onOpenChange(false);
      onCompanyUpdated();
    } catch (error: any) {
      toast.error(error.message || 'Erro ao atualizar empresa');
    } finally {
      setLoading(false);
    }
  };

  const formatCNPJ = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    return numbers
      .replace(/(\d{2})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1/$2')
      .replace(/(\d{4})(\d)/, '$1-$2')
      .slice(0, 18);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Empresa</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome da Empresa</FormLabel>
                  <FormControl>
                    <Input placeholder="Nome da empresa" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="cnpj"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>CNPJ</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="00.000.000/0000-00"
                      {...field}
                      onChange={(e) => field.onChange(formatCNPJ(e.target.value))}
                    />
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
                  <FormLabel>E-mail</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="empresa@exemplo.com"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Telefone</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="(11) 98765-4321"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-3">
              <FormLabel>Serviços Contratados</FormLabel>
              {services.map((service) => (
                <FormField
                  key={service.key}
                  control={form.control}
                  name={service.key as any}
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel className="font-normal cursor-pointer">
                        {service.label}
                      </FormLabel>
                    </FormItem>
                  )}
                />
              ))}
            </div>

            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Salvando...' : 'Salvar Alterações'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
