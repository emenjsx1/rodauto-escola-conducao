import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar as CalendarIcon, Clock, FileText, Loader2, MessageSquare, PlusCircle, Send } from 'lucide-react';
import { useStudentEnrollment } from '@/hooks/use-student-enrollment';
import { useAuth } from '@/hooks/use-auth';
import { useStudentExamRequests } from '@/hooks/use-student-exam-requests';
import { format, isBefore, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { ExamRequest } from '@/types/enrollment'; // Importando o tipo centralizado
import Layout from '@/components/Layout'; // Importando Layout

const EXAM_TYPES = [
    { value: 'theoretical', label: 'Exame Teórico' },
    { value: 'practical', label: 'Exame Prático' },
];

const getStatusBadge = (status: string) => {
    switch (status) {
        case 'approved':
            return <Badge variant="success" className="bg-green-500 hover:bg-green-500">Aprovado</Badge>;
        case 'rejected':
            return <Badge variant="destructive">Reprovado</Badge>;
        case 'pending':
            return <Badge variant="warning">Pendente</Badge>;
        default:
            return <Badge variant="secondary">{status}</Badge>;
    }
};

const getRequestStatusBadge = (status: string) => {
    switch (status) {
        case 'approved':
            return <Badge variant="success">Agendado</Badge>;
        case 'rejected':
            return <Badge variant="destructive">Rejeitado</Badge>;
        case 'pending':
        default:
            return <Badge variant="warning">Pendente</Badge>;
    }
};

interface RequestFormState {
    exam_type: 'theoretical' | 'practical';
    suggested_date: Date | undefined;
    message: string;
}

const navItems = [
    { path: '/aluno/dashboard', label: 'Dashboard' },
    { path: '/aluno/aulas', label: 'Aulas' },
    { path: '/aluno/exames', label: 'Exames' },
    { path: '/aluno/documentos', label: 'Documentos' },
];

const Exames: React.FC = () => {
    const { user } = useAuth();
    const studentCode = user?.user_metadata?.student_code;
    const { data: enrollment, isLoading: isLoadingEnrollment } = useStudentEnrollment(studentCode || '');
    const { data: requests, isLoading: isLoadingRequests, refetch: refetchRequests } = useStudentExamRequests(enrollment?.id || '');

    const isLoading = isLoadingEnrollment || isLoadingRequests;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formData, setFormData] = useState<RequestFormState>({
        exam_type: 'theoretical',
        suggested_date: undefined,
        message: '',
    });
    const [isSubmitting, setIsSubmitting] = useState(false);

    const theoreticalExamStatus = enrollment?.theoretical_exam_status || 'pending';
    const practicalExamStatus = enrollment?.practical_exam_status || 'pending';

    const isFullyPaid = enrollment?.amount_paid === enrollment?.total_price && enrollment?.payment_status === 'approved';
    const theoreticalExamApproved = theoreticalExamStatus === 'approved';

    // Regra de 30 dias
    const startDate = enrollment?.start_date ? new Date(enrollment.start_date) : null;
    const minTheoreticalExamDate = startDate ? addDays(startDate, 30) : null;
    const isTimeConstraintMet = minTheoreticalExamDate && isBefore(new Date(), minTheoreticalExamDate); 

    const canRequestTheoretical = isFullyPaid && theoreticalExamStatus !== 'approved' && theoreticalExamStatus !== 'rejected' && !isTimeConstraintMet;
    const canRequestPractical = isFullyPaid && theoreticalExamApproved && practicalExamStatus !== 'approved' && practicalExamStatus !== 'rejected';

    const availableExamTypes = useMemo(() => {
        const types = [];
        if (canRequestTheoretical) {
            types.push({ value: 'theoretical', label: 'Exame Teórico' });
        }
        if (canRequestPractical) {
            types.push({ value: 'practical', label: 'Exame Prático' });
        }
        return types;
    }, [canRequestTheoretical, canRequestPractical]);

    const handleRequestSubmit = async () => {
        if (!enrollment || !formData.suggested_date) {
            toast.error('Selecione uma data sugerida.');
            return;
        }

        setIsSubmitting(true);

        const payload: Omit<ExamRequest, 'id' | 'created_at' | 'status' | 'admin_response' | 'scheduled_date' | 'scheduled_time' | 'scheduled_location'> = {
            enrollment_id: enrollment.id,
            exam_type: formData.exam_type,
            suggested_date: formData.suggested_date.toISOString(),
            message: formData.message,
            request_date: new Date().toISOString(),
        };

        try {
            const { error } = await supabase
                .from('exam_requests')
                .insert(payload);

            if (error) throw error;

            toast.success('Solicitação de exame enviada com sucesso! Aguarde a aprovação do administrador.');
            refetchRequests();
            setIsModalOpen(false);
            setFormData({ exam_type: 'theoretical', suggested_date: undefined, message: '' });
        } catch (e) {
            console.error('Erro ao enviar solicitação:', e);
            toast.error('Falha ao enviar a solicitação. Tente novamente.');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-screen">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!enrollment) {
        return (
            <Layout title="Aluno" navItems={navItems}>
                <div className="p-6 max-w-4xl mx-auto">Nenhuma inscrição encontrada.</div>
            </Layout>
        );
    }

    return (
        <Layout title="Aluno" navItems={navItems}>
            <div className="p-6 max-w-6xl mx-auto">
                <h1 className="text-3xl font-bold mb-6">Gestão de Exames</h1>

                {/* Status dos Exames */}
                <Card className="mb-6 shadow-lg">
                    <CardHeader>
                        <CardTitle>Status Atual</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex justify-between items-center border-b pb-2">
                            <span className="font-medium flex items-center"><FileText className="h-4 w-4 mr-2" /> Exame Teórico</span>
                            {getStatusBadge(theoreticalExamStatus)}
                        </div>
                        <div className="flex justify-between items-center border-b pb-2">
                            <span className="font-medium flex items-center"><FileText className="h-4 w-4 mr-2" /> Exame Prático</span>
                            {getStatusBadge(practicalExamStatus)}
                        </div>
                    </CardContent>
                </Card>

                {/* Solicitar Novo Exame */}
                <Card className="mb-6 shadow-lg">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Solicitar Exame</CardTitle>
                        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                            <DialogTrigger asChild>
                                <Button disabled={availableExamTypes.length === 0}>
                                    <PlusCircle className="h-4 w-4 mr-2" /> Nova Solicitação
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[425px]">
                                <DialogHeader>
                                    <DialogTitle>Solicitar Agendamento de Exame</DialogTitle>
                                    <DialogDescription>
                                        Preencha os detalhes para solicitar o agendamento do seu próximo exame.
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="grid gap-4 py-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="exam_type">Tipo de Exame</Label>
                                        <Select
                                            value={formData.exam_type}
                                            onValueChange={(value: 'theoretical' | 'practical') => setFormData(prev => ({ ...prev, exam_type: value }))}
                                        >
                                            <SelectTrigger id="exam_type">
                                                <SelectValue placeholder="Selecione o tipo de exame" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {availableExamTypes.map(type => (
                                                    <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="suggested_date">Data Sugerida</Label>
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <Button
                                                    variant={"outline"}
                                                    className={cn(
                                                        "w-full justify-start text-left font-normal",
                                                        !formData.suggested_date && "text-muted-foreground"
                                                    )}
                                                >
                                                    {/* CORREÇÃO 15: CalendarIcon importado */}
                                                    <CalendarIcon className="mr-2 h-4 w-4" /> 
                                                    {formData.suggested_date ? format(formData.suggested_date, "PPP", { locale: ptBR }) : "Selecione a data sugerida"}
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0">
                                                <Calendar
                                                    mode="single"
                                                    selected={formData.suggested_date}
                                                    onSelect={(date) => setFormData(prev => ({ ...prev, suggested_date: date }))}
                                                    initialFocus
                                                    locale={ptBR}
                                                    // Garante que a data mínima seja respeitada para o teórico
                                                    disabled={(date) => {
                                                        if (formData.exam_type === 'theoretical' && minTheoreticalExamDate) {
                                                            return isBefore(date, minTheoreticalExamDate);
                                                        }
                                                        return false;
                                                    }}
                                                />
                                            </PopoverContent>
                                        </Popover>
                                        {formData.exam_type === 'theoretical' && minTheoreticalExamDate && isTimeConstraintMet && (
                                            <p className="text-xs text-muted-foreground mt-1">
                                                O exame teórico só pode ser agendado a partir de {format(minTheoreticalExamDate, 'PPP', { locale: ptBR })} (30 dias após o início do curso).
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="message">Mensagem (Opcional)</Label>
                                        <Textarea
                                            id="message"
                                            value={formData.message}
                                            onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                                            placeholder="Ex: Prefiro horários da manhã."
                                        />
                                    </div>
                                </div>
                                <DialogFooter>
                                    <Button onClick={handleRequestSubmit} disabled={isSubmitting || !formData.suggested_date}>
                                        {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                                        Enviar Solicitação
                                    </Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </CardHeader>
                    <CardContent>
                        {availableExamTypes.length === 0 ? (
                            <p className="text-muted-foreground">
                                Você já solicitou ou concluiu todos os exames disponíveis, ou ainda não cumpriu os requisitos (pagamento total, aulas mínimas, aprovação no teórico).
                            </p>
                        ) : (
                            <p className="text-muted-foreground">
                                Você pode solicitar o agendamento de: {availableExamTypes.map(t => t.label).join(' e ')}.
                            </p>
                        )}
                    </CardContent>
                </Card>

                {/* Histórico de Solicitações */}
                <Card className="shadow-lg">
                    <CardHeader>
                        <CardTitle>Histórico de Solicitações</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {requests && requests.length > 0 ? (
                            <div className="space-y-4">
                                {requests.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).map((request) => (
                                    <div key={request.id} className="border p-4 rounded-lg flex justify-between items-start">
                                        <div>
                                            <p className="font-semibold capitalize">
                                                {request.exam_type === 'theoretical' ? 'Exame Teórico' : 'Exame Prático'}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                Solicitado em: {format(new Date(request.request_date), 'PPP', { locale: ptBR })}
                                            </p>
                                            {request.status === 'approved' && request.scheduled_date && (
                                                <div className="mt-2 text-sm text-green-600 font-medium flex items-center">
                                                    <CalendarIcon className="h-4 w-4 mr-1" /> Agendado para: {format(new Date(request.scheduled_date), 'PPP', { locale: ptBR })} às {request.scheduled_time}
                                                </div>
                                            )}
                                            {request.message && (
                                                <div className="mt-2 text-xs text-gray-600 flex items-start">
                                                    <MessageSquare className="h-3 w-3 mr-1 mt-1 flex-shrink-0" /> Mensagem: {request.message}
                                                </div>
                                            )}
                                            {request.admin_response && (
                                                <div className="mt-2 text-xs text-gray-800 bg-gray-100 p-2 rounded">
                                                    Resposta Admin: {request.admin_response}
                                                </div>
                                            )}
                                        </div>
                                        {getRequestStatusBadge(request.status)}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-muted-foreground">Nenhuma solicitação de exame encontrada.</p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </Layout>
    );
};

export default Exames;