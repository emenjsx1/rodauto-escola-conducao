import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Calendar as CalendarIcon, MapPin, Clock, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { EnrollmentData } from '@/hooks/use-student-enrollment';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { sendNotificationEmail } from '@/integrations/supabase/functions';

interface CreateExamModalProps {
  enrollment: EnrollmentData & { 
    email: string;
    total_price: number;
    amount_paid: number;
    start_date: string | null;
  };
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
}

const CreateExamModal: React.FC<CreateExamModalProps> = ({ enrollment, isOpen, onClose, onUpdate }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [examType, setExamType] = useState<'teorico' | 'pratico'>('teorico');
  const [scheduledDate, setScheduledDate] = useState<Date | undefined>(undefined);
  const [scheduledTime, setScheduledTime] = useState('10:00');
  const [scheduledLocation, setScheduledLocation] = useState('DTM - Maputo');
  const [examStatus, setExamStatus] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [examScore, setExamScore] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setScheduledDate(undefined);
      setScheduledTime('10:00');
      setScheduledLocation('DTM - Maputo');
      setExamStatus('pending');
      setExamScore('');
      setExamType('teorico');
    }
  }, [isOpen]);

  const handleDateChange = (date: Date | undefined) => {
    setScheduledDate(date);
  };

  const handleSubmit = async () => {
    if (!scheduledDate || !scheduledTime || !scheduledLocation) {
      toast.error("Preencha a data, hora e local do exame.");
      return;
    }

    setIsSubmitting(true);

    try {
      const examField = examType === 'teorico' ? 'theoretical_exam_status' : 'practical_exam_status';
      const dateField = examType === 'teorico' ? 'theoretical_exam_date' : 'practical_exam_date';
      const scoreField = examType === 'teorico' ? 'theoretical_exam_score' : 'practical_exam_score';

      const updatePayload: any = {
        [examField]: examStatus,
        [dateField]: scheduledDate.toISOString(),
      };

      // Adiciona pontuação apenas se fornecida
      if (examScore && !isNaN(Number(examScore))) {
        updatePayload[scoreField] = Number(examScore);
      }

      // Atualizar enrollment
      const { error: enrollmentError } = await supabase
        .from('enrollments')
        .update(updatePayload)
        .eq('id', enrollment.id);

      if (enrollmentError) throw enrollmentError;

      // Criar registro de exam_request se necessário (opcional, para histórico)
      const { error: requestError } = await supabase
        .from('exam_requests')
        .insert({
          enrollment_id: enrollment.id,
          exam_type: examType,
          status: examStatus === 'approved' ? 'approved' : 'pending',
          scheduled_date: scheduledDate.toISOString(),
          scheduled_time: scheduledTime,
          scheduled_location: scheduledLocation,
          request_date: new Date().toISOString(),
        });

      // Não falha se não conseguir criar o request (pode já existir)
      if (requestError) {
        console.warn('Erro ao criar exam_request (pode ser ignorado):', requestError);
      }

      toast.success(`Exame ${examType === 'teorico' ? 'Teórico' : 'Prático'} marcado com sucesso!`);

      // Enviar email de notificação
      const examTypeLabel = examType === 'teorico' ? 'Teórico' : 'Prático';
      const subject = `✅ RODAUTO: Exame ${examTypeLabel} Agendado - ${enrollment.student_code}`;
      const body = getEmailTemplate(enrollment, examTypeLabel, scheduledDate, scheduledTime, scheduledLocation, examStatus);

      const emailSuccess = await sendNotificationEmail({ 
        to: enrollment.email, 
        subject, 
        body 
      });

      if (!emailSuccess) {
        toast.warning("Atenção: O agendamento foi salvo, mas o e-mail de notificação falhou.");
      }

      onUpdate();
      onClose();

    } catch (error) {
      console.error('Erro ao marcar exame:', error);
      toast.error("Erro ao salvar o agendamento. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getEmailTemplate = (
    enrollment: EnrollmentData & { email: string },
    examTypeLabel: string,
    date: Date,
    time: string,
    location: string,
    status: string
  ): string => {
    const appUrl = typeof window !== 'undefined' ? window.location.origin : '';
    return `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff;">
  <div style="background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); padding: 30px; text-align: center;">
    <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">RODAUTO</h1>
    <p style="color: #ffffff; margin: 5px 0 0 0; font-size: 16px;">Escola de Condução</p>
  </div>
  
  <div style="padding: 30px; background-color: #f9fafb;">
    <h2 style="color: #1f2937; margin-top: 0; font-size: 22px;">Olá ${enrollment.full_name.split(' ')[0]}!</h2>
    
    <p style="color: #4b5563; line-height: 1.6; font-size: 16px;">
      Seu exame ${examTypeLabel.toLowerCase()} foi agendado com sucesso!
    </p>
    
    <div style="background-color: #ffffff; border-left: 4px solid #dc2626; padding: 20px; margin: 20px 0; border-radius: 4px;">
      <h3 style="color: #1f2937; margin-top: 0; font-size: 18px; font-weight: bold;">Detalhes do Agendamento:</h3>
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-weight: bold; width: 120px;">Tipo de Exame:</td>
          <td style="padding: 8px 0; color: #1f2937;">${examTypeLabel}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-weight: bold;">Data:</td>
          <td style="padding: 8px 0; color: #1f2937;">${format(date, 'dd/MM/yyyy', { locale: ptBR })}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-weight: bold;">Hora:</td>
          <td style="padding: 8px 0; color: #1f2937;">${time}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-weight: bold;">Local:</td>
          <td style="padding: 8px 0; color: #1f2937;">${location}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-weight: bold;">Status:</td>
          <td style="padding: 8px 0; color: #1f2937;">
            ${status === 'approved' ? '✅ Aprovado' : status === 'rejected' ? '❌ Reprovado' : '⏳ Pendente'}
          </td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-weight: bold;">Código:</td>
          <td style="padding: 8px 0; color: #1f2937; font-family: monospace;">${enrollment.student_code}</td>
        </tr>
      </table>
    </div>
    
    <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px;">
      <p style="color: #92400e; margin: 0; font-size: 14px; line-height: 1.6;">
        <strong>⚠️ Importante:</strong> Por favor, chegue ao local com pelo menos 30 minutos de antecedência.
      </p>
    </div>
    
    <p style="color: #4b5563; line-height: 1.6; font-size: 16px;">
      Você pode acompanhar seu progresso e status dos exames através do Portal do Aluno:
    </p>
    
    <div style="text-align: center; margin: 25px 0;">
      <a href="${appUrl}/aluno" 
         style="display: inline-block; background-color: #dc2626; color: #ffffff; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">
        Acessar Portal do Aluno
      </a>
    </div>
  </div>
  
  <div style="background-color: #f3f4f6; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
    <p style="color: #6b7280; margin: 0; font-size: 14px;">
      <strong>Rodauto - Escola de Condução</strong><br/>
      Email: rodauto@mozcodes.space<br/>
      ${appUrl}
    </p>
    <p style="color: #9ca3af; margin: 10px 0 0 0; font-size: 12px;">
      Este é um e-mail automático, por favor não responda.
    </p>
  </div>
</div>
    `.trim();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Marcar Exame - {enrollment.full_name}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {/* Tipo de Exame */}
          <div className="space-y-2">
            <Label>Tipo de Exame</Label>
            <Select value={examType} onValueChange={(value: 'teorico' | 'pratico') => setExamType(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="teorico">Teórico</SelectItem>
                <SelectItem value="pratico">Prático</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Status do Exame */}
          <div className="space-y-2">
            <Label>Status do Exame</Label>
            <Select value={examStatus} onValueChange={(value: 'pending' | 'approved' | 'rejected') => setExamStatus(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pendente</SelectItem>
                <SelectItem value="approved">Aprovado</SelectItem>
                <SelectItem value="rejected">Reprovado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Data e Hora */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Data do Exame</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !scheduledDate && "text-muted-foreground"
                    )}
                    disabled={isSubmitting}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {scheduledDate ? format(scheduledDate, "PPP", { locale: ptBR }) : "Selecione a data"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={scheduledDate}
                    onSelect={handleDateChange}
                    initialFocus
                    locale={ptBR}
                  />
                </PopoverContent>
              </Popover>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="time">Hora do Exame</Label>
              <Input 
                id="time" 
                type="time" 
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                disabled={isSubmitting}
              />
            </div>
          </div>
          
          {/* Local */}
          <div className="space-y-2">
            <Label htmlFor="location">Local do Exame</Label>
            <Input 
              id="location" 
              placeholder="Ex: DTM - Maputo" 
              value={scheduledLocation}
              onChange={(e) => setScheduledLocation(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          {/* Pontuação (opcional) */}
          <div className="space-y-2">
            <Label htmlFor="score">Pontuação (0-100) - Opcional</Label>
            <Input 
              id="score" 
              type="number"
              min={0}
              max={100}
              value={examScore}
              onChange={(e) => setExamScore(e.target.value)}
              disabled={isSubmitting}
              placeholder="Deixe em branco se não houver pontuação"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={isSubmitting || !scheduledDate || !scheduledTime || !scheduledLocation}
            className="bg-success hover:bg-success/90"
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-2" />}
            Marcar Exame
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CreateExamModal;

