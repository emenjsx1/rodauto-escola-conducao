import React from 'react';
import AdminLayout from '@/components/AdminLayout';
import CoursesTable from '@/components/admin/CoursesTable';

const CoursesManager = () => {
  return (
    <AdminLayout title="Gestor de Cursos" description="Gerencie os cursos e categorias oferecidos pela Rodauto.">
      <CoursesTable />
    </AdminLayout>
  );
};

export default CoursesManager;