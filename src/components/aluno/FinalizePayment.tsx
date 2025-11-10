import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Upload, DollarSign, CheckCircle, Banknote, Loader2, Info } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { EnrollmentData } from '@/hooks/use-student-enrollment';
import { cn } from '@/lib/utils';
import { uploadFileViaEdgeFunction } from '@/integrations/supabase/upload'; // Importando o novo utilitário

// Mock data for payment numbers (Replicado do Step3Pagamento)
const PAYMENT_DETAILS = {
  mpesa: { number: '84 XXX XXX', instructions: 'Envie o valor via M-Pesa.' },
  emola: { number: '86 XXX XXX', instructions: 'Envie o valor via e-Mola.' },
  bank: { number: 'Conta BCI: 1234567890', instructions: 'Faça a transferência bancária para a conta indicada.' },
};

interface FinalizePaymentProps {
  enrollment: EnrollmentData & { total_price: number; amount_paid: number; payment_method: string | null };
  onUpdate: () => void;
}

const FinalizePayment: React.FC<FinalizePaymentProps> = ({ enrollment, onUpdate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [transactionId, setTransactionId] = useState('');
  const [paymentReceipt, setPaymentReceipt] = useState<File | null>(null);

  const totalAmount = enrollment.total_price || 0;
  const amountPaid = enrollment.amount_paid || 0;
  const remainingAmount = totalAmount - amountPaid;
  
  // Assumimos que o método de pagamento é o mesmo da primeira parcela
  const paymentMethod = enrollment.payment_method as keyof typeof PAYMENT_DETAILS | null;
  const paymentInfo = paymentMethod ? PAYMENT_DETAILS[paymentMethod] : null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPaymentReceipt(e.target.files?.[0] || null);
  };

  const handleSubmission = async () => {
    if (!transactionId.trim() || !paymentReceipt) {
      toast.error("Por favor, preencha o ID da transação e faça o upload do comprovante.");
      return;
    }

    setIsSubmitting(true);
    const receiptFile = paymentReceipt;
    const receiptPath = `${enrollment.student_code}/receipt_final_${enrollment.id}_${Date.now()}.${receiptFile.name.split('.').pop()}`;

    try {
      // 1. Upload do Comprovante da 2ª Parcela via Edge Function
      const uploadedReceiptPath = await uploadFileViaEdgeFunction(receiptFile, receiptPath);

      if (!uploadedReceiptPath) throw new Error("Falha no upload do comprovante da 2ª parcela.");
      
      // 2. Atualizar o registro da inscrição no banco de dados
      // Nota: Estamos somando o valor restante ao amount_paid e atualizando o status para 'review'
      const { error: updateError } = await supabase
        .from('enrollments')
        .update({
          amount_paid: totalAmount, // Agora o valor total foi pago
          payment_status: 'review', // Volta para revisão (para aprovar a 2ª parcela)
          transaction_id: transactionId, // Sobrescreve o ID da transação (ou poderíamos usar um campo secundário)
          payment_receipt_url: uploadedReceiptPath, // Sobrescreve o comprovante (ou poderíamos usar um campo secundário)
          // Adicionamos uma nota para o admin saber que é a 2ª parcela
          notes: (enrollment as any).notes ? `${(enrollment as any).notes} | 2ª Parcela enviada em ${new Date().toISOString()}` : `2ª Parcela enviada em ${new Date().toISOString()}`,
        })
        .eq('id', enrollment.id);

      if (updateError) throw updateError;

      toast.success("Comprovante da 2ª Parcela enviado! O pagamento será verificado.");
      setIsOpen(false);
      onUpdate(); // Recarrega os dados do aluno

    } catch (error) {
      console.error('Erro ao processar o pagamento/upload da 2ª parcela:', error);
      toast.error("Erro ao enviar o comprovante da 2ª parcela. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="w-full bg-green-600 hover:bg-green-700">
          <DollarSign className="h-4 w-4 mr-2" /> Pagar 2ª Parcela
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Banknote className="h-6 w-6 mr-2 text-primary" /> Finalizar Pagamento (2ª Parcela)
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
            <div className="p-3 bg-muted rounded-md">
                <p className="text-sm font-medium">Valor Restante:</p>
                <p className="text-2xl font-bold text-primary">{remainingAmount.toLocaleString('pt-MZ')} MZN</p>
            </div>

            {paymentInfo ? (
                <div className="p-4 border border-primary/50 rounded-lg space-y-3">
                    <h4 className="font-semibold">Instruções de Pagamento ({paymentMethod?.toUpperCase()})</h4>
                    <p className="text-sm text-muted-foreground">
                        Detalhes: <span className="font-bold text-foreground">{paymentInfo.number}</span>
                    </p>
                    <p className="text-sm text-muted-foreground">
                        Instruções: {paymentInfo.instructions}
                    </p>
                </div>
            ) : (
                <div className="p-4 bg-destructive/10 border border-destructive/50 rounded-lg text-sm flex items-center">
                    <Info className="h-4 w-4 mr-2" /> Método de pagamento não definido. Contacte a secretaria.
                </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="transactionId">ID da Transação / Referência</Label>
              <Input 
                id="transactionId" 
                placeholder="Insira o ID da transação da 2ª parcela" 
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="paymentReceipt" className="flex items-center font-semibold">
                <Upload className="h-4 w-4 mr-2" /> Comprovante da 2ª Parcela
              </Label>
              <Input 
                id="paymentReceipt" 
                type="file" 
                accept=".jpg, .jpeg, .png, .pdf"
                onChange={handleFileChange}
                className="cursor-pointer"
                disabled={isSubmitting}
              />
              {paymentReceipt && (
                <p className="text-sm text-green-600 flex items-center">
                  <CheckCircle size={16} className="mr-1" /> Arquivo selecionado: {paymentReceipt.name}
                </p>
              )}
            </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setIsOpen(false)} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button onClick={handleSubmission} disabled={isSubmitting || !transactionId || !paymentReceipt}>
            {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-2" />}
            Enviar Comprovante
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default FinalizePayment;