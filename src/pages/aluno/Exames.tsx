import React, { useState, useMemo } from 'react';
import StudentLayout from '@/components/StudentLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useStudentEnrollment, EnrollmentData } from '@/hooks/use-student-enrollment';
import { useStudentClassesCount } from '@/hooks/use-student-classes-count';
import { useExamRequests, ExamRequest } from '@/hooks/use-exam-requests';
import { Loader2, CheckCircle, XCircle, Clock, Calendar, TrendingUp, FileText, Info, Send, ArrowRight, DollarSign, BookOpen } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarUI } from '@/components/ui/calendar';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

// Constantes de Aulas
const REQUIRED_THEORETICAL_CLASSES = 40;
const REQUIRED_PRACTICAL_CLASSES = 27;

const EXAM_TYPES: { value: 'teorico' | 'pratico', label: string }[] = [
    { value: 'teorico', label: 'Exame Teórico' },
    { value: 'pratico', label: 'Exame Prático' },
];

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

const ExamRequestForm: React.FC<{ enrollment: EnrollmentData, counts: { theoretical: number, practical: number }, refetchRequests: () => void }> = ({ enrollment, counts, refetchRequests }) => {
    const [examType, setExamType] = useState<'teorico' | 'pratico' | ''>('');
    const [suggestedDate, setSuggestedDate] = useState<Date | undefined>(undefined);
    const [message, setMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const isFullyPaid = enrollment.payment_approved && enrollment.amount_paid >= enrollment.total_price;
    const hasCompletedTheoreticalClasses = counts.theoretical >= REQUIRED_THEORETICAL_CLASSES;
    const theoreticalExamApproved = enrollment.theoretical_exam_status === 'approved';
    const hasCompletedPracticalClasses = counts.practical >= REQUIRED_PRACTICAL_CLASSES;

    const canRequestTheoretical = isFullyPaid && hasCompletedTheoreticalClasses;
    const canRequestPractical = isFullyPaid && theoreticalExamApproved && hasCompletedPracticalClasses;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!examType) {
            toast.error("Selecione o tipo de exame.");
            return;
        }
        
        if (examType === 'teorico' && !canRequestTheoretical) {
            toast.error("Você não cumpre os requisitos para solicitar o Exame Teórico.");
            return;
        }
        if (examType === 'pratico' && !canRequestPractical) {
            toast.error("Você não cumpre os requisitos para solicitar o Exame Prático.");
            return;
        }

        setIsSubmitting(true);

        try {
            const payload = {
                enrollment_id: enrollment.id,
                exam_type: examType,
                suggested_date: suggestedDate ? suggestedDate.toISOString() : null,
                message: message,
                status: 'pending',
            };

            const { error } = await supabase
                .from('exam_requests')
                .insert(payload);

            if (error) throw error;

            toast.success("Solicitação de exame enviada com sucesso! Aguarde a aprovação do administrador.");
            
            // Reset form
            setExamType('');
            setSuggestedDate(undefined);
            setMessage('');
            
            refetchRequests();

        } catch (error) {
            console.error('Erro ao enviar solicitação:', error);
            toast.error("Erro ao enviar solicitação de exame. Tente novamente.");
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const { requests } = useExamRequests();
    const theoreticalRequestPending = requests.some(r => r.exam_type === 'teorico' && r.status === 'pending');
    const practicalRequestPending = requests.some(r => r.exam_type === 'pratico' && r.status === 'pending');

    return (
        <Card className="p-6 shadow-lg">
            <CardHeader className="p-0 mb-4">
                <CardTitle className="text-2xl font-heading">Solicitar Novo Exame</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Tipo de Exame */}
                    <div className="space-y-2">
                        <Label htmlFor="exam_type">Tipo de Exame</Label>
                        <Select
                            value={examType}
                            onValueChange={(value) => setExamType(value as 'teorico' | 'pratico')}
                            disabled={isSubmitting}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Selecione o Exame" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="teorico" disabled={!canRequestTheoretical || theoreticalRequestPending}>
                                    Exame Teórico 
                                    {!canRequestTheoretical && ' (Requisitos Pendentes)'}
                                    {theoreticalRequestPending && ' (Já Solicitado)'}
                                </SelectItem>
                                <SelectItem value="pratico" disabled={!canRequestPractical || practicalRequestPending}>
                                    Exame Prático 
                                    {!canRequestPractical && ' (Requisitos Pendentes)'}
                                    {practicalRequestPending && ' (Já Solicitado)'}
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Data Sugerida */}
                    <div className="space-y-2">
                        <Label>Data Sugerida (Opcional)</Label>
                        <Popover>
                            <PopoverTrigger asChild disabled={isSubmitting}>
                                <Button
                                    variant={"outline"}
                                    className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !suggestedDate && "text-muted-foreground"
                                    )}
                                >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {suggestedDate ? format(suggestedDate, "PPP", { locale: ptBR }) : "Selecione a data sugerida"}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                                <CalendarUI
                                    mode="single"
                                    selected={suggestedDate}
                                    onSelect={setSuggestedDate}
                                    initialFocus
                                    locale={ptBR}
                                />
                            </PopoverContent>
                        </Popover>
                    </div>

                    {/* Mensagem Opcional */}
                    <div className="space-y-2">
                        <Label htmlFor="message">Mensagem Opcional</Label>
                        <Textarea 
                            id="message" 
                            placeholder="Alguma observação para o administrador..." 
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            disabled={isSubmitting}
                        />
                    </div>

                    <Button type="submit" className="w-full" disabled={isSubmitting || !examType || theoreticalRequestPending || practicalRequestPending}>
                        {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                        Enviar Solicitação
                    </Button>
                </form>
            </CardContent>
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
  const hasCompletedTheoreticalClasses = counts.theoretical >= REQUIRED_THEORETICAL_CLASSES;
  const theoreticalExamApproved = enrollment.theoretical_exam_status === 'approved';
  const hasCompletedPracticalClasses = counts.practical >= REQUIRED_PRACTICAL_CLASSES;

  return (
    <StudentLayout title="Status dos Exames e Solicitações">
      <p className="text-lg text-muted-foreground mb-8">
        Acompanhe o seu progresso e solicite seus exames teórico e prático.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Progresso de Pagamento */}
        <Card className={cn("shadow-lg", isFullyPaid ? 'border-success' : 'border-warning')}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xl font-semibold font-heading">Pagamento</CardTitle>
                <DollarSign className={cn("h-6 w-6", isFullyPaid ? 'text-success' : 'text-warning')} />
            </CardHeader>
            <CardContent className="space-y-3">
                <Badge variant={isFullyPaid ? 'success' : 'warning'}>{isFullyPaid ? 'Pago Total' : 'Pagamento Pendente'}</Badge>
                <p className="text-sm text-muted-foreground">
                    {isFullyPaid 
                        ? `Valor total de ${enrollment.total_price.toLocaleString('pt-MZ')} MZN aprovado.`
                        : `Você precisa pagar o valor total de ${enrollment.total_price.toLocaleString('pt-MZ')} MZN para solicitar exames.`
                    }
                </p>
            </CardContent>
        </Card>
        
        {/* Progresso de Aulas Teóricas */}
        <Card className={cn("shadow-lg", hasCompletedTheoreticalClasses ? 'border-success' : 'border-destructive')}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xl font-semibold font-heading">Aulas Teóricas</CardTitle>
                <BookOpen className={cn("h-6 w-6", hasCompletedTheoreticalClasses ? 'text-success' : 'text-destructive')} />
            </CardHeader>
            <CardContent className="space-y-3">
                <Badge variant={hasCompletedTheoreticalClasses ? 'success' : 'destructive'}>{counts.theoretical}/{REQUIRED_THEORETICAL_CLASSES} Concluídas</Badge>
                <p className="text-sm text-muted-foreground">
                    {hasCompletedTheoreticalClasses 
                        ? 'Requisito de aulas teóricas atendido.'
                        : `Faltam ${REQUIRED_THEORETICAL_CLASSES - counts.theoretical} aulas teóricas.`
                    }
                </p>
            </CardContent>
        </Card>

        {/* Progresso de Aulas Práticas */}
        <Card className={cn("shadow-lg", hasCompletedPracticalClasses ? 'border-success' : 'border-destructive')}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xl font-semibold font-heading">Aulas Práticas</CardTitle>
                <TrendingUp className={cn("h-6 w-6", hasCompletedPracticalClasses ? 'text-success' : 'text-destructive')} />
            </CardHeader>
            <CardContent className="space-y-3">
                <Badge variant={hasCompletedPracticalClasses ? 'success' : 'destructive'}>{counts.practical}/{REQUIRED_PRACTICAL_CLASSES} Concluídas</Badge>
                <p className="text-sm text-muted-foreground">
                    {hasCompletedPracticalClasses 
                        ? 'Requisito de aulas práticas atendido.'
                        : `Faltam ${REQUIRED_PRACTICAL_CLASSES - counts.practical} aulas práticas.`
                    }
                </p>
            </CardContent>
        </Card>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-10">
        {/* Formulário de Solicitação */}
        <ExamRequestForm 
            enrollment={enrollment} 
            counts={counts} 
            refetchRequests={refetchRequests} 
        />

        {/* Status das Solicitações */}
        <Card className="p-6 shadow-lg">
            <CardHeader className="p-0 mb-4">
                <CardTitle className="text-2xl font-heading flex items-center">
                    <FileText className="h-6 w-6 mr-2 text-primary" /> Histórico de Solicitações
                </CardTitle>
            </CardHeader>
            <CardContent className="p-0 space-y-4 max-h-[400px] overflow-y-auto">
                {requests.length === 0 ? (
                    <div className="text-center p-4 text-muted-foreground">
                        Nenhuma solicitação de exame enviada ainda.
                    </div>
                ) : (
                    requests.map(req => <ExamRequestItem key={req.id} request={req} />)
                )}
            </CardContent>
        </Card>
      </div>
      
      {/* Exames Históricos (Mantidos para referência, mas agora focamos nas solicitações) */}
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
                {enrollment.theoretical_exam_date && <p className="text-xs text-muted-foreground">Data: {format(new Date(enrollment.theoretical_exam_date), 'dd/MM/yyyy')}</p>}
            </div>
            <div>
                <p className="font-medium">Exame Prático:</p>
                <Badge variant={enrollment.practical_exam_status === 'approved' ? 'success' : 'destructive'}>
                    {enrollment.practical_exam_status || 'N/A'}
                </Badge>
                {enrollment.practical_exam_date && <p className="text-xs text-muted-foreground">Data: {format(new Date(enrollment.practical_exam_date), 'dd/MM/yyyy')}</p>}
            </div>
        </div>
      </div>
    </StudentLayout>
  );
};

export default Exames;