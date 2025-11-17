import React from 'react';
import AdminLayout from '@/components/AdminLayout';
import InitialPaymentTable from '@/components/admin/InitialPaymentTable'; // Usando a tabela de pagamentos iniciais

const Enrollments = () => {
  // Função dummy para onUpdate, pois esta página não precisa atualizar a Overview Financeira
  const handleUpdate = () => {}; 
  
  return (
    <AdminLayout 
      title="Gestão de Inscrições" 
      description="Visualize e aprove os pagamentos iniciais e documentos das inscrições online."
    >
      <InitialPaymentTable onUpdate={handleUpdate} />
    </AdminLayout>
  );
};

export default Enrollments;