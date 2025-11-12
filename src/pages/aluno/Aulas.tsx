import React from 'react';
import StudentLayout from '@/components/StudentLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar, Clock, CheckCircle, XCircle, BookOpen, Info, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useStudentClasses, ClassData } from '@/hooks/use-student-classes';
import { useStudentEnrollment } from '@/hooks/use-student-enrollment';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
// import ClassRegistrationForm from '@/components/aluno/ClassRegistrationForm'; // Removido

const getClassStatusDisplay = (status: ClassData['status']) => {
    switch (status) {
        case 'concluida':
            return { icon: CheckCircle, color: 'text-green-600', text: 'Concluída' };
        case 'cancelada':
            return { icon: XCircle, color: 'text-destructive', text: 'Cancelada' };
        case 'agendada':
        default:
            return { icon: Clock, color: 'text-orange-500', text: 'Agendada' };
    }
};

const ClassItem: React.FC<{ aula: ClassData }> = ({ aula }) => {
    const display = getClassStatusDisplay(aula.status);
    const date = new Date(aula.class_date);
    const formattedDate = format(date, 'dd/MM/yyyy', { locale: ptBR });
    const formattedTime = format(date, 'HH:mm');

    return (
        <div className={cn(
            "flex items-center justify-between p-3 border rounded-lg transition-colors",
            aula.status === 'agendada' ? "bg-primary/5 border-primary/20" : "bg-muted/50"
        )}>
            <div className="flex items-center space-x-4">
                <BookOpen className={cn("h-6 w-6", aula.class_type === 'teorica' ? 'text-blue-600' : 'text-green-600')} />
                <div>
                    <p className="font-semibold">
                        {aula.class_type === 'teorica' ? 'Aula Teórica' : 'Aula Prática'} - {aula.topic}
                    </p>
                    <p className="text-sm text-muted-foreground flex items-center">
                        <Calendar className="h-3 w-3 mr-1" /> {formattedDate} 
                        <Clock className="h-3 w-3 ml-3 mr-1" /> {formattedTime}
                    </p>
                </div>
            </div>
            <span className={cn("text-sm font-medium", display.color)}>{display.text}</span>
        </div>
    );
};

const Aulas = () => {
  const { enrollment, isLoading: isLoadingEnrollment } = useStudentEnrollment();
  const { classes, isLoading: isLoadingClasses, refetch: refetchClasses } = useStudentClasses();

  const isLoading = isLoadingEnrollment || isLoadingClasses;

  const upcomingClasses = classes.filter(c => c.status === 'agendada');
  const historyClasses = classes.filter(c => c.status !== 'agendada');

  if (isLoading) {
    return (
        <StudentLayout title="Minhas Aulas e Agendamentos">
            <div className="flex justify-center items-center h-40">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        </StudentLayout>
    );
  }
  
  if (!enrollment) {
    return (
        <StudentLayout title="Minhas Aulas e Agendamentos">
            <div className="text-center p-10 bg-card rounded-lg shadow">
                <p className="text-lg text-destructive">Não foi possível carregar os dados da sua inscrição.</p>
            </div>
        </StudentLayout>
    );
  }

  return (
    <StudentLayout title="Minhas Aulas e Agendamentos">
      <div className="space-y-8">
        <p className="text-muted-foreground">Acompanhe o seu histórico de aulas agendadas e concluídas pela administração.</p>

        {/* Formulário de Registro Manual (REMOVIDO) */}
        <Card className="p-6 border-l-4 border-primary bg-primary/5">
            <h3 className="text-xl font-semibold flex items-center text-primary">
                <BookOpen className="h-5 w-5 mr-2" /> Registro de Aulas
            </h3>
            <p className="text-sm text-muted-foreground mt-2">
                O registro de aulas é feito exclusivamente pela administração/instrutor. Verifique o seu histórico abaixo.
            </p>
        </Card>

        {/* Próximas Aulas (Agendadas pelo Admin) */}
        <Card>
            <CardHeader>
                <CardTitle className="text-xl">Próximas Aulas Agendadas ({upcomingClasses.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {upcomingClasses.length > 0 ? (
                    upcomingClasses.map(aula => <ClassItem key={aula.id} aula={aula} />)
                ) : (
                    <div className="text-muted-foreground text-center py-4 flex items-center justify-center space-x-2">
                        <Info className="h-4 w-4" />
                        <p>Nenhuma aula agendada pelo instrutor no momento.</p>
                    </div>
                )}
            </CardContent>
        </Card>

        {/* Histórico de Aulas (Concluídas pelo Admin) */}
        <Card>
            <CardHeader>
                <CardTitle className="text-xl">Histórico de Aulas Concluídas ({historyClasses.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {historyClasses.length > 0 ? (
                    historyClasses.map(aula => <ClassItem key={aula.id} aula={aula} />)
                ) : (
                    <p className="text-muted-foreground text-center py-4">Nenhuma aula concluída ou cancelada.</p>
                )}
            </CardContent>
        </Card>
      </div>
    </StudentLayout>
  );
};

export default Aulas;