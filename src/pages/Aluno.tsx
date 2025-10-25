import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';

const Aluno = () => {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <GraduationCap className="mx-auto h-10 w-10 text-primary mb-2" />
          <CardTitle className="text-2xl">Área do Aluno</CardTitle>
          <p className="text-sm text-muted-foreground">Entre com o seu código de estudante</p>
        </CardHeader>
        <CardContent>
          <form className="space-y-4">
            <Input 
              placeholder="RDA-2025-XXXX" 
              aria-label="Código de Estudante"
              required
            />
            <Button type="submit" className="w-full">Entrar</Button>
          </form>
          <div className="mt-6 space-y-2 text-center">
            <Link to="/inscricao">
                <Button variant="outline" className="w-full">Fazer Inscrição</Button>
            </Link>
            <Link to="/resultados">
                <Button variant="ghost" className="w-full">Consultar Resultados Públicos</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Aluno;