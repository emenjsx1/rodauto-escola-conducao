import React from 'react';
import { Button } from '@/components/ui/button';
import { CheckCircle, Home } from 'lucide-react';

interface Step3ConclusaoProps {
  onGoHome: () => void;
}

const Step3Conclusao: React.FC<Step3ConclusaoProps> = ({ onGoHome }) => {
  // Tenta recuperar o código do aluno da sessão (se existir)
  const studentData = JSON.parse(sessionStorage.getItem('rodauto_inscricao_data') || '{}');
  const studentCode = studentData.code || 'N/A';

  return (
    <div className="text-center space-y-6 py-10">
      <CheckCircle size={64} className="text-green-500 mx-auto" />
      <h2 className="text-3xl font-bold text-primary">Pagamento Enviado para Aprovação!</h2>
      <p className="text-lg text-muted-foreground max-w-xl mx-auto">
        O seu comprovante foi enviado com sucesso. A nossa equipa irá verificar a transação e enviar-lhe um email de confirmação em até 24 horas.
      </p>
      
      <div className="p-4 bg-muted rounded-lg inline-block">
        <p className="text-xl font-semibold">
          Guarde o seu código de estudante: <span className="text-primary font-mono">{studentCode}</span>
        </p>
      </div>

      <div className="pt-6">
        <Button onClick={onGoHome}>
          <Home size={18} className="mr-2" />
          Voltar à Página Inicial
        </Button>
      </div>
    </div>
  );
};

export default Step3Conclusao;