import React from 'react';
import AdminLayout from '@/components/AdminLayout';

const Crm = () => {
  return (
    <AdminLayout title="CRM - Gestão de Alunos" description="Gerencie todos os alunos, status e histórico.">
      <div className="p-6 bg-card rounded-lg shadow">
        <h3 className="text-xl font-semibold mb-4">Tabela de Alunos</h3>
        <p className="text-muted-foreground">
          [Tabela de alunos com filtros e ações de edição será implementada aqui.]
        </p>
      </div>
    </AdminLayout>
  );
};

export default Crm;