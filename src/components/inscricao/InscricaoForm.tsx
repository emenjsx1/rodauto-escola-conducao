import React, { useState, useEffect } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import ProgressBar from '@/components/ProgressBar';
import Step1DadosPessoais, { Step1Schema } from './Step1DadosPessoais';
import Step2Documentos, { Step2DocumentosSchema } from './Step2Documentos';
import Step3Pagamento from './Step3Pagamento';
import Step4Conclusao from './Step4Conclusao';
import { toast } from 'sonner';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Info } from 'lucide-react';
import { useCourses } from '@/hooks/use-courses';
import { sendNotificationEmail } from '@/integrations/supabase/functions'; // Importando a função de e-mail

// Definindo o esquema completo do formulário
const InscricaoSchema = Step1Schema.extend({
  // Campos adicionados na Step 2 (Documentos)
  idDocumentFront: z.any().optional(), // File object
  idDocumentBack: z.any().optional(), // File object
  
  // Campos adicionados na Step 3 (Pagamento)
  paymentOption: z.enum(['total', 'parcelas', ''], { required_error: 'Selecione uma opção de pagamento.' }).optional(),
  paymentMethod: z.enum(['mpesa', 'emola', 'bank', ''], { required_error: 'Selecione um método de pagamento.' }).optional(),
  transactionId: z.string().optional(),
  paymentReceipt: z.any().optional(), // File object
});

export type InscricaoFormData = z.infer<typeof InscricaoSchema>;

const steps = [
  { number: 1, label: 'Dados' },
  { number: 2, label: 'Documentos' },
  { number: 3, label: 'Pagamento' },
  { number: 4, label: 'Conclusão' },
];

const InscricaoForm: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { courses, isLoading: isLoadingCourses, error: coursesError } = useCourses();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmittingStep1, setIsSubmittingStep1] = useState(false);
  const [totalPrice, setTotalPrice] = useState(0);

  const methods = useForm<InscricaoFormData>({
    resolver: zodResolver(InscricaoSchema),
    defaultValues: {
      nome: '',
      telefone: '',
      email: '',
      cidade: '',
      categoria: undefined,
      horario: undefined,
      paymentOption: 'total', // Default to total
    },
  });

  const { handleSubmit, watch, reset } = methods;
  const watchedCategory = watch('categoria');

  // Efeito para inicializar o formulário se houver dados na sessão (fluxo de retorno)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const initialStep = parseInt(params.get('step') || '1');
    const sessionDataString = sessionStorage.getItem('rodauto_inscricao_data');
    
    if (sessionDataString) {
        const sessionData = JSON.parse(sessionDataString);
        
        // Se houver dados na sessão, preenche o formulário e pula para o passo indicado (mínimo 2)
        if (sessionData.id) {
            // Preenche campos que podem ser necessários para o resumo (embora Step 2/3 não usem todos)
            reset({
                categoria: sessionData.category,
                paymentOption: sessionData.paymentOption,
                // Outros campos de Step 1 não são necessários para Step 2/3
            });
            setCurrentStep(Math.max(2, initialStep));
            toast.info(`Continuando inscrição para o código ${sessionData.code}.`);
            return;
        }
    }
    
    // Se não houver dados na sessão, garante que o passo inicial seja 1
    setCurrentStep(1);
  }, [location.search, reset]);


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

  const onSubmitStep1 = async (data: InscricaoFormData) => {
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
          preferred_schedule: data.horario,
          total_price: price,
          payment_option: data.paymentOption,
          amount_paid: data.paymentOption === 'total' ? price : price / 2,
          payment_status: 'pending',
        })
        .select('id, student_code')
        .single();

      if (error) throw error;

      // 2. Enviar E-mail de Confirmação de Inscrição
      const confirmationBody = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff;">
  <div style="background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); padding: 30px; text-align: center;">
    <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">RODAUTO</h1>
    <p style="color: #ffffff; margin: 5px 0 0 0; font-size: 16px;">Escola de Condução</p>
  </div>
  
  <div style="padding: 30px; background-color: #f9fafb;">
    <h2 style="color: #1f2937; margin-top: 0; font-size: 22px;">Olá ${data.nome.split(' ')[0]}!</h2>
    
    <p style="color: #4b5563; line-height: 1.6; font-size: 16px;">
      Obrigado por se inscrever na Rodauto! Sua inscrição inicial foi registrada com sucesso.
    </p>
    
    <div style="background-color: #ffffff; border-left: 4px solid #dc2626; padding: 20px; margin: 20px 0; border-radius: 4px;">
      <h3 style="color: #1f2937; margin-top: 0; font-size: 18px; font-weight: bold;">Detalhes da Inscrição:</h3>
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-weight: bold; width: 150px;">Código de Estudante:</td>
          <td style="padding: 8px 0; color: #1f2937; font-family: monospace; font-weight: bold; font-size: 18px;">${insertedData.student_code}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-weight: bold;">Categoria:</td>
          <td style="padding: 8px 0; color: #1f2937;">${data.categoria}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #6b7280; font-weight: bold;">Valor Total:</td>
          <td style="padding: 8px 0; color: #1f2937; font-weight: bold; font-size: 18px;">${price.toLocaleString('pt-MZ')} MZN</td>
        </tr>
      </table>
    </div>
    
    <div style="background-color: #dbeafe; border-left: 4px solid #3b82f6; padding: 20px; margin: 20px 0; border-radius: 4px;">
      <h3 style="color: #1e40af; margin-top: 0; font-size: 18px; font-weight: bold;">Próximos Passos (Obrigatório):</h3>
      <ol style="color: #1e3a8a; line-height: 1.8; padding-left: 20px;">
        <li>Finalize sua inscrição enviando os documentos e o comprovante de pagamento</li>
        <li>Clique no link abaixo para continuar de onde parou</li>
      </ol>
    </div>
    
    <div style="text-align: center; margin: 25px 0;">
      <a href="${window.location.origin}/inscricao?step=2" 
         style="display: inline-block; background-color: #dc2626; color: #ffffff; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">
        Finalizar Inscrição
      </a>
    </div>
    
    <p style="color: #4b5563; line-height: 1.6; font-size: 14px; text-align: center;">
      Se você já enviou os documentos e comprovante, pode acompanhar o status da sua inscrição 
      <a href="${window.location.origin}/resultados" style="color: #dc2626; text-decoration: underline;">aqui</a>.
    </p>
    
    <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px;">
      <p style="color: #92400e; margin: 0; font-size: 14px; line-height: 1.6; text-align: center;">
        <strong>⚠️ Importante:</strong> Guarde o seu Código de Estudante: <strong style="font-family: monospace;">${insertedData.student_code}</strong>
      </p>
    </div>
  </div>
  
  <div style="background-color: #f3f4f6; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
    <p style="color: #6b7280; margin: 0; font-size: 14px;">
      <strong>Rodauto - Escola de Condução</strong><br/>
      Email: rodauto@mozcodes.space<br/>
      ${window.location.origin}
    </p>
    <p style="color: #9ca3af; margin: 10px 0 0 0; font-size: 12px;">
      Este é um e-mail automático, por favor não responda.
    </p>
  </div>
</div>
      `.trim();
      
      await sendNotificationEmail({
          to: data.email,
          subject: `🎉 RODAUTO: Inscrição Registrada - Código ${insertedData.student_code}`,
          body: confirmationBody,
      });


      // 3. Armazenar dados temporários para os próximos Steps
      sessionStorage.setItem('rodauto_inscricao_data', JSON.stringify({
        id: insertedData.id,
        code: insertedData.student_code,
        name: data.nome,
        price: price,
        category: data.categoria,
        paymentOption: data.paymentOption,
      }));

      toast.success(`Inscrição inicial concluída! Seu código é ${insertedData.student_code}. Um e-mail de confirmação foi enviado.`);
      handleNext(); // Move to Step 2 (Documents)

    } catch (error) {
      console.error('Erro ao submeter a inscrição:', error);
      toast.error("Erro ao iniciar a inscrição. Tente novamente.");
    } finally {
      setIsSubmittingStep1(false);
    }
  };

  const studentData = JSON.parse(sessionStorage.getItem('rodauto_inscricao_data') || '{}');

  const renderStep = () => {
    
    if (currentStep > 1 && !studentData.id) {
        // Se a sessão foi perdida após o Step 1, redireciona para o início
        toast.error("Sessão de inscrição expirada. Por favor, recomece.");
        navigate('/inscricao');
        return null;
    }

    switch (currentStep) {
      case 1:
        return <Step1DadosPessoais onNext={handleSubmit(onSubmitStep1)} isSubmitting={isSubmittingStep1} courses={courses} />;
      case 2:
        return (
          <Step2Documentos
            studentData={studentData}
            onBack={handleBack}
            onComplete={handleNext} // Move to Step 3 (Payment)
          />
        );
      case 3:
        return (
          <Step3Pagamento
            studentData={studentData}
            onBack={handleBack}
            onComplete={handleNext} // Move to Step 4 (Confirmation)
          />
        );
      case 4:
        return (
            <Step4Conclusao 
                studentCode={studentData.code}
                onGoHome={() => {
                    sessionStorage.removeItem('rodauto_inscricao_data'); // Limpa dados temporários aqui
                    navigate('/');
                }} 
            />
        );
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
  
  const hasActiveCourses = courses.filter(c => c.is_active).length > 0;

  if (coursesError || !hasActiveCourses) {
    return (
        <div className="container mx-auto py-12 px-4 max-w-4xl">
            <h1 className="text-4xl font-bold mb-4 text-primary text-center">Sistema de Inscrição Online</h1>
            <div className="bg-card p-8 rounded-lg shadow-xl border text-center">
                <Info className="h-8 w-8 text-destructive mx-auto mb-4" />
                <h2 className="text-2xl font-semibold text-destructive">Inscrições Indisponíveis</h2>
                <p className="text-muted-foreground mt-2">
                    Não foi possível carregar os cursos disponíveis ou não há cursos ativos no momento. 
                    Por favor, tente novamente mais tarde ou entre em contato com a secretaria.
                </p>
            </div>
        </div>
    );
  }

  return (
    <div className="container mx-auto py-12 px-4 max-w-4xl">
      <h1 className="text-4xl font-bold mb-4 text-primary text-center">Sistema de Inscrição Online</h1>
      <p className="text-lg text-muted-foreground mb-10 text-center">
        Preencha o formulário em 4 passos simples para iniciar a sua jornada na RODAUTO.
      </p>

      <ProgressBar currentStep={currentStep} steps={steps} />

      <div className="bg-card p-8 rounded-lg shadow-xl border">
        <FormProvider {...methods}>
          {/* Apenas o Step 1 usa o handleSubmit do React Hook Form */}
          {currentStep === 1 ? (
            <form onSubmit={handleSubmit(onSubmitStep1)}>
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