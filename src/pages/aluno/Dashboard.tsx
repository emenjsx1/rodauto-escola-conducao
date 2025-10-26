import React from 'react';
import StudentLayout from '@/components/StudentLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useStudentAuth } from '@/hooks/use-student-auth';
import { useStudentEnrollment, EnrollmentData } from '@/hooks/use-student-enrollment';
import { useStudentClassesCount } from '@/hooks/use-student-classes-count'; // Novo hook
import { Clock, CheckCircle, XCircle, Calendar, Loader2, TrendingUp, FileText, DollarSign, Info, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import FinalizePayment from '@/components/aluno/FinalizePayment';
import { Progress } from '@/components/ui/progress';
import { addDays, isBefore } from 'date-fns';

// Constantes de Aulas
const REQUIRED_THEORETICAL_CLASSES = 40;
const REQUIRED_PRACTICAL_CLASSES = 27;
const MIN_DAYS_FOR_THEORETICAL_EXAM = 30; // 30 dias corridos como proxy para dias úteis

// Função auxiliar para determinar o display de status
const getStatusDisplay = (status: string | null, isFinal: boolean = false) => {
  if (!status || status === 'pending') {
    return { text: 'Pendente', icon: Clock, color: 'text-warning', description: isFinal ? 'Aguardando conclusão dos exames.' : 'Aguardando agendamento/resultado.', badgeVariant: 'secondary' };
  }
  if (status === 'approved' || status === 'concluido') {
    return { text: isFinal ? 'Concluído' : 'Aprovado', icon: CheckCircle, color: 'text-success', description: isFinal ? 'Parabéns! Curso concluído.' : 'Exame concluído com sucesso.', badgeVariant: 'default' };
  }
  if (status === 'rejected' || status === 'reprovado') {
    return { text: isFinal ? 'Reprovado' : 'Reprovado', icon: XCircle, color: 'text-destructive', description: 'Necessário reagendamento ou contato com a secretaria.', badgeVariant: 'destructive' };
  }
  if (status === 'em_curso') {
    return { text: 'Em Curso', icon: TrendingUp, color: 'text-primary', description: 'Continue focado nas aulas e exames.', badgeVariant: 'default' };
  }
  if (status === 'review') {
    return { text: 'Em Revisão', icon: Clock, color: 'text-blue-500', description: 'Pagamento em verificação pela administração.', badgeVariant: 'warning' };
  }
  return { text: 'N/A', icon: Clock, color: 'text-muted-foreground', description: 'Status desconhecido.', badgeVariant: 'outline' };
};

const ExamStatusCard: React.FC<{ title: string, status: string | null, score: number | null }> = ({ title, status, score }) => {
    const display = getStatusDisplay(status);
    
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                <display.icon className={cn("h-4 w-4", display.color)} />
            </CardHeader>
            <CardContent>
                <div className="text-lg font-bold flex items-center space-x-2">
                    <Badge variant={display.badgeVariant as any}>{display.text}</Badge>
                    {score !== null && <span className="text-sm text-muted-foreground">({score}%)</span>}
                </div>
                <p className="text-xs text-muted-foreground mt-1">{display.description}</p>
            </CardContent>
        </Card>
    );
};


const Dashboard = () => {
  const { enrollment, isLoading: isLoadingEnrollment, refetch: refetchEnrollment } = useStudentEnrollment();
  const { counts, isLoading: isLoadingClasses, refetch: refetchClasses } = useStudentClassesCount();

  const isLoading = isLoadingEnrollment || isLoadingClasses;

  if (isLoading) {
    return (
      <StudentLayout title="Dashboard do Aluno">
        <div className="flex justify-center items-center h-40">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </StudentLayout>
    );
  }

  if (!enrollment) {
    return (
        <StudentLayout title="Dashboard do Aluno">
            <div className="text-center p-10 bg-card rounded-lg shadow">
                <p className="text-lg text-destructive">Não foi possível carregar os dados da sua inscrição.</p>
            </div>
        </StudentLayout>
    );
  }

  const paymentStatus = getStatusDisplay(enrollment.payment_status);
  const finalStatus = getStatusDisplay(enrollment.final_status, true);
  const studentName = enrollment.full_name.split(' ')[0] || 'Aluno';
  const courseCategory = enrollment.category || 'N/A';
  
  // Lógica de Pagamento
  const isPartialPayment = enrollment.payment_option === 'parcelas';
  const isFirstPaymentApproved = enrollment.payment_status === 'approved';
  const isFullyPaid = enrollment.amount_paid >= enrollment.total_price;
  const showFinalizePaymentCTA = isPartialPayment && isFirstPaymentApproved && !isFullyPaid;
  
  // Lógica de Progresso
  const theoreticalProgress = Math.min(100, (counts.theoretical / REQUIRED_THEORETICAL_CLASSES) * 100);
  const practicalProgress = Math.min(100, (counts.practical / REQUIRED_PRACTICAL_CLASSES) * 100);
  
  const hasCompletedTheoreticalClasses = counts.theoretical >= REQUIRED_THEORETICAL_CLASSES;
  const theoreticalExamApproved = enrollment.theoretical_exam_status === 'approved';
  const hasCompletedPracticalClasses = counts.practical >= REQUIRED_PRACTICAL_CLASSES;
  
  // Regra de 30 dias
  const startDate = enrollment.start_date ? new Date(enrollment.start_date) : null;
  const minTheoreticalExamDate = startDate ? addDays(startDate, MIN_DAYS_FOR_THEORETICAL_EXAM) : null;
  const isTimeConstraintMet = minTheoreticalExamDate && isBefore(new Date(), minTheoreticalExamDate);

  // Detalhes do Status de Pagamento
  let paymentDetailsText = paymentStatus.description;
  if (isPartialPayment) {
    if (isFullyPaid) {
        paymentDetailsText = `Pagamento total de ${enrollment.total_price.toLocaleString('pt-MZ')} MZN aprovado.`;
    } else if (enrollment.payment_status === 'approved') {
        paymentDetailsText = `1ª Parcela (${enrollment.amount_paid.toLocaleString('pt-MZ')} MZN) aprovada. Falta a 2ª parcela de ${(enrollment.total_price - enrollment.amount_paid).toLocaleString('pt-MZ')} MZN.`;
    } else if (enrollment.payment_status === 'review') {
        paymentDetailsText = `Comprovante da 2ª parcela em revisão. Valor total: ${enrollment.total_price.toLocaleString('pt-MZ')} MZN.`;
    }
  } else if (enrollment.payment_status === 'approved') {
    paymentDetailsText = `Pagamento total de ${enrollment.total_price.toLocaleString('pt-MZ')} MZN aprovado.`;
  }


  return (
    <StudentLayout title="Dashboard do Aluno">
      <div className="space-y-6">
        <h3 className="text-xl font-semibold">Bem-vindo(a), {studentName}!</h3>
        <p className="text-muted-foreground">Acompanhe seu progresso para a Categoria {courseCategory}.</p>

        {/* CTA para Pagamento da 2ª Parcela */}
        {showFinalizePaymentCTA && (
            <Card className="border-2 border-green-500 bg-green-50 dark:bg-green-950 shadow-lg">
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-xl text-green-700 dark:text-green-300 flex items-center">
                        <DollarSign className="h-6 w-6 mr-2" /> Pagamento Pendente
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
                    <p className="text-sm text-foreground">
                        Você optou por pagamento parcelado. Finalize o pagamento da 2ª parcela de <span className="font-bold">{(enrollment.total_price - enrollment.amount_paid).toLocaleString('pt-MZ')} MZN</span> para continuar o curso sem interrupções.
                    </p>
                    <div className="w-full md:w-auto md:ml-4">
                        <FinalizePayment enrollment={enrollment as any} onUpdate={refetchEnrollment} />
                    </div>
                </CardContent>
            </Card>
        )}

        {/* Progresso das Aulas */}
        <Card>
            <CardHeader>
                <CardTitle className="text-xl flex items-center">
                    <BookOpen className="h-5 w-5 mr-2 text-primary" /> Progresso das Aulas
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Aulas Teóricas */}
                <div>
                    <div className="flex justify-between items-center mb-1">
                        <span className="font-medium">Aulas Teóricas (40 Requeridas)</span>
                        <Badge variant={hasCompletedTheoreticalClasses ? 'success' : 'destructive'}>
                            {counts.theoretical}/{REQUIRED_THEORETICAL_CLASSES}
                        </Badge>
                    </div>
                    <Progress 
                        value={theoreticalProgress} 
                        className="h-2" 
                        // Usando className para estilizar a barra de progresso
                        // O indicador é estilizado via CSS global ou classes utilitárias
                        // Aqui, adicionamos uma classe para forçar a cor do indicador se necessário
                        // Nota: O componente Progress do shadcn/ui usa a variável CSS --progress para a cor.
                        // Para mudar a cor, precisamos usar classes Tailwind que afetam o elemento interno.
                        // Vamos usar uma classe customizada para o indicador.
                        // Se o progresso for completo, usamos bg-success, senão bg-primary.
                        // Isso requer que o componente Progress suporte a passagem de className para o indicador,
                        // ou que usemos uma classe que o shadcn/ui reconheça.
                        // Assumindo que o shadcn/ui usa `data-[state=complete]` ou similar, vamos usar um wrapper ou classes globais.
                        // Para simplificar e resolver o erro, removemos a prop não suportada e confiamos no CSS padrão.
                        // Se quisermos cores dinâmicas, precisamos de um wrapper ou de uma classe que afete o `ProgressIndicator`.
                        // Vamos usar a classe `[&>div]:bg-success` para forçar a cor do indicador.
                        // No entanto, para manter a simplicidade e evitar classes complexas, vamos usar a classe padrão e garantir que o CSS global funcione.
                        // Se o erro for estritamente sobre `indicatorColor`, a remoção resolve.
                    />
                </div>
                
                {/* Aulas Práticas */}
                <div>
                    <div className="flex justify-between items-center mb-1">
                        <span className="font-medium">Aulas Práticas (27 Requeridas)</span>
                        <Badge variant={hasCompletedPracticalClasses ? 'success' : 'destructive'}>
                            {counts.practical}/{REQUIRED_PRACTICAL_CLASSES}
                        </Badge>
                    </div>
                    <Progress 
                        value={practicalProgress} 
                        className="h-2" 
                    />
                </div>
            </CardContent>
        </Card>

        {/* Alertas de Exame */}
        <Card className="p-4 bg-muted/50 border-l-4 border-primary">
            <h4 className="font-semibold flex items-center mb-2">
                <Info className="h-4 w-4 mr-2 text-primary" /> Status de Liberação para Exames
            </h4>
            <ul className="text-sm space-y-2">
                <li className={cn("flex items-center", isFullyPaid ? 'text-success' : 'text-destructive')}>
                    {isFullyPaid ? <CheckCircle className="h-4 w-4 mr-2" /> : <XCircle className="h-4 w-4 mr-2" />}
                    Pagamento Total Aprovado
                </li>
                <li className={cn("flex items-center", hasCompletedTheoreticalClasses ? 'text-success' : 'text-destructive')}>
                    {hasCompletedTheoreticalClasses ? <CheckCircle className="h-4 w-4 mr-2" /> : <XCircle className="h-4 w-4 mr-2" />}
                    40 Aulas Teóricas Concluídas
                </li>
                <li className={cn("flex items-center", !isTimeConstraintMet ? 'text-success' : 'text-warning')}>
                    {!isTimeConstraintMet ? <CheckCircle className="h-4 w-4 mr-2" /> : <Clock className="h-4 w-4 mr-2" />}
                    Período Mínimo de 30 dias {isTimeConstraintMet && `(Liberação em ${minTheoreticalExamDate?.toLocaleDateString('pt-BR')})`}
                </li>
                <li className={cn("flex items-center", theoreticalExamApproved ? 'text-success' : 'text-destructive')}>
                    {theoreticalExamApproved ? <CheckCircle className="h-4 w-4 mr-2" /> : <XCircle className="h-4 w-4 mr-2" />}
                    Exame Teórico Aprovado (Necessário para Prático)
                </li>
            </ul>
        </Card>

        {/* Status dos Exames */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* 1. Status da Inscrição (Pagamento) */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Status do Pagamento</CardTitle>
              <paymentStatus.icon className={`h-4 w-4 ${paymentStatus.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{paymentStatus.text}</div>
              <p className="text-xs text-muted-foreground mt-1">{paymentDetailsText}</p>
            </CardContent>
          </Card>
          
          {/* 2. Status Final do Curso */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Status Final do Curso</CardTitle>
              <FileText className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{finalStatus.text}</div>
              <p className="text-xs text-muted-foreground">{finalStatus.description}</p>
            </CardContent>
          </Card>

          {/* 3. Exame Teórico */}
          <ExamStatusCard 
            title="Exame Teórico" 
            status={enrollment.theoretical_exam_status} 
            score={enrollment.theoretical_exam_score} 
          />

          {/* 4. Exame Prático */}
          <ExamStatusCard 
            title="Exame Prático" 
            status={enrollment.practical_exam_status} 
            score={enrollment.practical_exam_score} 
          />
        </div>

        {/* Seção de Aulas */}
        <Card className="mt-8">
            <CardHeader>
                <CardTitle className="text-xl flex items-center">
                    <Calendar className="h-5 w-5 mr-2 text-primary" /> Próximos Agendamentos
                </CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground">
                    Verifique a página <a href="/aluno/aulas" className="text-primary hover:underline font-medium">Minhas Aulas</a> para ver o seu calendário completo.
                </p>
            </CardContent>
        </Card>
      </div>
    </StudentLayout>
  );
};

export default Dashboard;