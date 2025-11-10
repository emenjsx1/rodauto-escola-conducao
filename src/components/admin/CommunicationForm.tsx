import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Send, Search, Info, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { sendNotificationEmail } from '@/integrations/supabase/functions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EMAIL_TEMPLATES, getTemplateContent } from '@/lib/email-templates';

// Esquema de validação
const CommunicationSchema = z.object({
  studentCode: z.string().min(5, 'O código do estudante é obrigatório.'),
  subject: z.string().min(5, 'O assunto é obrigatório.'),
  message: z.string().min(10, 'A mensagem é obrigatória.'),
  templateId: z.string().optional(), // Novo campo para o template
});

type CommunicationFormData = z.infer<typeof CommunicationSchema>;

export interface StudentDetails {
    id: string;
    full_name: string;
    email: string;
    payment_option: 'total' | 'parcelas';
    total_price: number;
    amount_paid: number;
}

const CommunicationForm: React.FC = () => {
  const { register, handleSubmit, formState: { errors }, watch, setValue, reset } = useForm<CommunicationFormData>({
    resolver: zodResolver(CommunicationSchema),
    defaultValues: {
        studentCode: '',
        subject: '',
        message: '',
        templateId: 'general_communication',
    }
  });

  const watchedStudentCode = watch('studentCode');
  const watchedTemplateId = watch('templateId');
  const [studentDetails, setStudentDetails] = useState<StudentDetails | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Função para buscar detalhes do aluno
  const fetchStudentDetails = async (code: string) => {
    if (code.length < 5) {
        setStudentDetails(null);
        return;
    }
    setIsSearching(true);
    try {
        const { data, error } = await supabase
            .from('enrollments')
            .select('id, full_name, email, payment_option, total_price, amount_paid, student_code')
            .eq('student_code', code)
            .single();

        if (error) {
            if (error.code === 'PGRST116') {
                setStudentDetails(null);
                toast.warning("Código de estudante não encontrado.");
            } else {
                throw error;
            }
        } else {
            setStudentDetails(data as StudentDetails);
        }
    } catch (error) {
        console.error('Error fetching student details:', error);
        toast.error("Erro ao buscar detalhes do aluno.");
    } finally {
        setIsSearching(false);
    }
  };

  // Efeito para buscar detalhes do aluno ao digitar o código
  useEffect(() => {
    const handler = setTimeout(() => {
        fetchStudentDetails(watchedStudentCode.toUpperCase());
    }, 500);
    return () => clearTimeout(handler);
  }, [watchedStudentCode]);
  
  // Efeito para preencher o template quando o aluno ou o templateId muda
  useEffect(() => {
    if (studentDetails && watchedTemplateId && watchedTemplateId !== 'general_communication') {
        const { subject, message } = getTemplateContent(watchedTemplateId, studentDetails);
        setValue('subject', subject);
        setValue('message', message);
    } else if (watchedTemplateId === 'general_communication') {
        // Limpa se for comunicação geral
        setValue('subject', '');
        setValue('message', '');
    }
  }, [watchedTemplateId, studentDetails, setValue]);


  const onSubmit = async (data: CommunicationFormData) => {
    if (!studentDetails) {
        toast.error("Selecione um aluno válido antes de enviar.");
        return;
    }
    
    setIsSubmitting(true);

    try {
        const success = await sendNotificationEmail({
            to: studentDetails.email,
            subject: data.subject,
            body: data.message,
        });

        if (success) {
            toast.success(`E-mail enviado com sucesso para ${studentDetails.full_name}!`);
            // Limpa o formulário, mantendo o código do aluno para facilitar envios múltiplos
            reset({ 
                studentCode: data.studentCode,
                subject: '',
                message: '',
                templateId: 'general_communication',
            }); 
            setStudentDetails(null); // Força a re-busca se o código for alterado
        } else {
            toast.error("Falha ao enviar o e-mail. Verifique a Edge Function.");
        }

    } catch (error) {
        console.error('Erro ao enviar e-mail personalizado:', error);
        toast.error("Erro desconhecido ao enviar e-mail.");
    } finally {
        setIsSubmitting(false);
    }
  };

  const isPaymentPartialAndPending = studentDetails?.payment_option === 'parcelas' && studentDetails.amount_paid < studentDetails.total_price;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="studentCode">Código do Estudante</Label>
        <Input 
          id="studentCode" 
          placeholder="RDA-2025-XXXX" 
          {...register('studentCode')} 
          disabled={isSubmitting}
        />
        {errors.studentCode && <p className="text-sm text-destructive">{errors.studentCode.message}</p>}
      </div>

      {isSearching && (
        <p className="text-sm text-muted-foreground flex items-center">
            <Loader2 className="h-4 w-4 mr-1 animate-spin" /> Buscando aluno...
        </p>
      )}

      {studentDetails && (
        <div className="p-4 border rounded-lg bg-muted/50 space-y-2">
            <p className="font-semibold text-primary">Aluno Selecionado:</p>
            <p className="text-sm">Nome: <span className="font-medium">{studentDetails.full_name}</span></p>
            <p className="text-sm">Email: <span className="font-medium">{studentDetails.email}</span></p>
            
            {isPaymentPartialAndPending && (
                <div className="pt-2 border-t mt-2">
                    <p className="text-sm text-warning flex items-center">
                        <Info className="h-4 w-4 mr-1" /> Pagamento Parcial Pendente: {(studentDetails.total_price - studentDetails.amount_paid).toLocaleString('pt-MZ')} MZN
                    </p>
                </div>
            )}
        </div>
      )}
      
      {!studentDetails && watchedStudentCode.length >= 5 && !isSearching && (
        <div className="p-3 bg-destructive/10 border border-destructive/50 rounded-lg text-sm flex items-start space-x-2">
            <Info className="h-4 w-4 mt-1 flex-shrink-0 text-destructive" />
            <p>Nenhum aluno encontrado com este código.</p>
        </div>
      )}
      
      {/* Template Selector */}
      <div className="space-y-2 pt-4 border-t">
        <Label htmlFor="templateId" className="flex items-center font-semibold">
            <Mail className="h-4 w-4 mr-2" /> Selecionar Template
        </Label>
        <Select
            value={watchedTemplateId}
            onValueChange={(value) => setValue('templateId', value, { shouldValidate: false })}
            disabled={isSubmitting || !studentDetails}
        >
            <SelectTrigger>
                <SelectValue placeholder="Selecione um template de comunicação" />
            </SelectTrigger>
            <SelectContent>
                {EMAIL_TEMPLATES.map(t => {
                    // Desabilita o template de 2ª parcela se o aluno não tiver pagamento parcial pendente
                    const isDisabled = t.requiresPartialPayment && !isPaymentPartialAndPending;
                    return (
                        <SelectItem key={t.id} value={t.id} disabled={isDisabled}>
                            {t.label} {isDisabled && '(Não Aplicável)'}
                        </SelectItem>
                    );
                })}
            </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="subject">Assunto do E-mail</Label>
        <Input 
          id="subject" 
          placeholder="Assunto da comunicação" 
          {...register('subject')} 
          disabled={isSubmitting || !studentDetails}
        />
        {errors.subject && <p className="text-sm text-destructive">{errors.subject.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="message">Mensagem (Use quebras de linha para formatar o texto)</Label>
        <Textarea 
          id="message" 
          placeholder="Escreva a mensagem completa aqui..." 
          rows={8}
          {...register('message')} 
          disabled={isSubmitting || !studentDetails}
        />
        {errors.message && <p className="text-sm text-destructive">{errors.message.message}</p>}
      </div>

      <Button type="submit" className="w-full" disabled={isSubmitting || !studentDetails}>
        {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
        Enviar E-mail para {studentDetails?.full_name.split(' ')[0] || 'Aluno'}
      </Button>
    </form>
  );
};

export default CommunicationForm;