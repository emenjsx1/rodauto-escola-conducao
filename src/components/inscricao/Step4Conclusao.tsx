import React from 'react';
import { Button } from '@/components/ui/button';
import { CheckCircle, Home, Info, Copy, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

interface Step4ConclusaoProps {
  studentCode: string;
  onGoHome: () => void;
}

const Step4Conclusao: React.FC<Step4ConclusaoProps> = ({ studentCode, onGoHome }) => {
  
  const handleCopyCode = () => {
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(studentCode);
        toast.info("Código copiado para a área de transferência!");
    } else {
        // Fallback para ambientes não seguros (embora o ambiente Dyad seja seguro)
        const textArea = document.createElement("textarea");
        textArea.value = studentCode;
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
            document.execCommand('copy');
            toast.info("Código copiado para a área de transferência!");
        } catch (err) {
            toast.error("Falha ao copiar o código.");
        }
        document.body.removeChild(textArea);
    }
  };

  return (
    <div className="text-center space-y-6 py-10">
      <CheckCircle size={64} className="text-green-500 mx-auto" />
      <h2 className="text-3xl font-bold text-primary">Inscrição e Pagamento Enviados!</h2>
      <p className="text-lg text-muted-foreground max-w-xl mx-auto">
        O seu comprovante foi enviado com sucesso. A sua inscrição está agora em processamento.
      </p>
      
      {/* Código do Estudante */}
      <div className="p-4 bg-muted rounded-lg inline-block text-left border border-primary/50">
        <p className="text-sm font-medium text-muted-foreground mb-1">Seu Código de Estudante:</p>
        <div className="flex items-center justify-between space-x-4">
            <span className="text-2xl font-mono font-bold text-primary">{studentCode}</span>
            <Button variant="outline" size="icon" onClick={handleCopyCode} title="Copiar Código">
                <Copy className="h-4 w-4" />
            </Button>
        </div>
      </div>

      {/* Próximos Passos */}
      <div className="p-4 bg-warning/10 border border-warning/50 rounded-lg inline-block text-left max-w-xl mx-auto">
        <p className="text-xl font-semibold text-warning flex items-center mb-2">
            <Info className="h-5 w-5 mr-2" /> Próximos Passos
        </p>
        <p className="text-sm text-foreground">
            O seu pagamento está a ser processado. Para verificar se foi aprovado, copie o seu código de estudante e cole-o na <Link to="/resultados" className="text-primary font-medium hover:underline">Página de Resultados</Link>.
        </p>
        <p className="text-sm text-foreground mt-2">
            Se tiver dúvidas, entre em contacto com a secretaria.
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