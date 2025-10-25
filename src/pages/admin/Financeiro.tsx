import React from 'react';
import AdminLayout from '@/components/AdminLayout';

const Financeiro = () => {
  return (
    <AdminLayout title="Gestão Financeira" description="Controle completo das finanças e aprovação de pagamentos.">
      <div className="p-6 bg-card rounded-lg shadow">
        <h3 className="text-xl font-semibold mb-4">Estatísticas Financeiras</h3>
        <p className="text-muted-foreground">
          [Gráficos e tabelas de transações serão implementados aqui. Utilize o botão "Exportar CSV" no header.]
        </p>
      </div>
    </AdminLayout>
  );
};

export default Financeiro;