import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Calendar, CheckCircle, Clock, DollarSign, FileText, GraduationCap, Loader2, XCircle } from 'lucide-react';
import { useStudentEnrollment } from '@/hooks/use-student-enrollment';
import { useAuth } from '@/hooks/use-auth';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { useStudentClasses } from '@/hooks/use-student-classes';
import { useStudentExamRequests } from '@/hooks/use-student-exam-requests';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import Layout from '@/components/Layout'; // Importando Layout

const navItems = [
    { path: '/aluno/dashboard', label: 'Dashboard' },
    { path: '/aluno/aulas', label: 'Aulas' },
    { path: '/aluno/exames', label: 'Exames' },
    { path: '/aluno/documentos', label: 'Documentos' },
];

const Dashboard: React.FC = () => {
    const { user, isLoading: isLoadingAuth } = useAuth();
    const studentCode = user?.user_metadata?.student_code;
    const { data: enrollment, isLoading: isLoadingEnrollment } = useStudentEnrollment(studentCode || '');
    const { data: classes, isLoading: isLoadingClasses } = useStudentClasses(enrollment?.id || '');
    const { data: examRequests, isLoading: isLoadingRequests } = useStudentExamRequests(enrollment?.id || '');

    const isLoading = isLoadingAuth || isLoadingEnrollment || isLoadingClasses || isLoadingRequests;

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
                <div className="p-6 max-w-4xl mx-auto">
                    <h1 className="text-3xl font-bold mb-6">Painel do Aluno</h1>
                    <Card>
                        <CardHeader>
                            <CardTitle>Status da Inscrição</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p>Nenhuma inscrição encontrada ou seu código de aluno não está associado.</p>
                        </CardContent>
                    </Card>
                </div>
            </Layout>
        );
    }

    const theoreticalClassesCount = classes?.filter(c => c.class_type === 'theoretical' && c.status === 'concluida').length || 0;
    const practicalClassesCount = classes?.filter(c => c.class_type === 'practical' && c.status === 'concluida').length || 0;

    const theoreticalProgress = Math.min(100, (theoreticalClassesCount / 40) * 100);
    const practicalProgress = Math.min(100, (practicalClassesCount / 27) * 100);

    const hasCompletedTheoreticalClasses = theoreticalClassesCount >= 40;
    const hasCompletedPracticalClasses = practicalClassesCount >= 27;

    const theoreticalExamStatus = enrollment.theoretical_exam_status || 'pending';
    const practicalExamStatus = enrollment.practical_exam_status || 'pending';

    const getExamStatusBadge = (status: string) => {
        switch (status) {
            case 'approved':
                return <Badge variant="success" className="bg-green-500 hover:bg-green-500">Aprovado</Badge>;
            case 'rejected':
                return <Badge variant="destructive">Reprovado</Badge>;
            case 'pending':
            default:
                return <Badge variant="warning">Pendente</Badge>;
        }
    };

    const getPaymentStatusBadge = (status: string) => {
        switch (status) {
            case 'approved':
                return <Badge variant="success" className="bg-green-500 hover:bg-green-500">Aprovado</Badge>;
            case 'rejected':
                return <Badge variant="destructive">Rejeitado</Badge>;
            case 'pending':
            default:
                return <Badge variant="warning">Pendente</Badge>;
        }
    };

    const getFinalStatusBadge = (status: string | null) => {
        switch (status) {
            case 'concluido':
                return <Badge variant="success" className="bg-blue-600 hover:bg-blue-600">Concluído</Badge>;
            case 'reprovado':
                return <Badge variant="destructive">Reprovado</Badge>;
            case 'em_curso':
            default:
                return <Badge variant="default">Em Curso</Badge>;
        }
    };

    const nextClass = classes
        ?.filter(c => c.status === 'agendada')
        .sort((a, b) => new Date(a.class_date).getTime() - new Date(b.class_date).getTime())[0];

    const pendingExamRequest = examRequests?.find(r => r.status === 'pending');

    return (
        <Layout title="Aluno" navItems={navItems}>
            <div className="p-6 max-w-6xl mx-auto">
                <h1 className="text-3xl font-bold mb-6">Bem-vindo, {enrollment.full_name.split(' ')[0]}!</h1>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    {/* Card 1: Status Final */}
                    <Card className="shadow-lg">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Status Final do Curso</CardTitle>
                            <GraduationCap className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold mb-2">
                                {getFinalStatusBadge(enrollment.final_status)}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Início: {enrollment.start_date ? format(new Date(enrollment.start_date), 'PPP', { locale: ptBR }) : 'Aguardando aprovação de pagamento'}
                            </p>
                        </CardContent>
                    </Card>

                    {/* Card 2: Próxima Aula */}
                    <Card className="shadow-lg">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Próxima Aula Agendada</CardTitle>
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            {nextClass ? (
                                <>
                                    <div className="text-xl font-bold mb-1">
                                        {format(new Date(nextClass.class_date), 'PPP', { locale: ptBR })}
                                    </div>
                                    <p className="text-sm text-muted-foreground">
                                        {nextClass.class_type === 'theoretical' ? 'Teórica' : 'Prática'} - {nextClass.topic}
                                    </p>
                                </>
                            ) : (
                                <p className="text-lg font-semibold text-muted-foreground">Nenhuma aula agendada.</p>
                            )}
                        </CardContent>
                    </Card>

                    {/* Card 3: Status de Pagamento */}
                    <Card className="shadow-lg">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Status de Pagamento</CardTitle>
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold mb-2">
                                {getPaymentStatusBadge(enrollment.payment_status)}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Pago: {enrollment.amount_paid.toFixed(2)} MZN / Total: {enrollment.total_price.toFixed(2)} MZN
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Seção de Progresso e Exames */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Progresso das Aulas */}
                    <Card className="shadow-lg">
                        <CardHeader>
                            <CardTitle>Progresso das Aulas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {/* Teóricas */}
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <span className="font-medium">Aulas Teóricas (40h)</span>
                                    <span className={cn("font-bold", hasCompletedTheoreticalClasses ? "text-success" : "text-primary")}>
                                        {theoreticalClassesCount}/40
                                    </span>
                                </div>
                                {/* CORREÇÃO 7: Usando className para estilizar o indicador */}
                                <Progress 
                                    value={theoreticalProgress} 
                                    className="h-2" 
                                    indicatorClassName={hasCompletedTheoreticalClasses ? "bg-green-500" : "bg-primary"} 
                                />
                            </div>

                            {/* Práticas */}
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <span className="font-medium">Aulas Práticas (27h)</span>
                                    <span className={cn("font-bold", hasCompletedPracticalClasses ? "text-success" : "text-primary")}>
                                        {practicalClassesCount}/27
                                    </span>
                                </div>
                                {/* CORREÇÃO 8: Usando className para estilizar o indicador */}
                                <Progress 
                                    value={practicalProgress} 
                                    className="h-2" 
                                    indicatorClassName={hasCompletedPracticalClasses ? "bg-green-500" : "bg-primary"} 
                                />
                            </div>
                            
                            <div className="pt-4">
                                <Link to="/aluno/aulas">
                                    <Button variant="outline" className="w-full">Ver Detalhes das Aulas</Button>
                                </Link>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Status dos Exames */}
                    <Card className="shadow-lg">
                        <CardHeader>
                            <CardTitle>Status dos Exames</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {/* Exame Teórico */}
                            <div className="flex justify-between items-center border-b pb-3">
                                <span className="font-medium flex items-center"><FileText className="h-4 w-4 mr-2" /> Exame Teórico</span>
                                {getExamStatusBadge(theoreticalExamStatus)}
                            </div>
                            
                            {/* Exame Prático */}
                            <div className="flex justify-between items-center border-b pb-3">
                                <span className="font-medium flex items-center"><FileText className="h-4 w-4 mr-2" /> Exame Prático</span>
                                {getExamStatusBadge(practicalExamStatus)}
                            </div>

                            {/* Solicitações Pendentes */}
                            <div className="pt-2">
                                <div className="flex justify-between items-center">
                                    <span className="font-medium flex items-center"><Clock className="h-4 w-4 mr-2" /> Solicitações Pendentes</span>
                                    <Badge variant={pendingExamRequest ? 'warning' : 'secondary'}>
                                        {pendingExamRequest ? '1 Pendente' : 'Nenhuma'}
                                    </Badge>
                                </div>
                            </div>

                            <div className="pt-4">
                                <Link to="/aluno/exames">
                                    <Button variant="outline" className="w-full">Gerir Exames e Solicitações</Button>
                                </Link>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </Layout>
    );
};

export default Dashboard;