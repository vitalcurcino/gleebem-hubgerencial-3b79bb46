import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useState } from 'react';

const companySchema = z.object({
  name: z.string().min(1, 'Nome da empresa é obrigatório'),
  cnpj: z.string().min(14, 'CNPJ inválido'),
  services: z.object({
    telemedicina_basica: z.boolean().default(false),
    telemedicina_intermediaria: z.boolean().default(false),
    telemedicina_premium: z.boolean().default(false),
    rede_saude_familiar: z.boolean().default(false),
    seguro_ap: z.boolean().default(false),
    seguro_plano_funeral: z.boolean().default(false),
    plano_odontologico: z.boolean().default(false),
    checkup_medico_anual: z.boolean().default(false),
  }),
});

type CompanyFormData = z.infer<typeof companySchema>;

interface CreateCompanyDialogProps {
  onCompanyCreated: () => void;
}

const services = [
  { key: 'telemedicina_basica', label: 'Telemedicina Básica' },
  { key: 'telemedicina_intermediaria', label: 'Telemedicina Intermediária' },
  { key: 'telemedicina_premium', label: 'Telemedicina Premium' },
  { key: 'rede_saude_familiar', label: 'Rede de Saúde Familiar' },
  { key: 'seguro_ap', label: 'Seguro AP' },
  { key: 'seguro_plano_funeral', label: 'Seguro + Plano Funeral' },
  { key: 'plano_odontologico', label: 'Plano Odontológico' },
  { key: 'checkup_medico_anual', label: 'CheckUp Médico Anual' },
];

export function CreateCompanyDialog({ onCompanyCreated }: CreateCompanyDialogProps) {
  const [loading, setLoading] = useState(false);

  const form = useForm<CompanyFormData>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: '',
      cnpj: '',
      services: {
        telemedicina_basica: false,
        telemedicina_intermediaria: false,
        telemedicina_premium: false,
        rede_saude_familiar: false,
        seguro_ap: false,
        seguro_plano_funeral: false,
        plano_odontologico: false,
        checkup_medico_anual: false,
      },
    },
  });

  const handleSubmit = async (data: CompanyFormData) => {
    setLoading(true);
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) {
        throw new Error('Você precisa estar logado');
      }

      const { error } = await supabase.from('companies').insert({
        name: data.name,
        cnpj: data.cnpj,
        user_id: session.session.user.id,
        services_telemedicina_basica: data.services.telemedicina_basica,
        services_telemedicina_intermediaria: data.services.telemedicina_intermediaria,
        services_telemedicina_premium: data.services.telemedicina_premium,
        services_rede_saude_familiar: data.services.rede_saude_familiar,
        services_seguro_ap: data.services.seguro_ap,
        services_seguro_plano_funeral: data.services.seguro_plano_funeral,
        services_plano_odontologico: data.services.plano_odontologico,
        services_checkup_medico_anual: data.services.checkup_medico_anual,
      });

      if (error) throw error;

      toast.success('Empresa criada com sucesso!');
      form.reset();
      onCompanyCreated();
    } catch (error: any) {
      toast.error(error.message || 'Erro ao criar empresa');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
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
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '');
                    field.onChange(value);
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-4">
          <FormLabel>Serviços Contratados</FormLabel>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {services.map((service) => (
              <FormField
                key={service.key}
                control={form.control}
                name={`services.${service.key as keyof CompanyFormData['services']}`}
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel className="font-normal cursor-pointer">
                        {service.label}
                      </FormLabel>
                    </div>
                  </FormItem>
                )}
              />
            ))}
          </div>
        </div>

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Criando...' : 'Criar Empresa'}
        </Button>
      </form>
    </Form>
  );
}
