import React from 'react';
import StudentLayout from '@/components/StudentLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useStudentEnrollment, EnrollmentData } from '@/hooks/use-student-enrollment';
import { Loader2, CheckCircle, XCircle, Clock, Calendar, TrendingUp, FileText } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

const getExamStatusDisplay = (status: string | null) => {
  if (!status || status === 'pending') {
    return { icon: Clock, color: 'text-orange-500', text: 'Pendente', badgeVariant: 'secondary' };
  }
  if (status === 'approved') {
    return { icon: CheckCircle, color: 'text-green-600', text: 'Aprovado', badgeVariant: 'default' };
  }
  if (status === 'rejected') {
    return { icon: XCircle, color: 'text-destructive', text: 'Reprovado', badgeVariant: 'destructive' };
  }
  return { icon: Clock, color: 'text-muted-foreground', text: 'N/A', badgeVariant: 'outline' };
};

const ExamCard: React.FC<{ 
    title: string; 
    status: string | null; 
    date: string | null; 
    score: number | null;
    isFinal?: boolean;
}> = ({ title, status, date, score, isFinal = false }) => {
  const display = getExamStatusDisplay(status);
  const formattedDate = date ? format(new Date(date), 'dd MMMM yyyy', { locale: ptBR }) : 'Não agendado';

  return (
    <Card className={cn("shadow-lg", display.text === 'Aprovado' && 'border-green-500')}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xl font-semibold">{title}</CardTitle>
        <display.icon className={cn("h-6 w-6", display.color)} />
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center space-x-2">
            <Badge variant={display.badgeVariant as any}>{display.text}</Badge>
        </div>
        
        <div className="text-sm space-y-1">
            <p className="flex items-center text-muted-foreground">
                <Calendar className="h-4 w-4 mr-2" />
                Data: <span className="font-medium text-foreground ml-1">{formattedDate}</span>
            </p>
            {score !== null && (
                <p className="flex items-center text-muted-foreground">
                    <TrendingUp className="h-4 w-4 mr-2" />
                    Pontuação: <span className="font-medium text-foreground ml-1">{score}%</span>
                </p>
            )}
        </div>
        
        {isFinal && status === 'concluido' && (
            <p className="text-sm text-green-600 font-medium pt-2 border-t">
                Parabéns! Você concluiu o curso com sucesso.
            </p>
        )}
        {isFinal && status === 'reprovado' && (
            <p className="text-sm text-destructive font-medium pt-2 border-t">
                Você foi reprovado. Entre em contato para agendar a repetição do exame.
            </p>
        )}
      </CardContent>
    </Card>
  );
};

const Exames = () => {
  const { enrollment, isLoading, error } = useStudentEnrollment();

  if (isLoading) {
    return (
      <StudentLayout title="Status dos Exames">
        <div className="flex justify-center items-center h-40">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </StudentLayout>
    );
  }

  if (error || !enrollment) {
    return (
      <StudentLayout title="Status dos Exames">
        <div className="text-center p-10 bg-card rounded-lg shadow">
          <p className="text-lg text-destructive">Não foi possível carregar os dados dos exames.</p>
        </div>
      </StudentLayout>
    );
  }

  const finalStatusDisplay = getExamStatusDisplay(enrollment.final_status);

  return (
    <StudentLayout title="Status dos Exames">
      <p className="text-lg text-muted-foreground mb-8">
        Acompanhe o seu progresso nos exames teórico e prático.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Exame Teórico */}
        <ExamCard 
          title="Exame Teórico"
          status={enrollment.theoretical_exam_status}
          date={enrollment.theoretical_exam_date}
          score={enrollment.theoretical_exam_score}
        />

        {/* Exame Prático */}
        <ExamCard 
          title="Exame Prático"
          status={enrollment.practical_exam_status}
          date={enrollment.practical_exam_date}
          score={enrollment.practical_exam_score}
        />

        {/* Status Final */}
        <Card className={cn("shadow-lg", enrollment.final_status === 'concluido' && 'border-primary')}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xl font-bold">Status Final do Curso</CardTitle>
                <FileText className="h-6 w-6 text-primary" />
            </CardHeader>
            <CardContent className="space-y-3">
                <Badge variant={finalStatusDisplay.badgeVariant as any} className="text-base py-1 px-3">
                    {finalStatusDisplay.text === 'N/A' ? 'Em Curso' : finalStatusDisplay.text}
                </Badge>
                <p className="text-sm text-muted-foreground">
                    {enrollment.final_status === 'concluido' 
                        ? 'Parabéns! Você concluiu o curso e está apto a receber sua licença.'
                        : enrollment.final_status === 'reprovado'
                        ? 'O curso foi concluído com reprovação. Entre em contato para re-exame.'
                        : 'O seu curso está em andamento. Continue focado nas aulas e exames.'
                    }
                </p>
            </CardContent>
        </Card>
      </div>
      
      <div className="mt-10 p-6 bg-yellow-50 dark:bg-yellow-950 border-l-4 border-yellow-500 rounded-lg">
        <h3 className="font-semibold flex items-center text-yellow-700 dark:text-yellow-300">
            <Info className="h-5 w-5 mr-2" /> Nota Importante
        </h3>
        <p className="text-sm text-yellow-800 dark:text-yellow-200 mt-2">
            Os resultados são atualizados pela administração após a realização de cada exame. Se houver discrepâncias, por favor, contacte a secretaria da Rodauto.
        </p>
      </div>
    </StudentLayout>
  );
};

export default Exames;