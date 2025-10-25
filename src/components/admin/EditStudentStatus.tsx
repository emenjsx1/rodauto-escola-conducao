import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar as CalendarIcon, Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { EnrollmentData } from '@/hooks/use-student-enrollment';
import { cn } from '@/lib/utils';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface EditStudentStatusProps {
  enrollment: EnrollmentData;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (updatedEnrollment: EnrollmentData) => void;
}

type ExamStatus = 'pending' | 'approved' | 'rejected';
type FinalStatus = 'em_curso' | 'concluido' | 'reprovado';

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

const EditStudentStatus: React.FC<EditStudentStatusProps> = ({ enrollment, isOpen, onClose, onUpdate }) => {
  const [formData, setFormData] = useState<Partial<EnrollmentData>>(enrollment);
  const [isSaving, setIsSaving] = useState(false);

  React.useEffect(() => {
    setFormData(enrollment);
  }, [enrollment]);

  const handleChange = (field: keyof EnrollmentData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleDateChange = (field: keyof EnrollmentData, date: Date | undefined) => {
    handleChange(field, date ? date.toISOString() : null);
  };

  const handleSubmit = async () => {
    setIsSaving(true);
    
    // Prepara os dados para o Supabase
    const updatePayload = {
      theoretical_exam_status: formData.theoretical_exam_status,
      theoretical_exam_date: formData.theoretical_exam_date,
      theoretical_exam_score: formData.theoretical_exam_score ? Number(formData.theoretical_exam_score) : null,
      practical_exam_status: formData.practical_exam_status,
      practical_exam_date: formData.practical_exam_date,
      practical_exam_score: formData.practical_exam_score ? Number(formData.practical_exam_score) : null,
      final_status: formData.final_status,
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
      toast.error("Erro ao salvar as alterações.");
    } finally {
      setIsSaving(false);
    }
  };

  const renderDateField = (field: keyof EnrollmentData, label: string) => {
    const dateValue = formData[field] ? new Date(formData[field] as string) : undefined;
    
    return (
      <div className="space-y-2">
        <Label>{label}</Label>
        <Popover>
          <PopoverTrigger asChild>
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

  const renderStatusSelect = (field: keyof EnrollmentData, label: string, options: { value: string, label: string }[]) => (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Select
        value={formData[field] as string || 'pending'}
        onValueChange={(value) => handleChange(field, value)}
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

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Editar Status do Aluno: {enrollment.full_name}</DialogTitle>
        </DialogHeader>
        
        <div className="grid gap-6 py-4">
          {/* Status Final */}
          <div className="border-b pb-4">
            <h3 className="text-lg font-semibold mb-3">Status Final do Curso</h3>
            {renderStatusSelect('final_status', 'Status Final', FINAL_STATUS_OPTIONS)}
          </div>

          {/* Exame Teórico */}
          <div className="border-b pb-4">
            <h3 className="text-lg font-semibold mb-3">Exame Teórico</h3>
            <div className="grid grid-cols-3 gap-4">
              {renderStatusSelect('theoretical_exam_status', 'Status', EXAM_STATUS_OPTIONS)}
              {renderDateField('theoretical_exam_date', 'Data do Exame')}
              <div className="space-y-2">
                <Label htmlFor="theoretical_exam_score">Pontuação (0-100)</Label>
                <Input
                  id="theoretical_exam_score"
                  type="number"
                  value={formData.theoretical_exam_score || ''}
                  onChange={(e) => handleChange('theoretical_exam_score', e.target.value)}
                  min={0}
                  max={100}
                />
              </div>
            </div>
          </div>

          {/* Exame Prático */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Exame Prático</h3>
            <div className="grid grid-cols-3 gap-4">
              {renderStatusSelect('practical_exam_status', 'Status', EXAM_STATUS_OPTIONS)}
              {renderDateField('practical_exam_date', 'Data do Exame')}
              <div className="space-y-2">
                <Label htmlFor="practical_exam_score">Pontuação (0-100)</Label>
                <Input
                  id="practical_exam_score"
                  type="number"
                  value={formData.practical_exam_score || ''}
                  onChange={(e) => handleChange('practical_exam_score', e.target.value)}
                  min={0}
                  max={100}
                />
              </div>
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