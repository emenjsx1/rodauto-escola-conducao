import React from 'react';
import AdminLayout from '@/components/AdminLayout';

const QuizManager = () => {
  return (
    <AdminLayout title="Gestor de Perguntas do Quiz" description="Adicione, edite ou remova perguntas para o quiz de prática dos alunos.">
      <div className="p-6 bg-card rounded-lg shadow">
        <h3 className="text-xl font-semibold mb-4">Formulário de Pergunta</h3>
        <p className="text-muted-foreground">
          [Formulário CRUD para gerenciar quiz_questions será implementado aqui.]
        </p>
      </div>
    </AdminLayout>
  );
};

export default QuizManager;