import React, { useState, useMemo } from 'react';
import StudentLayout from '@/components/StudentLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useStudentEnrollment, EnrollmentData } from '@/hooks/use-student-enrollment';
import { useStudentClassesCount } from '@/hooks/use-student-classes-count';
import { useExamRequests, ExamRequest } from '@/hooks/use-exam-requests';
import { Loader2, CheckCircle, XCircle, Clock, Calendar, TrendingUp, FileText, Info, Send, DollarSign, BookOpen } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

// Constantes de Aulas
const REQUIRED_THEORETICAL_CLASSES = 40;
const REQUIRED_PRACTICAL_CLASSES = 27;

const getRequestStatusDisplay = (status: ExamRequest['status']) => {
    switch (status) {
        case 'approved':
            return { icon: CheckCircle, color: 'text-success', text: 'Aprovado', badgeVariant: 'success' };
        case 'rejected':
            return { icon: XCircle, color: 'text-destructive', text: 'Recusado', badgeVariant: 'destructive' };
        case 'pending':
        default:
            return { icon: Clock, color: 'text-warning', text: 'Pendente', badgeVariant: 'warning' };
    }
};

const ExamRequestItem: React.FC<{ request: ExamRequest }> = ({ request }) => {
    const display = getRequestStatusDisplay(request.status);
    const scheduledDate = request.scheduled_date ? format(new Date(request.scheduled_date), 'dd/MM/yyyy', { locale: ptBR }) : 'N/A';
    const requestDate = format(new Date(request.request_date), 'dd/MM/yyyy HH:mm', { locale: ptBR });

    return (
        <Card className={cn("p-4 shadow-sm", request.status === 'approved' && 'border-l-4 border-success')}>
            <div className="flex justify-between items-start">
                <div>
                    <h4 className="font-semibold text-lg">{request.exam_type === 'teorico' ? 'Solicitação de Exame Teórico' : 'Solicitação de Exame Prático'}</h4>
                    <p className="text-xs text-muted-foreground">Enviado em: {requestDate}</p>
                </div>
                <Badge variant={display.badgeVariant as any}>{display.text}</Badge>
            </div>
            
            <div className="mt-3 space-y-2 text-sm">
                {request.status === 'approved' ? (
                    <div className="p-3 bg-success/10 rounded-md space-y-1">
                        <p className="font-medium text-success flex items-center"><CheckCircle className="h-4 w-4 mr-2" /> Exame Marcado!</p>
                        <p className="flex items-center"><Calendar className="h-4 w-4 mr-2 text-foreground" /> Data: <span className="font-bold ml-1">{scheduledDate}</span></p>
                        <p className="flex items-center"><Clock className="h-4 w-4 mr-2 text-foreground" /> Hora: <span className="font-bold ml-1">{request.scheduled_time}</span></p>
                        <p className="flex items-center"><Info className="h-4 w-4 mr-2 text-foreground" /> Local: <span className="font-bold ml-1">{request.scheduled_location}</span></p>
                    </div>
                ) : request.status === 'rejected' ? (
                    <div className="p-3 bg-destructive/10 rounded-md">
                        <p className="font-medium text-destructive">Motivo da Recusa:</p>
                        <p className="text-sm italic text-foreground">{request.admin_response || 'Nenhum motivo fornecido.'}</p>
                    </div>
                ) : (
                    <p className="text-muted-foreground italic">Aguardando aprovação da administração...</p>
                )}
            </div>
        </Card>
    );
};

const Exames = () => {
  const { enrollment, isLoading: isLoadingEnrollment } = useStudentEnrollment();
  const { counts, isLoading: isLoadingClasses } = useStudentClassesCount();
  const { requests, isLoading: isLoadingRequests, refetch: refetchRequests } = useExamRequests();

  const isLoading = isLoadingEnrollment || isLoadingClasses || isLoadingRequests;

  if (isLoading) {
    return (
      <StudentLayout title="Status dos Exames e Solicitações">
        <div className="flex justify-center items-center h-40">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </StudentLayout>
    );
  }

  if (!enrollment) {
    return (
      <StudentLayout title="Status dos Exames e Solicitações">
        <div className="text-center p-10 bg-card rounded-lg shadow">
          <p className="text-lg text-destructive">Não foi possível carregar os dados dos exames.</p>
        </div>
      </StudentLayout>
    );
  }
  
  const isFullyPaid = enrollment.payment_approved && enrollment.amount_paid >= enrollment.total_price;
  const theoreticalExamApproved = enrollment.theoretical_exam_status === 'approved';

  return (
    <StudentLayout title="Status dos Exames e Solicitações">
      <p className="text-lg text-muted-foreground mb-8">
        Acompanhe o seu progresso e o status dos seus exames teórico e prático.
      </p>

      {/* Removido a seção de Progresso de Aulas */}
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-10">
        {/* Formulário de Solicitação (Mantido o CTA para Secretaria) */}
        <Card className="p-6 shadow-lg border-l-4 border-primary bg-primary/5">
            <CardHeader className="p-0 mb-4">
                <CardTitle className="text-2xl font-heading flex items-center text-primary">
                    <Send className="h-6 w-6 mr-2" /> Solicitar Exame
                </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
                <p className="text-sm text-muted-foreground">
                    A solicitação de exames é feita diretamente com a administração após a conclusão dos requisitos. 
                    Por favor, entre em contacto com a secretaria para agendar o seu exame.
                </p>
                <Button variant="outline" className="mt-4" onClick={() => window.open('/contactos', '_blank')}>
                    <Info className="h-4 w-4 mr-2" /> Contactar Secretaria
                </Button>
            </CardContent>
        </Card>

        {/* Status das Solicitações */}
        <Card className="p-6 shadow-lg">
            <CardHeader className="p-0 mb-4">
                <CardTitle className="text-2xl font-heading flex items-center">
                    <FileText className="h-6 w-6 mr-2 text-primary" /> Histórico de Agendamentos
                </CardTitle>
            </CardHeader>
            <CardContent className="p-0 space-y-4 max-h-[400px] overflow-y-auto">
                {requests.length === 0 ? (
                    <div className="text-center p-4 text-muted-foreground">
                        Nenhum agendamento de exame encontrado.
                    </div>
                ) : (
                    requests.map(req => <ExamRequestItem key={req.id} request={req} />)
                )}
            </CardContent>
        </Card>
      </div>
      
      {/* Exames Históricos (Mantidos para referência) */}
      <div className="mt-10 p-6 bg-muted rounded-lg">
        <h3 className="font-semibold flex items-center text-foreground mb-3">
            <Info className="h-5 w-5 mr-2" /> Resultados Oficiais (Histórico)
        </h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
                <p className="font-medium">Exame Teórico:</p>
                <Badge variant={theoreticalExamApproved ? 'success' : 'destructive'}>
                    {enrollment.theoretical_exam_status || 'N/A'}
                </Badge>
                {enrollment.theoretical_exam_date && <p className="text-xs text-muted-foreground">Data: {enrollment.theoretical_exam_date}</p>}
            </div>
            <div>
                <p className="font-medium">Exame Prático:</p>
                <Badge variant={enrollment.practical_exam_status === 'approved' ? 'success' : 'destructive'}>
                    {enrollment.practical_exam_status || 'N/A'}
                </Badge>
                {enrollment.practical_exam_date && <p className="text-xs text-muted-foreground">Data: {enrollment.practical_exam_date}</p>}
            </div>
        </div>
      </div>
    </StudentLayout>
  );
};

export default Exames;