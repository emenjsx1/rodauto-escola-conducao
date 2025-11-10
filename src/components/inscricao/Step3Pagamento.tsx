import React, { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Upload, DollarSign, CheckCircle, Banknote, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { InscricaoFormData } from './InscricaoForm';
import { supabase } from '@/integrations/supabase/client';
import { uploadFileViaEdgeFunction } from '@/integrations/supabase/upload'; // Importando o novo utilitário

// Mock data for payment numbers (Section 6.1)
const PAYMENT_DETAILS = {
  mpesa: { number: '84 XXX XXX', instructions: 'Envie o valor via M-Pesa.' },
  emola: { number: '86 XXX XXX', instructions: 'Envie o valor via e-Mola.' },
  bank: { number: 'Conta BCI: 1234567890', instructions: 'Faça a transferência bancária para a conta indicada.' },
};

// Schema de validação para o Step 3
const Step3Schema = z.object({
  paymentOption: z.enum(['total', 'parcelas'], { required_error: 'Selecione uma opção de pagamento.' }),
  paymentMethod: z.enum(['mpesa', 'emola', 'bank'], { required_error: 'Selecione um método de pagamento.' }),
  transactionId: z.string().min(5, 'O ID da transação/Comprovativo é obrigatório.'),
  paymentReceipt: z.any().refine((file) => file instanceof File, 'O comprovante de pagamento é obrigatório.'),
});

interface StudentData {
  id: string; // Supabase enrollment ID
  code: string;
  name: string;
  price: number;
  category: string;
}

interface Step3PagamentoProps {
  studentData: StudentData;
  onBack: () => void;
  onComplete: () => void;
}

const Step3Pagamento: React.FC<Step3PagamentoProps> = ({ studentData, onBack, onComplete }) => {
  const { register, formState: { errors }, watch, setValue, trigger } = useFormContext<InscricaoFormData>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Inicializa paymentOption se não estiver definido (para o caso de retorno)
  const watchedPaymentOption = watch('paymentOption') || 'total';
  const watchedPaymentMethod = watch('paymentMethod');
  const watchedTransactionId = watch('transactionId');
  const watchedPaymentReceipt = watch('paymentReceipt');

  const totalAmount = studentData.price || 0;
  const amountToPay = watchedPaymentOption === 'total' ? totalAmount : totalAmount / 2;
  const paymentInfo = watchedPaymentMethod ? PAYMENT_DETAILS[watchedPaymentMethod] : null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: 'paymentReceipt') => {
    const file = e.target.files?.[0];
    setValue(field, file, { shouldValidate: true });
  };

  const handleSubmission = async () => {
    setIsSubmitting(true);
    
    // Validação específica do Step 3
    const isValid = await trigger(['paymentOption', 'paymentMethod', 'transactionId', 'paymentReceipt']);

    if (!isValid) {
      setIsSubmitting(false);
      toast.error("Por favor, preencha todos os campos obrigatórios e faça o upload do comprovante.");
      return;
    }

    const receiptFile = watchedPaymentReceipt as File;
    const receiptPath = `${studentData.code}/receipt_${studentData.id}_${Date.now()}.${receiptFile.name.split('.').pop()}`;

    try {
      // 1. Upload do Comprovante via Edge Function
      const uploadedReceiptPath = await uploadFileViaEdgeFunction(receiptFile, receiptPath);
      
      if (!uploadedReceiptPath) throw new Error("Falha no upload do comprovante.");
      
      // 2. Atualizar o registro da inscrição no banco de dados
      const { error: updateError } = await supabase
        .from('enrollments')
        .update({
          payment_option: watchedPaymentOption,
          amount_paid: amountToPay,
          payment_method: watchedPaymentMethod,
          transaction_id: watchedTransactionId,
          payment_receipt_url: uploadedReceiptPath, // Store the path
          payment_status: 'review', // ALTERADO: De 'pending' para 'review'
        })
        .eq('id', studentData.id);

      if (updateError) throw updateError;

      toast.success("Comprovante enviado! O pagamento será verificado pelo administrador.");
      onComplete();

    } catch (error) {
      console.error('Erro ao processar o pagamento/upload:', error);
      toast.error("Erro ao processar o pagamento. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-semibold border-b pb-2">3. Opções e Comprovativo de Pagamento</h2>

      {/* Resumo da Inscrição */}
      <Card className="bg-muted/10 border-primary/50">
        <CardContent className="p-4 grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="font-medium">Aluno:</p>
            <p className="text-muted-foreground">{studentData.name}</p>
          </div>
          <div>
            <p className="font-medium">Código:</p>
            <p className="text-primary font-mono">{studentData.code}</p>
          </div>
          <div>
            <p className="font-medium">Categoria:</p>
            <p className="text-muted-foreground">Categoria {studentData.category}</p>
          </div>
          <div>
            <p className="font-medium">Valor Total:</p>
            <p className="text-lg font-bold text-green-600">{totalAmount.toLocaleString('pt-MZ')} MZN</p>
          </div>
        </CardContent>
      </Card>

      {/* Opções de Pagamento (1x ou 2x) */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Opção de Pagamento</h3>
        <RadioGroup
          value={watchedPaymentOption}
          onValueChange={(value) => setValue('paymentOption', value as 'total' | 'parcelas', { shouldValidate: true })}
          className="grid grid-cols-2 gap-4"
        >
          <Label
            htmlFor="total"
            className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary"
          >
            <RadioGroupItem value="total" id="total" className="sr-only" />
            <span className="text-base font-bold">Pagamento Total (1x)</span>
            <p className="text-sm text-muted-foreground mt-1">{totalAmount.toLocaleString('pt-MZ')} MZN</p>
          </Label>
          <Label
            htmlFor="parcelas"
            className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary"
          >
            <RadioGroupItem value="parcelas" id="parcelas" className="sr-only" />
            <span className="text-base font-bold">Pagamento Parcelado (2x)</span>
            <p className="text-sm text-muted-foreground mt-1">50% agora: {amountToPay.toLocaleString('pt-MZ')} MZN</p>
          </Label>
        </RadioGroup>
        {errors.paymentOption && <p className="text-sm text-destructive mt-2">{errors.paymentOption.message as string}</p>}
      </div>

      {/* Método de Pagamento */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Método de Pagamento</h3>
        <RadioGroup
          onValueChange={(value) => setValue('paymentMethod', value as 'mpesa' | 'emola' | 'bank', { shouldValidate: true })}
          className="grid grid-cols-3 gap-4"
        >
          <Label
            htmlFor="mpesa"
            className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary"
          >
            <RadioGroupItem value="mpesa" id="mpesa" className="sr-only" />
            <span className="text-base font-bold">M-Pesa</span>
          </Label>
          <Label
            htmlFor="emola"
            className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary"
          >
            <RadioGroupItem value="emola" id="emola" className="sr-only" />
            <span className="text-base font-bold">e-Mola</span>
          </Label>
          <Label
            htmlFor="bank"
            className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground [&:has([data-state=checked])]:border-primary"
          >
            <RadioGroupItem value="bank" id="bank" className="sr-only" />
            <span className="text-base font-bold">Transferência Bancária</span>
          </Label>
        </RadioGroup>
        {errors.paymentMethod && <p className="text-sm text-destructive mt-2">{errors.paymentMethod.message as string}</p>}
      </div>

      {/* Instruções e Upload */}
      {watchedPaymentMethod && paymentInfo && (
        <Card className="p-6 border-green-500/50 bg-green-50 dark:bg-green-950">
          <h4 className="text-xl font-bold text-green-700 dark:text-green-300 mb-4">Instruções de Pagamento</h4>
          <ol className="list-decimal list-inside space-y-2 text-sm text-foreground">
            <li>Valor a pagar agora: <span className="font-bold">{amountToPay.toLocaleString('pt-MZ')} MZN</span>.</li>
            <li>Detalhes: <span className="font-bold">{paymentInfo.number}</span>.</li>
            <li>{paymentInfo.instructions}</li>
            <li>Após o pagamento, insira o ID da transação/referência e faça o upload do comprovante.</li>
          </ol>

          <div className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="transactionId">ID da Transação / Referência (Obrigatório)</Label>
              <Input id="transactionId" placeholder="Ex: 1234567890 ou Referência Bancária" {...register('transactionId')} />
              {errors.transactionId && <p className="text-sm text-destructive">{errors.transactionId.message as string}</p>}
            </div>

            {/* Comprovante de Pagamento Upload */}
            <div className="space-y-2 pt-4 border-t">
              <Label htmlFor="paymentReceipt" className="flex items-center font-semibold">
                <Banknote className="h-4 w-4 mr-2" /> Comprovante de Pagamento (Foto ou PDF)
              </Label>
              <Input 
                id="paymentReceipt" 
                type="file" 
                accept=".jpg, .jpeg, .png, .pdf"
                onChange={(e) => handleFileChange(e, 'paymentReceipt')}
                className="cursor-pointer"
              />
              {watchedPaymentReceipt instanceof File && (
                <p className="text-sm text-green-600 flex items-center">
                  <CheckCircle size={16} className="mr-1" /> Arquivo selecionado: {watchedPaymentReceipt.name}
                </p>
              )}
              {errors.paymentReceipt && <p className="text-sm text-destructive">{errors.paymentReceipt.message as string}</p>}
            </div>
          </div>
        </Card>
      )}

      <div className="flex justify-between pt-6">
        <Button type="button" variant="outline" onClick={onBack} disabled={isSubmitting}>
          Voltar
        </Button>
        <Button type="button" onClick={handleSubmission} disabled={isSubmitting || !watchedPaymentMethod}>
          {isSubmitting ? 'A Processar...' : 'Enviar Comprovante e Finalizar'}
          <Upload size={18} className="ml-2" />
        </Button>
      </div>
    </div>
  );
};

export default Step3Pagamento;