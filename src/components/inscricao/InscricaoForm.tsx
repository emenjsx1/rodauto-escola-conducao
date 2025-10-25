import React, { useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import ProgressBar from '@/components/ProgressBar';
import Step1DadosPessoais, { Step1Schema } from './Step1DadosPessoais';
import Step2Pagamento from './Step2Pagamento';
import Step3Conclusao from './Step3Conclusao';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

// Definindo o esquema completo do formulário (incluindo campos de upload)
const InscricaoSchema = Step1Schema.extend({
  // Campos adicionados na Step 2
  paymentOption: z.enum(['total', 'parcelas'], { required_error: 'Selecione uma opção de pagamento.' }).optional(),
  paymentMethod: z.enum(['mpesa', 'emola'], { required_error: 'Selecione um método de pagamento.' }).optional(),
  transactionId: z.string().optional(),
  idDocument: z.any().optional(), // File object
  paymentReceipt: z.any().optional(), // File object
});

export type InscricaoFormData = z.infer<typeof InscricaoSchema>;

const steps = [
  { number: 1, label: 'Dados' },
  { number: 2, label: 'Pagamento' },
  { number: 3, label: 'Conclusão' },
];

const CATEGORY_PRICES: Record<string, number> = {
  A: 4500,
  B: 5000,
  C: 6500,
  D: 7000,
  E: 5500,
};

const InscricaoForm: React.FC = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [studentCode, setStudentCode] = useState<string | null>(null);
  const [totalPrice, setTotalPrice] = useState(0);

  const methods = useForm<InscricaoFormData>({
    resolver: zodResolver(InscricaoSchema),
    defaultValues: {
      nome: '',
      telefone: '',
      email: '',
      cidade: '',
      categoria: undefined,
      nivel: undefined,
      horario: undefined,
      paymentOption: 'total', // Default to total
    },
  });

  const { handleSubmit, getValues, watch } = methods;
  const watchedCategory = watch('categoria');

  React.useEffect(() => {
    if (watchedCategory) {
      setTotalPrice(CATEGORY_PRICES[watchedCategory] || 0);
    }
  }, [watchedCategory]);

  const handleNext = () => {
    setCurrentStep((prev) => prev + 1);
  };

  const handleBack = () => {
    setCurrentStep((prev) => prev - 1);
  };

  const generateStudentCode = (): string => {
    const year = new Date().getFullYear();
    // Mock function to simulate unique code generation
    const mockNumber = Math.floor(Math.random() * 9000) + 1000;
    return `RDA-${year}-${mockNumber}`;
  };

  const onSubmit = async (data: InscricaoFormData) => {
    // Step 1: Simular geração de código e armazenamento temporário
    const code = generateStudentCode();
    setStudentCode(code);

    // Armazenar dados no sessionStorage para uso na próxima etapa (Pagamento)
    sessionStorage.setItem('rodauto_inscricao_data', JSON.stringify({
      ...data,
      code,
      price: totalPrice,
      paymentStatus: 'pending',
    }));

    toast.success(`Inscrição inicial concluída! Seu código é ${code}.`);
    handleNext(); // Move to Step 2 (Payment)
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return <Step1DadosPessoais onNext={handleSubmit(onSubmit)} />;
      case 2:
        // Passar dados necessários para o Step 2
        const studentData = JSON.parse(sessionStorage.getItem('rodauto_inscricao_data') || '{}');
        return (
          <Step2Pagamento
            studentData={studentData}
            onBack={handleBack}
            onComplete={() => {
              sessionStorage.removeItem('rodauto_inscricao_data'); // Limpa dados temporários
              handleNext(); // Move to Step 3 (Confirmation)
            }}
          />
        );
      case 3:
        return <Step3Conclusao onGoHome={() => navigate('/')} />;
      default:
        return null;
    }
  };

  return (
    <div className="container mx-auto py-12 px-4 max-w-4xl">
      <h1 className="text-4xl font-bold mb-4 text-primary text-center">Sistema de Inscrição Online</h1>
      <p className="text-lg text-muted-foreground mb-10 text-center">
        Preencha o formulário em 3 passos simples para iniciar a sua jornada na RODAUTO.
      </p>

      <ProgressBar currentStep={currentStep} steps={steps} />

      <div className="bg-card p-8 rounded-lg shadow-xl border">
        <FormProvider {...methods}>
          <form onSubmit={handleSubmit(onSubmit)}>
            {renderStep()}
          </form>
        </FormProvider>
      </div>
    </div>
  );
};

export default InscricaoForm;