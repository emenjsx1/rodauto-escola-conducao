import React from 'react';
import AdminLayout from '@/components/AdminLayout';
import ExamRequestsTable from '@/components/admin/ExamRequestsTable';

const ExamRequests = () => {
  return (
    <AdminLayout title="Gestor de Pedidos de Exame" description="Aprove, recuse e agende exames teórico e prático solicitados pelos alunos.">
      <ExamRequestsTable />
    </AdminLayout>
  );
};

export default ExamRequests;