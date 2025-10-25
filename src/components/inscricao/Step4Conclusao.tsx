import React from 'react';
import { Button } from '@/components/ui/button';
import { CheckCircle, Home, Info } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Step4ConclusaoProps {
  onGoHome: () => void;
}

const Step4Conclusao: React.FC<Step4ConclusaoProps> = ({ onGoHome }) => {
  // Tenta recuperar o código do aluno da sessão (se existir)
  // Nota: O código é recuperado da sessão, mas a sessão já foi limpa no Step 3. 
  // Para garantir que o código persista, vamos usar o localStorage ou um estado global, 
  // mas por enquanto, vamos assumir que o código foi passado ou está no URL se o fluxo fosse mais complexo.
  // Como o código é gerado no Step 1 e o Step 3 limpa a sessão, vamos assumir que o código foi salvo antes de limpar.
  // Para este cenário, vamos usar um mock ou instruir o usuário a usar a consulta de resultados.
  
  // Como o fluxo exige que o aluno use a página de resultados para verificar o status, 
  // vamos focar em dar a instrução correta.

  return (
    <div className="text-center space-y-6 py-10">
      <CheckCircle size={64} className="text-green-500 mx-auto" />
      <h2 className="text-3xl font-bold text-primary">Inscrição e Pagamento Enviados!</h2>
      <p className="text-lg text-muted-foreground max-w-xl mx-auto">
        O seu comprovante foi enviado com sucesso. A nossa equipa irá verificar a transação e enviar-lhe um email de confirmação em até 24 horas.
      </p>
      
      <div className="p-4 bg-warning/10 border border-warning/50 rounded-lg inline-block text-left">
        <p className="text-xl font-semibold text-warning flex items-center mb-2">
            <Info className="h-5 w-5 mr-2" /> Próximos Passos
        </p>
        <p className="text-sm text-foreground">
            Para verificar se o seu pagamento foi aprovado, use o seu código de estudante na <Link to="/resultados" className="text-primary font-medium hover:underline">Página de Resultados</Link>.
        </p>
      </div>

      <div className="pt-6 flex justify-center space-x-4">
        <Button onClick={onGoHome}>
          <Home size={18} className="mr-2" />
          Voltar à Página Inicial
        </Button>
        <Link to="/contactos">
            <Button variant="outline">
                <MessageCircle size={18} className="mr-2" />
                Falar com a Rodauto
            </Button>
        </Link>
      </div>
    </div>
  );
};

export default Step4Conclusao;