import React from 'react';
import AdminLayout from '@/components/AdminLayout';
import ClassesTable from '@/components/admin/ClassesTable';

const ClassesManager = () => {
  return (
    <AdminLayout title="Gestor de Aulas" description="Agende, edite e marque o status das aulas teóricas e práticas dos alunos.">
      <ClassesTable />
    </AdminLayout>
  );
};

export default ClassesManager;