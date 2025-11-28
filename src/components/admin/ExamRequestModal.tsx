import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, CheckCircle, XCircle, Calendar as CalendarIcon, MapPin, Clock, Info } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { ExamRequest } from '@/hooks/use-exam-requests';
import { EnrollmentData } from '@/hooks/use-student-enrollment';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { sendNotificationEmail } from '@/integrations/supabase/functions';

interface ExamRequestModalProps {
  request: ExamRequest & { enrollment: EnrollmentData & { theoretical_classes_count: number; practical_classes_count: number; email: string; } };
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
}

const ExamRequestModal: React.FC<ExamRequestModalProps> = ({ request, isOpen, onClose, onUpdate }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [scheduledDate, setScheduledDate] = useState<Date | undefined>(request.scheduled_date ? new Date(request.scheduled_date) : undefined);
  const [scheduledTime, setScheduledTime] = useState(request.scheduled_time || '10:00');
  const [scheduledLocation, setScheduledLocation] = useState(request.scheduled_location || 'DTM - Maputo');
  const [adminResponse, setAdminResponse] = useState(request.admin_response || '');
  const [action, setAction] = useState<'approve' | 'reject' | null>(null);

  useEffect(() => {
    if (isOpen) {
        setScheduledDate(request.scheduled_date ? new Date(request.scheduled_date) : undefined);
        setScheduledTime(request.scheduled_time || '10:00');
        setScheduledLocation(request.scheduled_location || 'DTM - Maputo');
        setAdminResponse(request.admin_response || '');
        setAction(null);
    }
  }, [isOpen, request]);

  const handleDateChange = (date: Date | undefined) => {
    if (date) {
        const existingDate = scheduledDate || new Date();
        const newDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), existingDate.getHours(), existingDate.getMinutes());
        setScheduledDate(newDate);
    } else {
        setScheduledDate(undefined);
    }
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setScheduledTime(e.target.value);
  };

  const handleAction = async (actionType: 'approve' | 'reject') => {
    setAction(actionType);
    setIsSubmitting(true);

    if (actionType === 'approve' && (!scheduledDate || !scheduledTime || !scheduledLocation)) {
        toast.error("Preencha a data, hora e local do exame.");
        setIsSubmitting(false);
        return;
    }
    
    if (actionType === 'reject' && !adminResponse.trim()) {
        toast.error("O motivo da recusa é obrigatório.");
        setIsSubmitting(false);
        return;
    }

    const updatePayload: Partial<ExamRequest> = {
        status: actionType,
        admin_response: adminResponse || (actionType === 'rejected' ? 'Recusado pelo administrador.' : null),
        scheduled_date: actionType === 'approve' ? scheduledDate?.toISOString() : null,
        scheduled_time: actionType === 'approve' ? scheduledTime : null,
        scheduled_location: actionType === 'approve' ? scheduledLocation : null,
    };

    try {
      // 1. Atualizar o Pedido de Exame
      const { error: requestError } = await supabase
        .from('exam_requests')
        .update(updatePayload)
        .eq('id', request.id);

      if (requestError) throw requestError;
      
      // 2. Se aprovado, atualizar o status do exame na tabela enrollments
      if (actionType === 'approve') {
          const examField = request.exam_type === 'teorico' ? 'theoretical_exam_status' : 'practical_exam_status';
          const dateField = request.exam_type === 'teorico' ? 'theoretical_exam_date' : 'practical_exam_date';
          
          const { error: enrollmentError } = await supabase
              .from('enrollments')
              .update({
                  [examField]: 'pending', // Marcamos como pendente/agendado no enrollment
                  [dateField]: scheduledDate?.toISOString(),
              })
              .eq('id', request.enrollment_id);
          
          if (enrollmentError) throw enrollmentError;
      }
      
      toast.success(`Pedido ${actionType === 'approve' ? 'aprovado' : 'rejeitado'}! Tentando notificar aluno...`);

      // 3. Enviar Notificação por E-mail (tentativa assíncrona)
      const studentEmail = request.enrollment.email;
      const examTypeLabel = request.exam_type === 'teorico' ? 'Teórico' : 'Prático';
      const appUrl = typeof window !== 'undefined' ? window.location.origin : '';
      
      let subject: string;
      let body: string;
      
      if (actionType === 'approve') {
          subject = `✅ RODAUTO: Exame ${examTypeLabel} APROVADO e MARCADO!`;
          body = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff;">
  <div style="background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); padding: 30px; text-align: center;">
    <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">RODAUTO</h1>
    <p style="color: #ffffff; margin: 5px 0 0 0; font-size: 16px;">Escola de Condução</p>
  </div>
  
  <div style="padding: 30px; background-color: #f9fafb;">
    <h2 style="color: #1f2937; margin-top: 0; font-size: 22px;">Olá ${request.enrollment.full_name.split(' ')[0]}!</h2>
    
    <p style="color: #4b5563; line-height: 1.6; font-size: 16px;">
      Sua solicitação para o Exame ${examTypeLabel} foi <strong>APROVADA e AGENDADA</strong>!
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
          <td style="padding: 8px 0; color: #1f2937;">${format(scheduledDate!, 'dd/MM/yyyy', { locale: ptBR })}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-weight: bold;">Hora:</td>
          <td style="padding: 8px 0; color: #1f2937;">${scheduledTime}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-weight: bold;">Local:</td>
          <td style="padding: 8px 0; color: #1f2937;">${scheduledLocation}</td>
        </tr>
      </table>
      ${adminResponse ? `<p style="margin-top: 15px; padding-top: 15px; border-top: 1px solid #e5e7eb; color: #4b5563;"><strong>Observações do Administrador:</strong><br/>${adminResponse}</p>` : ''}
    </div>
    
    <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px;">
      <p style="color: #92400e; margin: 0; font-size: 14px; line-height: 1.6;">
        <strong>⚠️ Importante:</strong> Por favor, chegue ao local com pelo menos 30 minutos de antecedência.
      </p>
    </div>
    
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
      } else {
          subject = `❌ RODAUTO: Exame ${examTypeLabel} RECUSADO`;
          body = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff;">
  <div style="background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); padding: 30px; text-align: center;">
    <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">RODAUTO</h1>
    <p style="color: #ffffff; margin: 5px 0 0 0; font-size: 16px;">Escola de Condução</p>
  </div>
  
  <div style="padding: 30px; background-color: #f9fafb;">
    <h2 style="color: #1f2937; margin-top: 0; font-size: 22px;">Olá ${request.enrollment.full_name.split(' ')[0]}!</h2>
    
    <p style="color: #4b5563; line-height: 1.6; font-size: 16px;">
      Sua solicitação para o Exame ${examTypeLabel} foi <strong>RECUSADA</strong>.
    </p>
    
    <div style="background-color: #fee2e2; border-left: 4px solid #dc2626; padding: 20px; margin: 20px 0; border-radius: 4px;">
      <h3 style="color: #991b1b; margin-top: 0; font-size: 18px; font-weight: bold;">Motivo da Recusa:</h3>
      <p style="color: #7f1d1d; margin: 10px 0 0 0; line-height: 1.6;">
        ${adminResponse || 'Entre em contato com a secretaria para mais detalhes.'}
      </p>
    </div>
    
    <div style="background-color: #ffffff; border-left: 4px solid #3b82f6; padding: 20px; margin: 20px 0; border-radius: 4px;">
      <h3 style="color: #1f2937; margin-top: 0; font-size: 18px; font-weight: bold;">Ação Necessária:</h3>
      <p style="color: #4b5563; line-height: 1.6; margin: 10px 0 0 0;">
        Verifique os requisitos de aulas e pagamento no Portal do Aluno e envie uma nova solicitação quando estiver pronto.
      </p>
    </div>
    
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
      }
      
      const emailSuccess = await sendNotificationEmail({ to: studentEmail, subject, body });
      
      if (!emailSuccess) {
          toast.warning("Atenção: O agendamento foi salvo, mas o e-mail de notificação FALHOU. Verifique a Edge Function.");
      }

      onUpdate();
      onClose();

    } catch (error) {
      console.error('Erro ao processar pedido de exame:', error);
      toast.error("Erro ao salvar a ação no banco de dados. Tente novamente.");
    } finally {
      setIsSubmitting(false);
      setAction(null);
    }
  };

  const student = request.enrollment;
  const isFullyPaid = student.payment_approved && student.amount_paid >= student.total_price;
  const hasCompletedTheoreticalClasses = student.theoretical_classes_count >= 40;
  const theoreticalExamApproved = student.theoretical_exam_status === 'approved';
  const hasCompletedPracticalClasses = student.practical_classes_count >= 27;

  const isTheoretical = request.exam_type === 'teorico';
  
  // Validações
  const isPaymentValid = isFullyPaid;
  const isTheoreticalClassCountValid = isTheoretical ? hasCompletedTheoreticalClasses : true;
  const isPracticalPrerequisiteValid = !isTheoretical ? theoreticalExamApproved : true;
  const isPracticalClassCountValid = !isTheoretical ? hasCompletedPracticalClasses : true;
  
  const canApprove = isPaymentValid && isTheoreticalClassCountValid && isPracticalPrerequisiteValid && isPracticalClassCountValid;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle>Gerenciar Pedido de Exame: {request.exam_type === 'teorico' ? 'Teórico' : 'Prático'}</DialogTitle>
        </DialogHeader>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 py-4">
            {/* Detalhes do Aluno e Requisitos */}
            <div className="space-y-4">
                <h3 className="text-lg font-semibold border-b pb-2">Detalhes do Aluno</h3>
                <p className="text-sm"><strong>Nome:</strong> {student.full_name}</p>
                <p className="text-sm"><strong>Código:</strong> {student.student_code}</p>
                <p className="text-sm"><strong>Categoria:</strong> {student.category}</p>
                <p className="text-sm"><strong>Data Sugerida:</strong> {request.suggested_date ? format(new Date(request.suggested_date), 'dd/MM/yyyy') : 'N/A'}</p>
                <p className="text-sm"><strong>Mensagem:</strong> {request.message || 'N/A'}</p>
                
                <h4 className="font-semibold mt-4">Requisitos ({request.exam_type.toUpperCase()})</h4>
                <ul className="text-sm space-y-1">
                    <li className={cn("flex items-center", isPaymentValid ? 'text-success' : 'text-destructive')}>
                        {isPaymentValid ? <CheckCircle className="h-4 w-4 mr-2" /> : <XCircle className="h-4 w-4 mr-2" />}
                        Pagamento Total Aprovado
                    </li>
                    {isTheoretical && (
                        <li className={cn("flex items-center", isTheoreticalClassCountValid ? 'text-success' : 'text-destructive')}>
                            {isTheoreticalClassCountValid ? <CheckCircle className="h-4 w-4 mr-2" /> : <XCircle className="h-4 w-4 mr-2" />}
                            40 Aulas Teóricas Concluídas ({student.theoretical_classes_count}/40)
                        </li>
                    )}
                    {!isTheoretical && (
                        <>
                            <li className={cn("flex items-center", isPracticalPrerequisiteValid ? 'text-success' : 'text-destructive')}>
                                {isPracticalPrerequisiteValid ? <CheckCircle className="h-4 w-4 mr-2" /> : <XCircle className="h-4 w-4 mr-2" />}
                                Exame Teórico Aprovado ({student.theoretical_exam_status || 'Pendente'})
                            </li>
                            <li className={cn("flex items-center", isPracticalClassCountValid ? 'text-success' : 'text-destructive')}>
                                {isPracticalClassCountValid ? <CheckCircle className="h-4 w-4 mr-2" /> : <XCircle className="h-4 w-4 mr-2" />}
                                27 Aulas Práticas Concluídas ({student.practical_classes_count}/27)
                            </li>
                        </>
                    )}
                </ul>
                
                {!canApprove && (
                    <div className="p-3 bg-destructive/10 border border-destructive/50 rounded-lg text-sm flex items-start space-x-2 mt-4">
                        <Info className="h-4 w-4 mt-1 flex-shrink-0 text-destructive" />
                        <p>O aluno não cumpre todos os requisitos para aprovação automática.</p>
                    </div>
                )}
            </div>

            {/* Agendamento / Resposta */}
            <div className="space-y-4">
                <h3 className="text-lg font-semibold border-b pb-2">Agendamento (Aprovação)</h3>
                
                <div className="grid grid-cols-2 gap-4">
                    {/* Data */}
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
                    
                    {/* Hora */}
                    <div className="space-y-2">
                        <Label htmlFor="time">Hora do Exame</Label>
                        <Input 
                            id="time" 
                            type="time" 
                            value={scheduledTime}
                            onChange={handleTimeChange}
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

                <h3 className="text-lg font-semibold border-b pb-2 pt-4">Resposta do Admin</h3>
                <div className="space-y-2">
                    <Label htmlFor="response">Mensagem de Resposta (Obrigatório para Recusa)</Label>
                    <Textarea 
                        id="response" 
                        placeholder="Motivo da recusa ou observações adicionais..." 
                        value={adminResponse}
                        onChange={(e) => setAdminResponse(e.target.value)}
                        disabled={isSubmitting}
                    />
                </div>
            </div>
        </div>

        <DialogFooter className="pt-4">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button 
            variant="destructive" 
            onClick={() => handleAction('reject')} 
            disabled={isSubmitting || (action === 'reject' && !adminResponse.trim())}
          >
            {action === 'reject' ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <XCircle className="h-4 w-4 mr-2" />}
            Recusar
          </Button>
          <Button 
            className="bg-success hover:bg-success/90" 
            onClick={() => handleAction('approve')} 
            disabled={isSubmitting || !scheduledDate || !scheduledTime || !scheduledLocation}
          >
            {action === 'approve' ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-2" />}
            Aprovar e Marcar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ExamRequestModal;