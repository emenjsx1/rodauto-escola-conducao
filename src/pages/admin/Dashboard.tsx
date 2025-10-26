import React from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';

const AdminDashboard: React.FC = () => {
  // Placeholder for admin dashboard content
  const isLoading = false; // Assume false for placeholder

  const navItems = [
    { path: '/admin/dashboard', label: 'Dashboard' },
    { path: '/admin/enrollments', label: 'Inscrições' },
    { path: '/admin/crm', label: 'CRM Alunos' },
    { path: '/admin/requests', label: 'Solicitações Exames' },
  ];

  return (
    <Layout title="Admin" navItems={navItems}>
      <h1 className="text-3xl font-bold mb-6">Painel Administrativo</h1>
      {isLoading ? (
        <div className="flex justify-center items-center h-40">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Visão Geral</CardTitle>
            </CardHeader>
            <CardContent>
              <p>Bem-vindo ao painel de administração.</p>
            </CardContent>
          </Card>
        </div>
      )}
    </Layout>
  );
};

export default AdminDashboard;