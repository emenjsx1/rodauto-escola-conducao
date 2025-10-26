import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Calendar as CalendarIcon, Clock, MapPin, Loader2, Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { ExamRequest } from '@/types/enrollment'; // Importando o tipo centralizado

interface ExamRequestModalProps {
  request: ExamRequest;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
}

const ExamRequestModal: React.FC<ExamRequestModalProps> = ({ request, isOpen, onClose, onUpdate }) => {
  const [adminResponse, setAdminResponse] = useState(request.admin_response || '');
  const [scheduledDate, setScheduledDate] = useState<Date | undefined>(request.scheduled_date ? new Date(request.scheduled_date) : undefined);
  const [scheduledTime, setScheduledTime] = useState(request.scheduled_time || '');
  const [scheduledLocation, setScheduledLocation] = useState(request.scheduled_location || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAdminResponse(request.admin_response || '');
      setScheduledDate(request.scheduled_date ? new Date(request.scheduled_date) : undefined);
      setScheduledTime(request.scheduled_time || '');
      setScheduledLocation(request.scheduled_location || '');
    }
  }, [isOpen, request]);

  const handleAction = async (actionType: 'approved' | 'rejected') => {
    setIsSubmitting(true);

    // Validação para aprovação
    if (actionType === 'approved' && (!scheduledDate || !scheduledTime || !scheduledLocation)) {
      toast.error('Preencha a Data, Hora e Local para aprovar a solicitação.');
      setIsSubmitting(false);
      return;
    }

    try {
      const updatePayload: Partial<ExamRequest> = {
        // CORREÇÃO 5: Usar 'approved' ou 'rejected'
        status: actionType, 
        admin_response: adminResponse || (actionType === 'rejected' ? 'Recusado pelo administrador.' : null),
        // CORREÇÃO 6: Comparar com 'approved'
        scheduled_date: actionType === 'approved' ? scheduledDate?.toISOString() : null,
        scheduled_time: actionType === 'approved' ? scheduledTime : null,
        scheduled_location: actionType === 'approved' ? scheduledLocation : null,
      };

      const { error } = await supabase
        .from('exam_requests')
        .update(updatePayload)
        .eq('id', request.id);

      if (error) throw error;

      toast.success(`Solicitação de exame ${actionType === 'approved' ? 'aprovada' : 'rejeitada'} com sucesso.`);
      onUpdate();
      onClose();
    } catch (error) {
      console.error('Erro ao processar solicitação:', error);
      toast.error('Falha ao processar a solicitação de exame.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isPending = request.status === 'pending';

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Detalhes da Solicitação de Exame</DialogTitle>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label className="col-span-1">Tipo:</Label>
            <span className="col-span-3 font-medium capitalize">
              {request.exam_type === 'theoretical' ? 'Teórico' : 'Prático'}
            </span>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label className="col-span-1">Data Sugerida:</Label>
            <span className="col-span-3">
              {request.suggested_date ? format(new Date(request.suggested_date), 'PPP', { locale: ptBR }) : 'N/A'}
            </span>
          </div>
          <div className="grid grid-cols-4 items-start gap-4">
            <Label className="col-span-1">Mensagem do Aluno:</Label>
            <p className="col-span-3 text-sm bg-muted p-2 rounded-md">{request.message || 'Nenhuma mensagem.'}</p>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label className="col-span-1">Status Atual:</Label>
            <span className="col-span-3 font-semibold capitalize text-primary">
              {request.status}
            </span>
          </div>

          {isPending && (
            <>
              <h4 className="text-md font-semibold mt-4 border-t pt-4">Agendamento (Aprovação)</h4>
              
              {/* Data Agendada */}
              <div className="space-y-2">
                <Label>Data Agendada</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !scheduledDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {scheduledDate ? format(scheduledDate, "PPP", { locale: ptBR }) : "Selecione a data"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={scheduledDate}
                      onSelect={setScheduledDate}
                      initialFocus
                      locale={ptBR}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Hora Agendada */}
              <div className="space-y-2">
                <Label htmlFor="scheduledTime">Hora Agendada (Ex: 10:00)</Label>
                <div className="relative">
                    <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                        id="scheduledTime" 
                        value={scheduledTime} 
                        onChange={(e) => setScheduledTime(e.target.value)} 
                        placeholder="HH:MM"
                        className="pl-10"
                    />
                </div>
              </div>

              {/* Local Agendado */}
              <div className="space-y-2">
                <Label htmlFor="scheduledLocation">Local Agendado</Label>
                <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                        id="scheduledLocation" 
                        value={scheduledLocation} 
                        onChange={(e) => setScheduledLocation(e.target.value)} 
                        placeholder="Ex: Centro de Exames da Cidade"
                        className="pl-10"
                    />
                </div>
              </div>

              {/* Resposta do Administrador */}
              <div className="space-y-2">
                <Label htmlFor="adminResponse">Resposta/Notas do Administrador (Opcional)</Label>
                <Textarea
                  id="adminResponse"
                  value={adminResponse}
                  onChange={(e) => setAdminResponse(e.target.value)}
                  placeholder="Adicione uma mensagem para o aluno..."
                />
              </div>
            </>
          )}
          
          {!isPending && (
            <div className="space-y-2 mt-4 border-t pt-4">
                <h4 className="text-md font-semibold">Detalhes do Agendamento</h4>
                <p>Data: {request.scheduled_date ? format(new Date(request.scheduled_date), 'PPP', { locale: ptBR }) : 'N/A'}</p>
                <p>Hora: {request.scheduled_time || 'N/A'}</p>
                <p>Local: {request.scheduled_location || 'N/A'}</p>
                <p className="mt-2">Resposta Admin: {request.admin_response || 'N/A'}</p>
            </div>
          )}
        </div>

        <DialogFooter className="mt-4">
          {isPending ? (
            <>
              <Button 
                variant="destructive" 
                onClick={() => handleAction('rejected')} 
                disabled={isSubmitting}
              >
                {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <X className="h-4 w-4 mr-2" />}
                Rejeitar
              </Button>
              <Button 
                variant="default" 
                onClick={() => handleAction('approved')} 
                disabled={isSubmitting}
              >
                {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Check className="h-4 w-4 mr-2" />}
                Aprovar e Agendar
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={onClose}>
              Fechar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ExamRequestModal;