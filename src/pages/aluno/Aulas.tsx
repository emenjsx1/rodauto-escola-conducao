import React from 'react';
import StudentLayout from '@/components/StudentLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar, Clock, CheckCircle, XCircle, BookOpen } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

const mockClasses = [
    { id: 1, type: 'Teórica', date: '10/10/2024', time: '18:00', status: 'Concluída', topic: 'Sinais de Regulamentação' },
    { id: 2, type: 'Teórica', date: '12/10/2024', time: '18:00', status: 'Concluída', topic: 'Regras de Prioridade' },
    { id: 3, type: 'Prática', date: '15/10/2024', time: '10:00', status: 'Agendada', topic: 'Controle Básico do Veículo' },
    { id: 4, type: 'Prática', date: '17/10/2024', time: '14:00', status: 'Agendada', topic: 'Manobras e Estacionamento' },
];

const Aulas = () => {
  return (
    <StudentLayout title="Minhas Aulas e Agendamentos">
      <div className="space-y-6">
        <p className="text-muted-foreground">Acompanhe o seu histórico de aulas e os próximos agendamentos.</p>

        <Card>
            <CardHeader>
                <CardTitle className="text-xl">Próximas Aulas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {mockClasses.filter(c => c.status === 'Agendada').map(aula => (
                    <div key={aula.id} className="flex items-center justify-between p-3 border rounded-lg bg-primary/5">
                        <div className="flex items-center space-x-4">
                            <Calendar className="h-6 w-6 text-primary" />
                            <div>
                                <p className="font-semibold">{aula.type} - {aula.topic}</p>
                                <p className="text-sm text-muted-foreground flex items-center">
                                    {aula.date} <Clock className="h-3 w-3 ml-3 mr-1" /> {aula.time}
                                </p>
                            </div>
                        </div>
                        <span className="text-sm font-medium text-orange-500">Agendada</span>
                    </div>
                ))}
                {mockClasses.filter(c => c.status === 'Agendada').length === 0 && (
                    <p className="text-muted-foreground text-center py-4">Nenhuma aula agendada no momento.</p>
                )}
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle className="text-xl">Histórico de Aulas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {mockClasses.filter(c => c.status === 'Concluída').map(aula => (
                    <div key={aula.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center space-x-4">
                            <BookOpen className="h-6 w-6 text-green-600" />
                            <div>
                                <p className="font-semibold">{aula.type} - {aula.topic}</p>
                                <p className="text-sm text-muted-foreground">{aula.date} às {aula.time}</p>
                            </div>
                        </div>
                        <CheckCircle className="h-5 w-5 text-green-600" />
                    </div>
                ))}
            </CardContent>
        </Card>
      </div>
    </StudentLayout>
  );
};

export default Aulas;