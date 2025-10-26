import React from 'react';
import AdminLayout from '@/components/AdminLayout';
import QuizTable from '@/components/admin/QuizTable';

const QuizManager = () => {
  return (
    <AdminLayout title="Gestor de Perguntas do Quiz" description="Adicione, edite ou remova perguntas para o quiz de prática dos alunos.">
      <QuizTable />
    </AdminLayout>
  );
};

export default QuizManager;