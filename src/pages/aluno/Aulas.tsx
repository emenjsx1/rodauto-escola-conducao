import React from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';

const Aulas: React.FC = () => {
  // Placeholder for fetching and displaying student classes
  const isLoading = false; // Assume false for placeholder

  return (
    <Layout title="Aluno" navItems={[{ path: '/aluno/dashboard', label: 'Dashboard' }, { path: '/aluno/aulas', label: 'Aulas' }, { path: '/aluno/exames', label: 'Exames' }, { path: '/aluno/documentos', label: 'Documentos' }]}>
      <h1 className="text-3xl font-bold mb-6">Minhas Aulas</h1>
      {isLoading ? (
        <div className="flex justify-center items-center h-40">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Detalhes das Aulas</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Conteúdo das aulas será exibido aqui.</p>
          </CardContent>
        </Card>
      )}
    </Layout>
  );
};

export default Aulas;