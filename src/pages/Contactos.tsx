import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Phone, Mail, MapPin, Clock, Loader2, Send } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useContactForm } from '@/hooks/use-contact-form';

// Esquema de validação
const ContactSchema = z.object({
  nome: z.string().min(3, 'Nome é obrigatório.'),
  email: z.string().email('Email inválido.'),
  telefone: z.string().min(8, 'Telefone é obrigatório.'),
  mensagem: z.string().min(10, 'A mensagem deve ter pelo menos 10 caracteres.'),
});

type ContactFormData = z.infer<typeof ContactSchema>;

const Contactos = () => {
  const { register, handleSubmit, formState: { errors }, reset } = useForm<ContactFormData>({
    resolver: zodResolver(ContactSchema),
  });
  
  const { isSubmitting, isSuccess, submitForm } = useContactForm();

  const formatPhoneNumber = (phone: string): string => {
    // Remove todos os caracteres não numéricos
    const cleaned = phone.replace(/\D/g, '');
    
    // Verifica se já começa com '258'
    if (cleaned.startsWith('258')) {
      return cleaned;
    }
    
    // Adiciona '258' se não estiver presente
    return `258${cleaned}`;
  };

  const onSubmit = async (data: ContactFormData) => {
    // Formata o telefone antes de enviar
    const formattedData = {
      ...data,
      telefone: formatPhoneNumber(data.telefone),
    };
    
    const success = await submitForm(formattedData);
    if (success) {
      reset();
    }
  };

  return (
    <div className="container mx-auto py-12 px-4">
      <h1 className="text-4xl font-bold mb-4 text-primary">Entre em Contacto</h1>
      <p className="text-lg text-muted-foreground mb-10">
        Estamos disponíveis para responder a todas as suas questões.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Informações de Contato */}
        <div className="lg:col-span-1 space-y-6">
          <InfoCard icon={Phone} title="Telefones" content="+258 84 XXX XXX / +258 82 XXX XXX" />
          <InfoCard icon={Mail} title="Email" content="info@rodauto.co.mz / inscricoes@rodauto.co.mz" />
          <InfoCard icon={MapPin} title="Endereço" content="Avenida Julius Nyerere, nº 123, Maputo" />
          <InfoCard icon={Clock} title="Horário" content="Seg-Sex: 08:00 - 18:00 | Sáb: 08:00 - 13:00" />
        </div>

        {/* Formulário de Contato */}
        <Card className="lg:col-span-2 p-6 shadow-lg">
          <CardHeader className="p-0 mb-6">
            <CardTitle className="text-2xl">Envie-nos uma Mensagem</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Input placeholder="Nome completo" {...register('nome')} disabled={isSubmitting} />
                {errors.nome && <p className="text-sm text-destructive">{errors.nome.message}</p>}
              </div>
              
              <div className="space-y-2">
                <Input type="email" placeholder="Email" {...register('email')} disabled={isSubmitting} />
                {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
              </div>
              
              <div className="space-y-2">
                <Input placeholder="Telefone (Ex: 84xxxxxxx)" {...register('telefone')} disabled={isSubmitting} />
                {errors.telefone && <p className="text-sm text-destructive">{errors.telefone.message}</p>}
              </div>
              
              <div className="space-y-2">
                <Textarea placeholder="Sua mensagem..." rows={5} {...register('mensagem')} disabled={isSubmitting} />
                {errors.mensagem && <p className="text-sm text-destructive">{errors.mensagem.message}</p>}
              </div>
              
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                {isSubmitting ? 'A Enviar...' : 'Enviar Mensagem'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

const InfoCard: React.FC<{ icon: React.ElementType, title: string, content: string }> = ({ icon: Icon, title, content }) => (
    <Card className="p-4">
        <div className="flex items-start space-x-4">
            <Icon size={24} className="text-primary mt-1 flex-shrink-0" />
            <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground whitespace-pre-line">{content}</p>
            </div>
        </div>
    </Card>
);

export default Contactos;