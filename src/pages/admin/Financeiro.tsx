import React from 'react';
import AdminLayout from '@/components/AdminLayout';
import FinancialTable from '@/components/admin/FinancialTable';

const Financeiro = () => {
  return (
    <AdminLayout title="Gestão Financeira" description="Controle completo das finanças e aprovação de pagamentos.">
      <FinancialTable />
    </AdminLayout>
  );
};

export default Financeiro;