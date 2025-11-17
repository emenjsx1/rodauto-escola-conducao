import React, { useState } from 'react';
import AdminLayout from '@/components/AdminLayout';
import FinancialOverview from '@/components/admin/FinancialOverview';
import InitialPaymentTable from '@/components/admin/InitialPaymentTable';
import InstallmentPaymentTable from '@/components/admin/InstallmentPaymentTable';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DollarSign, Clock, Banknote } from 'lucide-react';

const Financeiro = () => {
  // Estado para forçar o refetch da Overview quando uma tabela filha é atualizada
  const [refetchTrigger, setRefetchTrigger] = useState(0);
  const handleUpdate = () => setRefetchTrigger(prev => prev + 1);

  return (
    <AdminLayout title="Gestão Financeira" description="Controle completo das finanças e aprovação de pagamentos.">
      
      <FinancialOverview refetchTrigger={refetchTrigger} />

      <Tabs defaultValue="initial" className="w-full mt-8">
        <TabsList className="grid w-full grid-cols-2 h-auto">
          <TabsTrigger value="initial" className="flex items-center py-2">
            <Clock className="h-4 w-4 mr-2" /> Pagamento Inicial Pendente
          </TabsTrigger>
          <TabsTrigger value="installments" className="flex items-center py-2">
            <Banknote className="h-4 w-4 mr-2" /> 2ª Parcela Pendente
          </TabsTrigger>
        </TabsList>

        <TabsContent value="initial" className="mt-4">
          <InitialPaymentTable onUpdate={handleUpdate} />
        </TabsContent>
        
        <TabsContent value="installments" className="mt-4">
          <InstallmentPaymentTable onUpdate={handleUpdate} />
        </TabsContent>
      </Tabs>
    </AdminLayout>
  );
};

export default Financeiro;