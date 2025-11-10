import React from 'react';
import AdminLayout from '@/components/AdminLayout';
import CommunicationForm from '@/components/admin/CommunicationForm';

const Comunicacao = () => {
  return (
    <AdminLayout 
      title="Comunicação com Alunos" 
      description="Envie e-mails personalizados ou alertas de pagamento para alunos específicos."
    >
      <CommunicationForm />
    </AdminLayout>
  );
};

export default Comunicacao;