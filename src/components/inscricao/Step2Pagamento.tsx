import React, { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Upload, DollarSign, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { InscricaoFormData } from './InscricaoForm';
import { supabase } from '@/integrations/supabase/client';

// Mock data for payment numbers (Section 6.1)
const PAYMENT_NUMBERS = {
  mpesa: '84 XXX XXX',
  emola: '86 XXX XXX',
};

// Schema de validação para o Step 2
const Step2Schema = z.object({
  paymentOption: z.enum(['total', 'parcelas']),
  paymentMethod: z.enum(['mpesa', 'emola']),
  transactionId: z.string().min(5, 'O ID da transação é obrigatório.'),
  paymentReceipt: z.any().refine((file) => file instanceof File, 'O comprovante de pagamento é obrigatório.'),
});

interface StudentData {
  id: string; // Supabase enrollment ID
  code: string;
  name: string;
  price: number;
  category: string;
  paymentOption: 'total' | 'parcelas';
}

interface Step2PagamentoProps {
  studentData: StudentData;
  onBack: () => void;
  onComplete: () => void;
}

const Step2Pagamento: React.FC<Step2PagamentoProps> = ({ studentData, onBack, onComplete }) => {
  const { register, formState: { errors }, watch, setValue, trigger } = useFormContext<InscricaoFormData>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const watchedPaymentOption = watch('paymentOption') || studentData.paymentOption || 'total';
  const watchedPaymentMethod = watch('paymentMethod');
  const watchedTransactionId = watch('transactionId');
  const watchedPaymentReceipt = watch('paymentReceipt');

  const totalAmount = studentData.price || 0;
  const amountToPay = watchedPaymentOption === 'total' ? totalAmount : totalAmount / 2;
  const paymentNumber = watchedPaymentMethod ? PAYMENT_NUMBERS[watchedPaymentMethod] : 'N/A';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setValue('paymentReceipt', file, { shouldValidate: true });
  };

  const handleSubmission = async () => {
    setIsSubmitting(true);
    
    // Validação específica do Step 2
    const isValid = await trigger(['paymentMethod', 'transactionId', 'paymentReceipt']);

    if (!isValid) {
      setIsSubmitting(false);
      toast.error("Por favor, preencha todos os campos obrigatórios e faça o upload do comprovante.");
      return;
    }

    const receiptFile = watchedPaymentReceipt as File;
    const fileExtension = receiptFile.name.split('.').pop();
    const filePath = `${studentData.code}/${studentData.id}_receipt_${Date.now()}.${fileExtension}`;

    try {
      // 1. Upload do Comprovante para o Supabase Storage (Bucket 'receipts')
      const { error: uploadError } = await supabase.storage
        .from('receipts')
        .upload(filePath, receiptFile, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // 2. Obter a URL pública do arquivo (se necessário, mas vamos armazenar o path por segurança)
      // Para simplificar, vamos armazenar o path e gerar a URL no backend/admin.
      
      // 3. Atualizar o registro da inscrição no banco de dados
      const { error: updateError } = await supabase
        .from('enrollments')
        .update({
          payment_method: watchedPaymentMethod,
          transaction_id: watchedTransactionId,
          payment_receipt_url: filePath, // Store the path
          payment_status: 'pending',
        })
        .eq('id', studentData.id);

      if (updateError) throw updateError;

      toast.success("Comprovante enviado! O pagamento será verificado pelo administrador.");
      onComplete();

    } catch (error) {
      console.error('Erro ao processar o pagamento:', error);
      toast.error("Erro ao processar o pagamento. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-semibold border-b pb-2">2. Pagamento e Comprovativo</h2>

      {/* Resumo da Inscrição */}
      <Card className="bg-muted/10 border-primary/50">
        <CardHeader>
          <CardTitle className="text-xl flex items-center">
            <DollarSign className="mr-2 h-5 w-5 text-primary" />
            Resumo da Inscrição
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 text-sm">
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

      {/* Opções de Pagamento (Read-only based on Step 1 selection) */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Opção de Pagamento Selecionada</h3>
        <div className="p-4 rounded-md border bg-muted/50">
            <p className="font-bold">
                {watchedPaymentOption === 'total' ? 'Pagamento Total' : '2 Parcelas (50% agora)'}
            </p>
            <p className="text-sm text-muted-foreground">
                Valor a pagar agora: <span className="font-semibold text-foreground">{amountToPay.toLocaleString('pt-MZ')} MZN</span>
            </p>
        </div>
      </div>

      {/* Método de Pagamento */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Método de Pagamento</h3>
        <RadioGroup
          onValueChange={(value) => setValue('paymentMethod', value as 'mpesa' | 'emola', { shouldValidate: true })}
          className="grid grid-cols-2 gap-4"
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
        </RadioGroup>
        {errors.paymentMethod && <p className="text-sm text-destructive mt-2">{errors.paymentMethod.message as string}</p>}
      </div>

      {/* Instruções e Upload */}
      {watchedPaymentMethod && (
        <Card className="p-6 border-green-500/50 bg-green-50 dark:bg-green-950">
          <h4 className="text-xl font-bold text-green-700 dark:text-green-300 mb-4">Instruções de Pagamento</h4>
          <ol className="list-decimal list-inside space-y-2 text-sm text-foreground">
            <li>Envie <span className="font-bold">{amountToPay.toLocaleString('pt-MZ')} MZN</span> para o número: <span className="font-bold">{paymentNumber}</span> via {watchedPaymentMethod.toUpperCase()}.</li>
            <li>Após o pagamento, insira o ID da transação abaixo.</li>
            <li>Faça o upload do comprovante de pagamento (JPG, PNG ou PDF).</li>
          </ol>

          <div className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="transactionId">ID da Transação (Obrigatório)</Label>
              <Input id="transactionId" placeholder="Ex: 1234567890" {...register('transactionId')} />
              {errors.transactionId && <p className="text-sm text-destructive">{errors.transactionId.message as string}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="paymentReceipt">Comprovante de Pagamento (Obrigatório)</Label>
              <Input 
                id="paymentReceipt" 
                type="file" 
                accept=".jpg, .jpeg, .png, .pdf"
                onChange={handleFileChange}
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
          {isSubmitting ? 'A Processar...' : 'Enviar para Aprovação'}
          <Upload size={18} className="ml-2" />
        </Button>
      </div>
    </div>
  );
};

export default Step2Pagamento;