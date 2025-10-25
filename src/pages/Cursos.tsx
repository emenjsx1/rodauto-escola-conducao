import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';

const coursesData = [
  { category: 'A', name: 'Motociclos', duration: '1 mês', price: '5.000 MZN', description: 'Aprenda a conduzir motociclos com segurança e destreza.' },
  { category: 'B', name: 'Ligeiros', duration: '2 meses', price: '5.000 MZN', description: 'Curso completo para veículos ligeiros, o mais popular.' },
  { category: 'C', name: 'Pesados', duration: '2 meses', price: '6.500 MZN', description: 'Formação especializada para veículos pesados de carga.' },
  { category: 'D', name: 'Transporte Coletivo', duration: '2 meses', price: '7.000 MZN', description: 'Especialização em transporte coletivo de passageiros.' },
  { category: 'E', name: 'Reboques', duration: '2 meses', price: '7.500 MZN', description: 'Condução de veículos com reboques e semi-reboques.' },
];

const Cursos = () => {
  return (
    <div className="container mx-auto py-12 px-4">
      <h1 className="text-4xl font-bold mb-4 text-primary">Nossos Cursos</h1>
      <p className="text-lg text-muted-foreground mb-10">
        Oferecemos formação completa para todas as categorias de carta de condução em Moçambique.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {coursesData.map((course) => (
          <Card key={course.category} className="flex flex-col justify-between">
            <CardHeader>
              <CardTitle className="text-2xl font-bold text-primary">Categoria {course.category} - {course.name}</CardTitle>
              <CardDescription>{course.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-3xl font-extrabold text-foreground">{course.price}</p>
              <p className="text-sm text-muted-foreground">Duração: {course.duration}</p>
              <div className="mt-4 space-y-1 text-sm">
                <p className="flex items-center text-green-600"><Check size={16} className="mr-2" /> Aulas teóricas completas</p>
                <p className="flex items-center text-green-600"><Check size={16} className="mr-2" /> Aulas práticas certificadas</p>
                <p className="flex items-center text-green-600"><Check size={16} className="mr-2" /> Preparação para exames</p>
              </div>
            </CardContent>
            <CardFooter>
              <Link to="/inscricao">
                <Button className="w-full">Fazer Inscrição</Button>
              </Link>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default Cursos;