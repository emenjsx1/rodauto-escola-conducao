import React from 'react';
import AdminLayout from '@/components/AdminLayout';
import StudentCrmTable from '@/components/admin/StudentCrmTable';

const Crm = () => {
  return (
    <AdminLayout title="CRM - Gestão de Alunos" description="Gerencie todos os alunos, status de exames e histórico.">
      <StudentCrmTable />
    </AdminLayout>
  );
};

export default Crm;