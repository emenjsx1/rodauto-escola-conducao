import React from 'react';
import StudentLayout from '@/components/StudentLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useStudentAuth } from '@/hooks/use-student-auth';
import { useStudentEnrollment } from '@/hooks/use-student-enrollment';
import { Clock, CheckCircle, BookOpen, Calendar, Loader2 } from 'lucide-react';

const Dashboard = () => {
  const { studentCode } = useStudentAuth();
  const { enrollment, isLoading } = useStudentEnrollment();

  // Mock Data (usado para campos que ainda não estão no DB ou para fallback)
  const mockData = {
    nextClass: 'Teórica B: 15/10/2024 às 18:00',
    progress: '3/10 Aulas Teóricas Concluídas',
  };

  if (isLoading) {
    return (
      <StudentLayout title="Dashboard do Aluno">
        <div className="flex justify-center items-center h-40">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </StudentLayout>
    );
  }

  const statusDisplay = (status: string) => {
    switch (status) {
      case 'approved':
        return { text: 'Aprovado', icon: CheckCircle, color: 'text-green-500', description: 'Pagamento confirmado. Pronto para começar.' };
      case 'pending':
        return { text: 'Pendente', icon: Clock, color: 'text-orange-500', description: 'Aguardando aprovação do pagamento.' };
      case 'rejected':
        return { text: 'Rejeitado', icon: Clock, color: 'text-destructive', description: 'Pagamento rejeitado. Contacte a administração.' };
      default:
        return { text: 'Desconhecido', icon: Clock, color: 'text-muted-foreground', description: 'Status desconhecido.' };
    }
  };

  const currentStatus = enrollment ? statusDisplay(enrollment.payment_status) : statusDisplay('');
  const studentName = enrollment?.full_name.split(' ')[0] || 'Aluno';
  const courseCategory = enrollment?.category || 'N/A';

  return (
    <StudentLayout title="Dashboard do Aluno">
      <div className="space-y-6">
        <h3 className="text-xl font-semibold">Bem-vindo(a), {studentName}!</h3>
        <p className="text-muted-foreground">Aqui você pode acompanhar seu progresso e agendamentos para a Categoria {courseCategory}.</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Status da Inscrição</CardTitle>
              <currentStatus.icon className={`h-4 w-4 ${currentStatus.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{currentStatus.text}</div>
              <p className="text-xs text-muted-foreground">{currentStatus.description}</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Próxima Aula</CardTitle>
              <Calendar className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold">{mockData.nextClass}</div>
              <p className="text-xs text-muted-foreground">Verifique o calendário completo em Minhas Aulas.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Progresso</CardTitle>
              <BookOpen className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold">{mockData.progress}</div>
              <p className="text-xs text-muted-foreground">Foco na preparação teórica.</p>
            </CardContent>
          </Card>
        </div>

        {/* Seção de Notícias/Avisos */}
        <Card className="mt-8">
            <CardHeader>
                <CardTitle>Avisos Importantes</CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground">Lembre-se de estudar para o exame teórico. Utilize o simulador de quiz para praticar!</p>
            </CardContent>
        </Card>
      </div>
    </StudentLayout>
  );
};

export default Dashboard;