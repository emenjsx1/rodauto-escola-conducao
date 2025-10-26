import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { Check, Loader2 } from 'lucide-react';
import { useCourses } from '@/hooks/use-courses';

const Cursos = () => {
  const { courses, isLoading, error } = useCourses();

  if (isLoading) {
    return (
      <div className="container mx-auto py-12 px-4 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
        <p className="mt-4 text-muted-foreground">Carregando cursos...</p>
      </div>
    );
  }

  if (error || courses.length === 0) {
    return (
      <div className="container mx-auto py-12 px-4 text-center">
        <h1 className="text-4xl font-bold mb-4 text-destructive">Erro ao Carregar Cursos</h1>
        <p className="text-lg text-muted-foreground">Não foi possível carregar a lista de cursos. Tente novamente mais tarde.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-12 px-4">
      <h1 className="text-4xl font-bold mb-4 text-primary">Nossos Cursos</h1>
      <p className="text-lg text-muted-foreground mb-10">
        Oferecemos formação completa para todas as categorias de carta de condução em Moçambique.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {courses.filter(c => c.is_active).map((course) => (
          <Card key={course.id} className="flex flex-col justify-between">
            <CardHeader>
              <CardTitle className="text-2xl font-bold text-primary">{course.label}</CardTitle>
              <CardDescription>{course.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-3xl font-extrabold text-foreground">{course.price.toLocaleString('pt-MZ')} MZN</p>
              <p className="text-sm text-muted-foreground">Duração: {course.duration_months} {course.duration_months > 1 ? 'meses' : 'mês'}</p>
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