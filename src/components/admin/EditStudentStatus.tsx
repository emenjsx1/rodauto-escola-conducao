import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar as CalendarIcon, Loader2, Save, Info } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { EnrollmentData, ExamStatus, FinalStatus } from '@/types/enrollment'; // Importando tipos centralizados
import { cn } from '@/lib/utils';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format, addDays, isBefore } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';

interface EditStudentStatusProps {
  enrollment: EnrollmentData; // Usando o tipo completo que inclui start_date, total_price, amount_paid, etc.
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (updatedEnrollment: EnrollmentData) => void;
  // Adicionado contagem de aulas para validação
  theoreticalClassesCount: number;
  practicalClassesCount: number;
}

const EXAM_STATUS_OPTIONS: { value: ExamStatus, label: string }[] = [
  { value: 'pending', label: 'Pendente' },
  { value: 'approved', label: 'Aprovado' },
  { value: 'rejected', label: 'Reprovado' },
];

const FINAL_STATUS_OPTIONS: { value: FinalStatus, label: string }[] = [
  { value: 'em_curso', label: 'Em Curso' },
  { value: 'concluido', label: 'Concluído' },
  { value: 'reprovado', label: 'Reprovado' },
];

const EditStudentStatus: React.FC<EditStudentStatusProps> = ({ 
    enrollment, 
    isOpen, 
    onClose, 
    onUpdate,
    theoreticalClassesCount,
    practicalClassesCount
}) => {
  // Inicializa o estado com os dados da inscrição
  const [formData, setFormData] = useState<Partial<EnrollmentData>>(enrollment);
  const [isSaving, setIsSaving] = useState(false);

  React.useEffect(() => {
    setFormData(enrollment);
  }, [enrollment]);

  // O campo pode ser qualquer chave de EnrollmentData
  const handleChange = (field: keyof EnrollmentData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleDateChange = (field: keyof EnrollmentData, date: Date | undefined) => {
    // Armazena a data como ISO string ou null
    handleChange(field, date ? date.toISOString() : null);
  };

  const isFullyPaid = enrollment.amount_paid >= enrollment.total_price && enrollment.payment_status === 'approved';
  const hasCompletedTheoreticalClasses = theoreticalClassesCount >= 40;
  const hasCompletedPracticalClasses = practicalClassesCount >= 27;
  
  // Regra de 30 dias (usando 30 dias corridos como proxy para 30 dias úteis)
  const startDate = formData.start_date ? new Date(formData.start_date) : null;
  const minTheoreticalExamDate = startDate ? addDays(startDate, 30) : null;
  // Verifica se a data atual é ANTES da data mínima (se for, a restrição NÃO foi atendida)
  const isTimeConstraintMet = minTheoreticalExamDate && isBefore(new Date(), minTheoreticalExamDate); 

  // Regra: Não pode agendar exame teórico sem pagamento total e 40 aulas teóricas
  const canScheduleTheoreticalExam = isFullyPaid && hasCompletedTheoreticalClasses && (!minTheoreticalExamDate || !isTimeConstraintMet);
  
  // Regra: Não pode agendar exame prático sem pagamento total, aprovação no teórico e 27 aulas práticas
  const theoreticalExamApproved = enrollment.theoretical_exam_status === 'approved';
  const canSchedulePracticalExam = isFullyPaid && theoreticalExamApproved && hasCompletedPracticalClasses;


  const handleSubmit = async () => {
    setIsSaving(true);
    
    // Função auxiliar para garantir que valores vazios sejam null
    const cleanValue = (value: any) => (value === '' || value === undefined || value === null) ? null : value;

    // Prepara os dados para o Supabase
    const updatePayload: Partial<EnrollmentData> = {
      start_date: cleanValue(formData.start_date),
      theoretical_exam_status: cleanValue(formData.theoretical_exam_status) as ExamStatus | null,
      theoretical_exam_date: cleanValue(formData.theoretical_exam_date),
      // Garante que a pontuação seja um número ou null
      theoretical_exam_score: cleanValue(formData.theoretical_exam_score) ? Number(formData.theoretical_exam_score) : null,
      practical_exam_status: cleanValue(formData.practical_exam_status) as ExamStatus | null,
      practical_exam_date: cleanValue(formData.practical_exam_date),
      // Garante que a pontuação seja um número ou null
      practical_exam_score: cleanValue(formData.practical_exam_score) ? Number(formData.practical_exam_score) : null,
      final_status: cleanValue(formData.final_status) as FinalStatus | null,
    };

    try {
      const { data, error } = await supabase
        .from('enrollments')
        .update(updatePayload)
        .eq('id', enrollment.id)
        .select()
        .single();

      if (error) throw error;

      toast.success("Status do aluno atualizado com sucesso!");
      onUpdate(data as EnrollmentData);
      onClose();
    } catch (error) {
      console.error('Erro ao salvar status do aluno:', error);
      toast.error("Erro ao salvar as alterações. Verifique o formato das datas e pontuações.");
    } finally {
      setIsSaving(false);
    }
  };

  const renderDateField = (field: keyof EnrollmentData, label: string, disabled: boolean) => {
    // Converte a string ISO para objeto Date para o componente Calendar
    const dateValue = formData[field] ? new Date(formData[field] as string) : undefined;
    
    return (
      <div className="space-y-2">
        <Label>{label}</Label>
        <Popover>
          <PopoverTrigger asChild disabled={disabled}>
            <Button
              variant={"outline"}
              className={cn(
                "w-full justify-start text-left font-normal",
                !dateValue && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {dateValue ? format(dateValue, "PPP", { locale: ptBR }) : "Selecione a data"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={dateValue}
              onSelect={(date) => handleDateChange(field, date)}
              initialFocus
              locale={ptBR}
            />
          </PopoverContent>
        </Popover>
      </div>
    );
  };

  const renderStatusSelect = (field: keyof EnrollmentData, label: string, options: { value: string, label: string }[], disabled: boolean) => (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Select
        value={formData[field] as string || 'pending'}
        onValueChange={(value) => handleChange(field, value)}
        disabled={disabled}
      >
        <SelectTrigger>
          <SelectValue placeholder={`Status do ${label}`} />
        </SelectTrigger>
        <SelectContent>
          {options.map(opt => (
            <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  const renderScoreInput = (field: keyof EnrollmentData, label: string, disabled: boolean) => {
    // CORREÇÃO 1: Garante que o valor passado para o Input seja string ou number.
    // Se for null/undefined, usa string vazia.
    const value = formData[field];
    const inputValue = (value !== null && value !== undefined) ? String(value) : '';

    return (
      <div className="space-y-2">
        <Label htmlFor={field}>Pontuação (0-100)</Label>
        <Input
          id={field}
          type="number"
          value={inputValue}
          onChange={(e) => handleChange(field, e.target.value)}
          min={0}
          max={100}
          disabled={disabled}
        />
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Editar Status do Aluno: {enrollment.full_name}</DialogTitle>
        </DialogHeader>
        
        <div className="grid gap-6 py-4">
          
          {/* Alertas de Bloqueio */}
          {!isFullyPaid && (
            <div className="p-3 bg-destructive/10 border border-destructive/50 rounded-lg text-sm flex items-start space-x-2">
                <Info className="h-4 w-4 mt-1 flex-shrink-0 text-destructive" />
                <p>O aluno não pode agendar exames (teórico ou prático) sem o pagamento total aprovado.</p>
            </div>
          )}

          {/* Data de Início */}
          <div className="border-b pb-4">
            <h3 className="text-lg font-semibold mb-3">Início do Curso</h3>
            {renderDateField('start_date', 'Data de Início do Curso', isSaving)}
            <p className="text-xs text-muted-foreground mt-1">Esta data é usada para calcular o período mínimo de 30 dias para o exame teórico.</p>
          </div>

          {/* Status Final */}
          <div className="border-b pb-4">
            <h3 className="text-lg font-semibold mb-3">Status Final do Curso</h3>
            {renderStatusSelect('final_status', 'Status Final', FINAL_STATUS_OPTIONS, isSaving)}
          </div>

          {/* Exame Teórico */}
          <div className="border-b pb-4">
            <h3 className="text-lg font-semibold mb-3 flex justify-between items-center">
                Exame Teórico
                <Badge variant={hasCompletedTheoreticalClasses ? 'success' : 'destructive'}>
                    Aulas Teóricas: {theoreticalClassesCount}/40
                </Badge>
            </h3>
            
            {!canScheduleTheoreticalExam && isFullyPaid && (
                <div className="p-3 bg-warning/10 border border-warning/50 rounded-lg text-sm flex items-start space-x-2 mb-3">
                    <Info className="h-4 w-4 mt-1 flex-shrink-0 text-warning" />
                    <p>Agendamento bloqueado: 
                        {!hasCompletedTheoreticalClasses && ' O aluno precisa de 40 aulas teóricas concluídas.'}
                        {hasCompletedTheoreticalClasses && isTimeConstraintMet && ` O aluno deve esperar até ${minTheoreticalExamDate ? format(minTheoreticalExamDate, 'dd/MM/yyyy', { locale: ptBR }) : 'N/A'} (30 dias após o início).`}
                    </p>
                </div>
            )}

            <div className="grid grid-cols-3 gap-4">
              {renderStatusSelect('theoretical_exam_status', 'Status', EXAM_STATUS_OPTIONS, isSaving)}
              {/* A data do exame teórico só pode ser definida se os requisitos forem atendidos */}
              {renderDateField('theoretical_exam_date', 'Data do Exame', isSaving || !canScheduleTheoreticalExam)}
              {renderScoreInput('theoretical_exam_score', 'Pontuação (0-100)', isSaving)}
            </div>
          </div>

          {/* Exame Prático */}
          <div>
            <h3 className="text-lg font-semibold mb-3 flex justify-between items-center">
                Exame Prático
                <Badge variant={hasCompletedPracticalClasses ? 'success' : 'destructive'}>
                    Aulas Práticas: {practicalClassesCount}/27
                </Badge>
            </h3>
            
            {!canSchedulePracticalExam && isFullyPaid && theoreticalExamApproved && (
                <div className="p-3 bg-warning/10 border border-warning/50 rounded-lg text-sm flex items-start space-x-2 mb-3">
                    <Info className="h-4 w-4 mt-1 flex-shrink-0 text-warning" />
                    <p>Agendamento bloqueado: O aluno precisa de 27 aulas práticas concluídas.</p>
                </div>
            )}
            
            {!theoreticalExamApproved && isFullyPaid && (
                <div className="p-3 bg-destructive/10 border border-destructive/50 rounded-lg text-sm flex items-start space-x-2 mb-3">
                    <Info className="h-4 w-4 mt-1 flex-shrink-0 text-destructive" />
                    <p>Agendamento bloqueado: O aluno precisa ser APROVADO no exame teórico primeiro.</p>
                </div>
            )}

            <div className="grid grid-cols-3 gap-4">
              {renderStatusSelect('practical_exam_status', 'Status', EXAM_STATUS_OPTIONS, isSaving)}
              {/* A data do exame prático só pode ser definida se os requisitos forem atendidos */}
              {renderDateField('practical_exam_date', 'Data do Exame', isSaving || !canSchedulePracticalExam)}
              {renderScoreInput('practical_exam_score', 'Pontuação (0-100)', isSaving)}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={isSaving}>
            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Salvar Alterações
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditStudentStatus;