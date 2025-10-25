import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Save, Calendar as CalendarIcon } from 'lucide-react';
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

export type ClassFormData = z.infer<typeof ClassSchema>;

interface ClassFormProps {
  initialData?: ClassData & { student_code?: string };
  onSubmit: (data: ClassFormData) => Promise<void>;
  isSubmitting: boolean;
  onClose: () => void;
}

// Mock de tópicos para simplificar a entrada
const MOCK_TOPICS = {
    teorica: ['Sinais de Trânsito', 'Regras de Prioridade', 'Primeiros Socorros', 'Mecânica Básica'],
    pratica: ['Manobras de Estacionamento', 'Condução em Cidade', 'Condução em Estrada', 'Controle de Embraiagem'],
};

const ClassForm: React.FC<ClassFormProps> = ({ initialData, onSubmit, isSubmitting, onClose }) => {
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
  const [studentName, setStudentName] = useState(initialData?.student_code ? 'Carregando...' : '');
  const [isSearchingStudent, setIsSearchingStudent] = useState(false);

  // Efeito para buscar o ID da inscrição pelo código do aluno
  useEffect(() => {
    if (studentCodeInput.length > 4) {
      const searchStudent = async () => {
        setIsSearchingStudent(true);
        setStudentName('');
        setValue('enrollment_id', '');

        try {
          const { data, error } = await supabase
            .from('enrollments')
            .select('id, full_name')
            .eq('student_code', studentCodeInput.toUpperCase())
            .single();

          if (error && error.code === 'PGRST116') {
            setStudentName('Código não encontrado.');
            toast.warning('Código de estudante não encontrado.');
            return;
          }
          if (error) throw error;

          setStudentName(data.full_name);
          setValue('enrollment_id', data.id, { shouldValidate: true });
        } catch (err) {
          console.error('Erro ao buscar aluno:', err);
          setStudentName('Erro na busca.');
        } finally {
          setIsSearchingStudent(false);
        }
      };
      
      // Apenas busca se for um novo agendamento ou se o código for diferente do inicial
      if (!initialData || initialData.student_code !== studentCodeInput) {
        searchStudent();
      } else if (initialData) {
        setStudentName(initialData.student_code); // Se for edição, mantém o código como nome temporário
        setValue('enrollment_id', initialData.enrollment_id);
      }
    } else if (!initialData) {
        setStudentName('');
        setValue('enrollment_id', '');
    }
  }, [studentCodeInput, initialData, setValue]);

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
                disabled={isSubmitting || !!initialData} // Não permite mudar o aluno na edição
            />
            <Button type="button" variant="outline" disabled>
                {isSearchingStudent ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Buscar'}
            </Button>
        </div>
        {watchedEnrollmentId ? (
            <p className="text-sm text-green-600 flex items-center">
                <CheckCircle className="h-4 w-4 mr-1" /> Aluno encontrado: <span className="font-semibold ml-1">{studentName}</span>
            </p>
        ) : (
            <p className="text-sm text-destructive">{studentName || errors.enrollment_id?.message}</p>
        )}
      </div>

      {/* Tipo e Tópico */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="class_type">Tipo de Aula</Label>
          <Select
            value={watchedClassType}
            onValueChange={(value) => setValue('class_type', value as ClassType, { shouldValidate: true })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione o Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="teorica">Teórica</SelectItem>
              <SelectItem value="pratica">Prática</SelectItem>
            </SelectContent>
          </Select>
          {errors.class_type && <p className="text-sm text-destructive">{errors.class_type.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="topic">Tópico</Label>
          <Select
            value={getValues('topic')}
            onValueChange={(value) => setValue('topic', value, { shouldValidate: true })}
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
            <PopoverTrigger asChild>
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
          <Input id="notes" placeholder="Observações do instrutor" {...register('notes')} />
        </div>
      </div>

      <div className="flex justify-end space-x-4 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting || !watchedEnrollmentId}>
          {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          {initialData ? 'Salvar Alterações' : 'Agendar Aula'}
        </Button>
      </div>
    </form>
  );
};

export default ClassForm;