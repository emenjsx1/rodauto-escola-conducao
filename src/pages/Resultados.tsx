import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search } from 'lucide-react';

const Resultados = () => {
  return (
    <div className="container mx-auto py-12 px-4 max-w-2xl">
      <h1 className="text-4xl font-bold mb-4 text-primary text-center">Consulta Pública de Resultados</h1>
      <p className="text-lg text-muted-foreground mb-8 text-center">
        Insira o seu código de estudante para verificar o status dos seus exames.
      </p>

      <Card className="p-6 shadow-xl">
        <CardHeader className="p-0 mb-6">
          <CardTitle className="text-2xl">Consultar Código</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="flex space-x-2">
            <Input 
              placeholder="Ex: RDA-2025-0001" 
              className="flex-1"
            />
            <Button>
              <Search className="mr-2 h-4 w-4" />
              Consultar
            </Button>
          </div>
          
          <div className="mt-8 p-4 border rounded-md bg-muted/50 text-center">
            <p className="text-muted-foreground">
              Os resultados serão exibidos aqui após a consulta.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Resultados;