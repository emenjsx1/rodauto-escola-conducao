import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Send, Search, Info, Mail, User } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { sendNotificationEmail } from '@/integrations/supabase/functions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EMAIL_TEMPLATES, getTemplateContent } from '@/lib/email-templates';

// Esquema de validação
const CommunicationSchema = z.object({
  studentCode: z.string().min(3, 'Digite pelo menos 3 caracteres para buscar.'),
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
    student_code: string;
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
  const [searchResults, setSearchResults] = useState<(StudentDetails & { student_code: string })[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);

  // Função para buscar alunos por nome ou código
  const searchStudents = async (searchTerm: string) => {
    if (searchTerm.length < 3) {
        setSearchResults([]);
        setShowSearchResults(false);
        setStudentDetails(null);
        return;
    }

    setIsSearching(true);
    try {
        const { data, error } = await supabase
            .from('enrollments')
            .select('id, full_name, email, payment_option, total_price, amount_paid, student_code')
            .or(`full_name.ilike.%${searchTerm}%,student_code.ilike.%${searchTerm}%`)
            .limit(10);

        if (error) throw error;

        if (data && data.length > 0) {
            setSearchResults(data as (StudentDetails & { student_code: string })[]);
            setShowSearchResults(true);
            
            // Se houver apenas um resultado, seleciona automaticamente
            if (data.length === 1) {
                handleSelectStudent(data[0] as StudentDetails & { student_code: string });
            }
        } else {
            setSearchResults([]);
            setShowSearchResults(false);
            setStudentDetails(null);
        }
    } catch (error) {
        console.error('Error searching students:', error);
        toast.error("Erro ao buscar alunos.");
        setSearchResults([]);
        setShowSearchResults(false);
    } finally {
        setIsSearching(false);
    }
  };

  // Função para selecionar um aluno
  const handleSelectStudent = (student: StudentDetails & { student_code: string }) => {
    setStudentDetails(student);
    setValue('studentCode', student.student_code);
    setSearchResults([]);
    setShowSearchResults(false);
  };

  // Efeito para buscar alunos ao digitar
  useEffect(() => {
    const handler = setTimeout(() => {
        if (watchedStudentCode.trim().length >= 3) {
            searchStudents(watchedStudentCode.trim());
        } else {
            setSearchResults([]);
            setShowSearchResults(false);
            setStudentDetails(null);
        }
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
        <Label htmlFor="studentCode">Buscar Aluno (Nome ou Código)</Label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            id="studentCode" 
            placeholder="Digite o nome ou código do aluno (ex: João Silva ou RDA-2025-XXXX)" 
            {...register('studentCode')} 
            disabled={isSubmitting}
            className="pl-10"
          />
        </div>
        {errors.studentCode && <p className="text-sm text-destructive">{errors.studentCode.message}</p>}
      </div>

      {isSearching && (
        <p className="text-sm text-muted-foreground flex items-center">
            <Loader2 className="h-4 w-4 mr-1 animate-spin" /> Buscando alunos...
        </p>
      )}

      {/* Lista de resultados da busca */}
      {showSearchResults && searchResults.length > 1 && (
        <div className="border rounded-lg overflow-hidden">
          <div className="p-3 bg-muted/50 border-b">
            <p className="text-sm font-semibold">Resultados da Busca ({searchResults.length})</p>
            <p className="text-xs text-muted-foreground">Clique em um aluno para selecionar</p>
          </div>
          <div className="max-h-60 overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Código</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="text-right">Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {searchResults.map((student) => (
                  <TableRow 
                    key={student.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleSelectStudent(student)}
                  >
                    <TableCell className="font-medium">{student.full_name}</TableCell>
                    <TableCell className="font-mono text-sm">{student.student_code}</TableCell>
                    <TableCell className="text-sm">{student.email}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectStudent(student);
                        }}
                      >
                        <User className="h-4 w-4 mr-1" />
                        Selecionar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {studentDetails && (
        <div className="p-4 border rounded-lg bg-muted/50 space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-primary flex items-center">
                <User className="h-4 w-4 mr-2" /> Aluno Selecionado:
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setStudentDetails(null);
                  setValue('studentCode', '');
                  setSearchResults([]);
                  setShowSearchResults(false);
                }}
              >
                Limpar
              </Button>
            </div>
            <p className="text-sm">Nome: <span className="font-medium">{studentDetails.full_name}</span></p>
            <p className="text-sm">Código: <span className="font-mono font-medium">{studentDetails.student_code}</span></p>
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
      
      {!studentDetails && watchedStudentCode.length >= 3 && !isSearching && searchResults.length === 0 && (
        <div className="p-3 bg-destructive/10 border border-destructive/50 rounded-lg text-sm flex items-start space-x-2">
            <Info className="h-4 w-4 mt-1 flex-shrink-0 text-destructive" />
            <p>Nenhum aluno encontrado. Tente buscar por nome ou código do estudante.</p>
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