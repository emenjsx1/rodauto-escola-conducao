import React from 'react';
import StudentLayout from '@/components/StudentLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useStudentAuth } from '@/hooks/use-student-auth';
import { useStudentEnrollment, EnrollmentData } from '@/hooks/use-student-enrollment';
import { Clock, CheckCircle, XCircle, Calendar, Loader2, TrendingUp, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

// Função auxiliar para determinar o display de status
const getStatusDisplay = (status: string | null, isFinal: boolean = false) => {
  if (!status || status === 'pending') {
    return { text: 'Pendente', icon: Clock, color: 'text-orange-500', description: isFinal ? 'Aguardando conclusão dos exames.' : 'Aguardando agendamento/resultado.', badgeVariant: 'secondary' };
  }
  if (status === 'approved' || status === 'concluido') {
    return { text: isFinal ? 'Concluído' : 'Aprovado', icon: CheckCircle, color: 'text-green-600', description: isFinal ? 'Parabéns! Curso concluído.' : 'Exame concluído com sucesso.', badgeVariant: 'default' };
  }
  if (status === 'rejected' || status === 'reprovado') {
    return { text: isFinal ? 'Reprovado' : 'Reprovado', icon: XCircle, color: 'text-destructive', description: 'Necessário reagendamento ou contato com a secretaria.', badgeVariant: 'destructive' };
  }
  if (status === 'em_curso') {
    return { text: 'Em Curso', icon: TrendingUp, color: 'text-blue-500', description: 'Continue focado nas aulas e exames.', badgeVariant: 'default' };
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
  const { studentCode } = useStudentAuth();
  const { enrollment, isLoading } = useStudentEnrollment();

  if (isLoading) {
    return (
      <StudentLayout title="Dashboard do Aluno">
        <div className="flex justify-center items-center h-40">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </StudentLayout>
    );
  }

  const paymentStatus = enrollment ? getStatusDisplay(enrollment.payment_status) : getStatusDisplay('');
  const finalStatus = enrollment ? getStatusDisplay(enrollment.final_status, true) : getStatusDisplay('');
  const studentName = enrollment?.full_name.split(' ')[0] || 'Aluno';
  const courseCategory = enrollment?.category || 'N/A';

  return (
    <StudentLayout title="Dashboard do Aluno">
      <div className="space-y-6">
        <h3 className="text-xl font-semibold">Bem-vindo(a), {studentName}!</h3>
        <p className="text-muted-foreground">Acompanhe seu progresso para a Categoria {courseCategory}.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* 1. Status da Inscrição (Pagamento) */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Status do Pagamento</CardTitle>
              <paymentStatus.icon className={`h-4 w-4 ${paymentStatus.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{paymentStatus.text}</div>
              <p className="text-xs text-muted-foreground">{paymentStatus.description}</p>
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
            status={enrollment?.theoretical_exam_status || null} 
            score={enrollment?.theoretical_exam_score || null} 
          />

          {/* 4. Exame Prático */}
          <ExamStatusCard 
            title="Exame Prático" 
            status={enrollment?.practical_exam_status || null} 
            score={enrollment?.practical_exam_score || null} 
          />
        </div>

        {/* Seção de Aulas (Mantendo mock por enquanto, mas com link) */}
        <Card className="mt-8">
            <CardHeader>
                <CardTitle className="text-xl flex items-center">
                    <Calendar className="h-5 w-5 mr-2 text-primary" /> Próximos Agendamentos
                </CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground">
                    {/* Mock data for next class */}
                    Teórica B: 15/10/2024 às 18:00
                </p>
                <p className="text-sm mt-2">
                    <a href="/aluno/aulas" className="text-primary hover:underline">Ver calendário completo em Minhas Aulas.</a>
                </p>
            </CardContent>
        </Card>
      </div>
    </StudentLayout>
  );
};

export default Dashboard;