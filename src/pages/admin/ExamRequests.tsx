import React from 'react';
import AdminLayout from '@/components/AdminLayout';
import ExamRequestsTable from '@/components/admin/ExamRequestsTable';

const ExamRequests = () => {
  return (
    <AdminLayout title="Gestor de Pedidos de Exame" description="Aprove, recuse e agende exames teórico e prático solicitados pelos alunos. Você também pode marcar exames diretamente sem pedido.">
      <ExamRequestsTable />
    </AdminLayout>
  );
};

export default ExamRequests;