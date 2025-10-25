import React from 'react';
import StudentLayout from '@/components/StudentLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useStudentAuth } from '@/hooks/use-student-auth';
import { Clock, CheckCircle, BookOpen, Calendar } from 'lucide-react';

const Dashboard = () => {
  const { studentCode } = useStudentAuth();

  // Mock Data (replace with Supabase fetch later)
  const mockData = {
    status: 'Aprovado',
    nextClass: 'Teórica B: 15/10/2024 às 18:00',
    progress: '3/10 Aulas Teóricas Concluídas',
  };

  return (
    <StudentLayout title="Dashboard do Aluno">
      <div className="space-y-6">
        <h3 className="text-xl font-semibold">Bem-vindo, Aluno {studentCode}!</h3>
        <p className="text-muted-foreground">Aqui você pode acompanhar seu progresso e agendamentos.</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Status da Inscrição</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{mockData.status}</div>
              <p className="text-xs text-muted-foreground">Pagamento confirmado.</p>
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
            </p>
            </CardContent>
        </Card>
      </div>
    </StudentLayout>
  );
};

export default Dashboard;