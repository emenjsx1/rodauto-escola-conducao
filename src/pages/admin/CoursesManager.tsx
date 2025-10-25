import React from 'react';
import AdminLayout from '@/components/AdminLayout';

const CoursesManager = () => {
  return (
    <AdminLayout title="Gestor de Cursos" description="Gerencie os cursos e categorias oferecidos pela Rodauto.">
      <div className="p-6 bg-card rounded-lg shadow">
        <h3 className="text-xl font-semibold mb-4">Lista de Cursos</h3>
        <p className="text-muted-foreground">
          [Tabela CRUD para gerenciar cursos será implementada aqui.]
        </p>
      </div>
    </AdminLayout>
  );
};

export default CoursesManager;