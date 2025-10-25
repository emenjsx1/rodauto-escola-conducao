import React from 'react';
import AdminLayout from '@/components/AdminLayout';
import EnrollmentsTable from '@/components/admin/EnrollmentsTable';

const Enrollments = () => {
  return (
    <AdminLayout 
      title="Gestão de Inscrições" 
      description="Visualize e aprove os pagamentos das inscrições online."
    >
      <EnrollmentsTable />
    </AdminLayout>
  );
};

export default Enrollments;