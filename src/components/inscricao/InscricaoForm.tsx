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
import { supabase } from '@/integrations/supabase/client';
import { Loader2 } from 'lucide-react';
import { useCourses } from '@/hooks/use-courses'; // Importar o novo hook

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

const InscricaoForm: React.FC = () => {
  const navigate = useNavigate();
  const { courses, isLoading: isLoadingCourses } = useCourses(); // Usar o hook
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmittingStep1, setIsSubmittingStep1] = useState(false);
  const [studentCode, setStudentCode] = useState<string | null>(null);
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);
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

  const { handleSubmit, watch } = methods;
  const watchedCategory = watch('categoria');

  React.useEffect(() => {
    if (watchedCategory && courses.length > 0) {
      const selectedCourse = courses.find(c => c.category === watchedCategory);
      setTotalPrice(selectedCourse?.price || 0);
    }
  }, [watchedCategory, courses]);

  const handleNext = () => {
    setCurrentStep((prev) => prev + 1);
  };

  const handleBack = () => {
    setCurrentStep((prev) => prev - 1);
  };

  const generateStudentCode = (): string => {
    const year = new Date().getFullYear();
    // Mock function to simulate unique code generation (will be replaced by DB sequence later)
    const mockNumber = Math.floor(Math.random() * 9000) + 1000;
    return `RDA-${year}-${mockNumber}`;
  };

  const onSubmit = async (data: InscricaoFormData) => {
    setIsSubmittingStep1(true);
    const code = generateStudentCode();
    
    const selectedCourse = courses.find(c => c.category === data.categoria!);
    const price = selectedCourse?.price || 0;

    if (price === 0) {
        toast.error("Preço do curso não encontrado. Tente novamente.");
        setIsSubmittingStep1(false);
        return;
    }
    
    try {
      // 1. Inserir dados iniciais no Supabase
      const { data: insertedData, error } = await supabase
        .from('enrollments')
        .insert({
          student_code: code,
          full_name: data.nome,
          phone: data.telefone,
          email: data.email,
          city: data.cidade,
          category: data.categoria,
          experience_level: data.nivel,
          preferred_schedule: data.horario,
          total_price: price,
          payment_option: data.paymentOption,
          amount_paid: data.paymentOption === 'total' ? price : price / 2,
          payment_status: 'pending',
        })
        .select('id, student_code')
        .single();

      if (error) throw error;

      setStudentCode(insertedData.student_code);
      setEnrollmentId(insertedData.id);

      // 2. Armazenar dados temporários para o Step 2
      sessionStorage.setItem('rodauto_inscricao_data', JSON.stringify({
        id: insertedData.id,
        code: insertedData.student_code,
        name: data.nome,
        price: price,
        category: data.categoria,
        paymentOption: data.paymentOption,
      }));

      toast.success(`Inscrição inicial concluída! Seu código é ${insertedData.student_code}.`);
      handleNext(); // Move to Step 2 (Payment)

    } catch (error) {
      console.error('Erro ao submeter a inscrição:', error);
      toast.error("Erro ao iniciar a inscrição. Tente novamente.");
    } finally {
      setIsSubmittingStep1(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return <Step1DadosPessoais onNext={handleSubmit(onSubmit)} isSubmitting={isSubmittingStep1} courses={courses} />;
      case 2:
        // Passar dados necessários para o Step 2
        const studentData = JSON.parse(sessionStorage.getItem('rodauto_inscricao_data') || '{}');
        if (!studentData.id) {
            // Fallback if session data is lost
            toast.error("Dados de inscrição perdidos. Por favor, recomece.");
            navigate('/inscricao');
            return null;
        }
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

  if (isLoadingCourses) {
    return (
        <div className="container mx-auto py-12 px-4 max-w-4xl text-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
            <p className="mt-4 text-muted-foreground">Preparando formulário...</p>
        </div>
    );
  }

  return (
    <div className="container mx-auto py-12 px-4 max-w-4xl">
      <h1 className="text-4xl font-bold mb-4 text-primary text-center">Sistema de Inscrição Online</h1>
      <p className="text-lg text-muted-foreground mb-10 text-center">
        Preencha o formulário em 3 passos simples para iniciar a sua jornada na RODAUTO.
      </p>

      <ProgressBar currentStep={currentStep} steps={steps} />

      <div className="bg-card p-8 rounded-lg shadow-xl border">
        <FormProvider {...methods}>
          {/* Note: We only attach handleSubmit to the form in Step 1. Subsequent steps use custom handlers. */}
          {currentStep === 1 ? (
            <form onSubmit={handleSubmit(onSubmit)}>
              {renderStep()}
            </form>
          ) : (
            renderStep()
          )}
        </FormProvider>
      </div>
    </div>
  );
};

export default InscricaoForm;