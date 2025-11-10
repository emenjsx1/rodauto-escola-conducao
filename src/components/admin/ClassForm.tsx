import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Save, Calendar as CalendarIcon, CheckCircle, Info, Trash2 } from 'lucide-react';
import { ClassData } from '@/hooks/use-student-classes';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

// Tipos de Status e Aula
type ClassType = 'teorica' | 'pratica';
type ClassStatus = 'agendada' | 'concluida' | 'cancelada';

// Esquema de validação
const ClassSchema = z.object({
  enrollment_id: z.string().min(1, 'O ID da Inscrição é obrigatório.'),
  class_type: z.enum(['teorica', 'pratica'], { required_error: 'Selecione o tipo de aula.' }),
  topic: z.string().min(5, 'O tópico é obrigatório.'),
  class_date: z.date({ required_error: 'A data e hora da aula são obrigatórias.' }),
  status: z.enum(['agendada', 'concluida', 'cancelada'], { required_error: 'Selecione o status.' }),
  notes: z.string().optional(),
});

export type ClassFormData = z.infer<typeof ClassSchema>; // Corrigido para ClassSchema

interface ClassFormProps {
  initialData?: ClassData & { student_code?: string };
  onSubmit: (data: ClassFormData) => Promise<void>;
  isSubmitting: boolean;
  onClose: () => void;
  onDelete?: (id: string) => Promise<void>; // Nova prop para exclusão
}

// Mock de tópicos para simplificar a entrada
const MOCK_TOPICS = {
    teorica: ['Sinais de Trânsito', 'Regras de Prioridade', 'Primeiros Socorros', 'Mecânica Básica', 'Legislação'],
    pratica: ['Manobras de Estacionamento', 'Condução em Cidade', 'Condução em Estrada', 'Controle de Embraiagem', 'Revisão Geral'],
};

const ClassForm: React.FC<ClassFormProps> = ({ initialData, onSubmit, isSubmitting, onClose, onDelete }) => {
  const { register, handleSubmit, formState: { errors }, setValue, watch, getValues } = useForm<ClassFormData>({
    resolver: zodResolver(ClassSchema),
    defaultValues: {
      enrollment_id: initialData?.enrollment_id || '',
      class_type: initialData?.class_type || 'teorica',
      topic: initialData?.topic || '',
      class_date: initialData?.class_date ? new Date(initialData.class_date) : undefined,
      status: initialData?.status || 'agendada',
      notes: initialData?.notes || '',
    },
  });

  const watchedClassType = watch('class_type');
  const watchedClassDate = watch('class_date');
  const watchedEnrollmentId = watch('enrollment_id');
  const [studentCodeInput, setStudentCodeInput] = useState(initialData?.student_code || '');
  const [studentInfo, setStudentInfo] = useState<{ name: string, isFullyPaid: boolean, theoreticalCount: number, theoreticalApproved: boolean } | null>(null);
  const [isSearchingStudent, setIsSearchingStudent] = useState(false);

  // Efeito para buscar o ID da inscrição, status de pagamento e contagem de aulas
  useEffect(() => {
    const code = studentCodeInput.trim().toUpperCase();
    // Se estiver editando, usamos o ID da inscrição para buscar os dados
    const idToSearch = initialData?.enrollment_id || (watchedEnrollmentId.length > 0 ? watchedEnrollmentId : null);

    // Se estiver editando, usamos o ID da inscrição para buscar os dados
    if (initialData?.enrollment_id) {
        // Se estiver editando, garantimos que o ID da inscrição esteja no formulário
        setValue('enrollment_id', initialData.enrollment_id);
    }

    if (code.length > 4 || idToSearch) {
      const searchStudent = async () => {
        setIsSearchingStudent(true);
        setStudentInfo(null);
        
        let query = supabase
            .from('enrollments')
            .select(`
                id, full_name, payment_status, total_price, amount_paid, theoretical_exam_status, student_code,
                classes(class_type, status)
            `);
        
        // Prioriza a busca pelo ID se estiver editando
        if (initialData?.enrollment_id) {
            query = query.eq('id', initialData.enrollment_id);
        } else {
            query = query.eq('student_code', code);
        }
        
        const { data, error } = await query.maybeSingle(); // Usar maybeSingle para lidar com 0 resultados

        if (error) {
            console.error("DB Query Error:", error);
            toast.error('Erro ao buscar dados do aluno.');
            setIsSearchingStudent(false);
            return;
        }
        
        if (!data) {
          setStudentInfo({ name: 'Código não encontrado.', isFullyPaid: false, theoreticalCount: 0, theoreticalApproved: false });
          if (!initialData) { // Só mostra o warning se for uma nova aula
            toast.warning('Código de estudante não encontrado.');
          }
          setValue('enrollment_id', '');
          setIsSearchingStudent(false);
          return;
        }

        const isFullyPaid = data.amount_paid >= data.total_price && data.payment_status === 'approved';
        const theoreticalCount = data.classes.filter((c: any) => c.class_type === 'teorica' && c.status === 'concluida').length;
        const theoreticalApproved = data.theoretical_exam_status === 'approved';

        setStudentInfo({ 
            name: data.full_name, 
            isFullyPaid, 
            theoreticalCount,
            theoreticalApproved
        });
        setValue('enrollment_id', data.id, { shouldValidate: true });
        setStudentCodeInput(data.student_code); // Garante que o input reflita o código
        setIsSearchingStudent(false);
      }
      
      searchStudent();
    } else {
        setStudentInfo(null);
        setValue('enrollment_id', '');
    }
  }, [studentCodeInput, initialData, setValue, watchedEnrollmentId]);

  const handleDateChange = (date: Date | undefined) => {
    if (date) {
        // Combina a data selecionada com a hora atual (ou 10:00 AM se for novo)
        const existingDate = watchedClassDate || new Date();
        const newDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), existingDate.getHours(), existingDate.getMinutes());
        setValue('class_date', newDate, { shouldValidate: true });
    } else {
        setValue('class_date', undefined, { shouldValidate: true });
    }
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = e.target.value; // HH:mm
    const [hours, minutes] = time.split(':').map(Number);
    
    const date = watchedClassDate || new Date();
    date.setHours(hours, minutes, 0, 0);
    
    setValue('class_date', date, { shouldValidate: true });
  };
  
  // Regra de Bloqueio: Aulas Práticas
  const isReadyToSchedulePractical = studentInfo?.isFullyPaid && studentInfo?.theoreticalApproved && studentInfo.theoreticalCount >= 40;
  const isPracticalBlocked = watchedClassType === 'pratica' && !isReadyToSchedulePractical;
  
  // Bloqueia o formulário se for uma nova aula prática e as condições não forem atendidas
  const isBlocked = !initialData && isPracticalBlocked;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Aluno Lookup */}
      <div className="space-y-2 border-b pb-4">
        <Label htmlFor="student_code">Código do Estudante</Label>
        <div className="flex space-x-2">
            <Input 
                id="student_code" 
                placeholder="RDA-2025-XXXX" 
                value={studentCodeInput}
                onChange={(e) => setStudentCodeInput(e.target.value.toUpperCase())}
                disabled={isSubmitting || !!initialData || isSearchingStudent} // Não permite mudar o aluno na edição
            />
            <Button type="button" variant="outline" disabled={true}>
                {isSearchingStudent ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Buscar'}
            </Button>
        </div>
        {isSearchingStudent && (
            <p className="text-sm text-muted-foreground flex items-center">
                <Loader2 className="h-4 w-4 mr-1 animate-spin" /> Buscando aluno...
            </p>
        )}
        {!isSearchingStudent && watchedEnrollmentId && studentInfo ? (
            <p className="text-sm text-green-600 flex items-center">
                <CheckCircle className="h-4 w-4 mr-1" /> Aluno encontrado: <span className="font-semibold ml-1">{studentInfo.name}</span>
                <span className="ml-4 text-xs text-muted-foreground">Aulas Teóricas Concluídas: {studentInfo.theoreticalCount}/40</span>
            </p>
        ) : (
            !isSearchingStudent && errors.enrollment_id?.message && <p className="text-sm text-destructive">{errors.enrollment_id.message}</p>
        )}
      </div>

      {/* Alerta de Bloqueio Prático */}
      {isBlocked && (
        <div className="p-3 bg-destructive/10 border border-destructive/50 rounded-lg text-sm flex items-start space-x-2">
            <Info className="h-4 w-4 mt-1 flex-shrink-0 text-destructive" />
            <p>
                Agendamento de Aulas Práticas bloqueado. O aluno precisa ter: 
                {!studentInfo?.isFullyPaid && ' Pagamento Total Aprovado; '}
                {studentInfo?.isFullyPaid && studentInfo.theoreticalCount < 40 && ` 40 Aulas Teóricas Concluídas (${studentInfo.theoreticalCount}/40); `}
                {studentInfo?.isFullyPaid && studentInfo.theoreticalCount >= 40 && !studentInfo.theoreticalApproved && ' Exame Teórico Aprovado.'}
            </p>
        </div>
      )}

      {/* Tipo e Tópico */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="class_type">Tipo de Aula</Label>
          <Select
            value={watchedClassType}
            onValueChange={(value) => setValue('class_type', value as ClassType, { shouldValidate: true })}
            disabled={isBlocked}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione o Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="teorica">Teórica</SelectItem>
              <SelectItem value="pratica" disabled={isBlocked}>Prática</SelectItem>
            </SelectContent>
          </Select>
          {errors.class_type && <p className="text-sm text-destructive">{errors.class_type.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="topic">Tópico</Label>
          <Select
            value={getValues('topic')}
            onValueChange={(value) => setValue('topic', value, { shouldValidate: true })}
            disabled={isBlocked}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione o Tópico" />
            </SelectTrigger>
            <SelectContent>
              {MOCK_TOPICS[watchedClassType].map(t => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.topic && <p className="text-sm text-destructive">{errors.topic.message}</p>}
        </div>
      </div>

      {/* Data e Hora */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Data da Aula</Label>
          <Popover>
            <PopoverTrigger asChild disabled={isBlocked}>
              <Button
                variant={"outline"}
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !watchedClassDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {watchedClassDate ? format(watchedClassDate, "PPP", { locale: ptBR }) : "Selecione a data"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={watchedClassDate}
                onSelect={handleDateChange}
                initialFocus
                locale={ptBR}
              />
            </PopoverContent>
          </Popover>
          {errors.class_date && <p className="text-sm text-destructive">{errors.class_date.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="time">Hora da Aula</Label>
          <Input 
            id="time" 
            type="time" 
            defaultValue={watchedClassDate ? format(watchedClassDate, 'HH:mm') : '10:00'}
            onChange={handleTimeChange}
            disabled={isBlocked}
          />
        </div>
      </div>

      {/* Status e Notas */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select
            value={getValues('status')}
            onValueChange={(value) => setValue('status', value as ClassStatus, { shouldValidate: true })}
            disabled={isBlocked}
          >
            <SelectTrigger>
              <SelectValue placeholder="Status da Aula" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="agendada">Agendada</SelectItem>
              <SelectItem value="concluida">Concluída</SelectItem>
              <SelectItem value="cancelada">Cancelada</SelectItem>
            </SelectContent>
          </Select>
          {errors.status && <p className="text-sm text-destructive">{errors.status.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="notes">Notas (Opcional)</Label>
          <Input id="notes" placeholder="Observações do instrutor" {...register('notes')} disabled={isBlocked} />
        </div>
      </div>

      <div className="flex justify-between pt-4 border-t">
        {initialData && onDelete && (
            <Button 
                type="button" 
                variant="destructive" 
                onClick={() => onDelete(initialData.id)}
                disabled={isSubmitting}
            >
                <Trash2 className="h-4 w-4 mr-2" />
                Deletar Aula
            </Button>
        )}
        <div className={cn("flex space-x-4", !initialData && 'w-full justify-end')}>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting || !watchedEnrollmentId || isBlocked}>
            {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            {initialData ? 'Salvar Alterações' : 'Agendar Aula'}
            </Button>
        </div>
      </div>
    </form>
  );
};

export default ClassForm;