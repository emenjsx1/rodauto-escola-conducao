import { StudentDetails } from '@/components/admin/CommunicationForm';

interface EmailTemplate {
    id: string;
    label: string;
    subject: (details: StudentDetails) => string;
    body: (details: StudentDetails, appUrl: string) => string;
    requiresPartialPayment: boolean; // Indica se o template é específico para 2ª parcela
}

const APP_URL = window.location.origin;

export const EMAIL_TEMPLATES: EmailTemplate[] = [
    {
        id: 'second_installment_reminder',
        label: 'Lembrete: 2ª Parcela Pendente',
        requiresPartialPayment: true,
        subject: (details) => `🚨 Lembrete: 2ª Parcela do Curso Rodauto Pendente - Código ${details.student_code}`,
        body: (details, appUrl) => {
            const remaining = details.total_price - details.amount_paid;
            return `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff;">
  <div style="background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); padding: 30px; text-align: center;">
    <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">RODAUTO</h1>
    <p style="color: #ffffff; margin: 5px 0 0 0; font-size: 16px;">Escola de Condução</p>
  </div>
  
  <div style="padding: 30px; background-color: #f9fafb;">
    <h2 style="color: #1f2937; margin-top: 0; font-size: 22px;">Olá ${details.full_name.split(' ')[0]}!</h2>
    
    <p style="color: #4b5563; line-height: 1.6; font-size: 16px;">
      Esperamos que esteja a desfrutar das suas aulas!
    </p>
    
    <div style="background-color: #ffffff; border-left: 4px solid #dc2626; padding: 20px; margin: 20px 0; border-radius: 4px;">
      <h3 style="color: #1f2937; margin-top: 0; font-size: 18px; font-weight: bold;">Lembrete de Pagamento</h3>
      <p style="color: #4b5563; line-height: 1.6; margin: 10px 0;">
        Gostaríamos de lembrar que a <strong>2ª parcela do seu curso</strong> está pendente.
      </p>
      <div style="background-color: #fef3c7; padding: 15px; border-radius: 4px; margin-top: 15px;">
        <p style="color: #92400e; margin: 0; font-size: 18px; font-weight: bold; text-align: center;">
          Valor Pendente: ${remaining.toLocaleString('pt-MZ')} MZN
        </p>
      </div>
    </div>
    
    <div style="background-color: #fee2e2; border-left: 4px solid #dc2626; padding: 15px; margin: 20px 0; border-radius: 4px;">
      <p style="color: #991b1b; margin: 0; font-size: 14px; line-height: 1.6;">
        <strong>⚠️ Importante:</strong> Para evitar interrupções no seu progresso (especialmente no agendamento de aulas práticas e exames), por favor, finalize o pagamento o mais breve possível.
      </p>
    </div>
    
    <p style="color: #4b5563; line-height: 1.6; font-size: 16px;">
      Você pode enviar o comprovante através do Portal do Aluno:
    </p>
    
    <div style="text-align: center; margin: 25px 0;">
      <a href="${appUrl}/aluno" 
         style="display: inline-block; background-color: #dc2626; color: #ffffff; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">
        Acessar Portal do Aluno
      </a>
    </div>
    
    <p style="color: #6b7280; line-height: 1.6; font-size: 14px; font-style: italic;">
      Se já efetuou o pagamento, por favor, ignore esta mensagem.
    </p>
  </div>
  
  <div style="background-color: #f3f4f6; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
    <p style="color: #6b7280; margin: 0; font-size: 14px;">
      <strong>Rodauto - Escola de Condução</strong><br/>
      Email: rodauto@mozcodes.space<br/>
      ${appUrl}
    </p>
    <p style="color: #9ca3af; margin: 10px 0 0 0; font-size: 12px;">
      Este é um e-mail automático, por favor não responda.
    </p>
  </div>
</div>
            `.trim();
        }
    },
    {
        id: 'pending_enrollment_reminder',
        label: 'Lembrete: Finalizar Inscrição (Docs/Pagamento)',
        requiresPartialPayment: false,
        subject: (details) => `⏳ Ação Necessária: Finalize sua Inscrição Rodauto - Código ${details.student_code}`,
        body: (details, appUrl) => `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff;">
  <div style="background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); padding: 30px; text-align: center;">
    <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">RODAUTO</h1>
    <p style="color: #ffffff; margin: 5px 0 0 0; font-size: 16px;">Escola de Condução</p>
  </div>
  
  <div style="padding: 30px; background-color: #f9fafb;">
    <h2 style="color: #1f2937; margin-top: 0; font-size: 22px;">Olá ${details.full_name.split(' ')[0]}!</h2>
    
    <p style="color: #4b5563; line-height: 1.6; font-size: 16px;">
      Notamos que sua inscrição inicial foi registrada, mas ainda não recebemos todos os documentos e/ou o comprovante de pagamento.
    </p>
    
    <div style="background-color: #ffffff; border-left: 4px solid #dc2626; padding: 20px; margin: 20px 0; border-radius: 4px;">
      <h3 style="color: #1f2937; margin-top: 0; font-size: 18px; font-weight: bold;">Para garantir sua vaga e iniciar suas aulas, por favor, finalize o processo:</h3>
      <ol style="color: #4b5563; line-height: 1.8; padding-left: 20px;">
        <li>Acesse o link de continuação: <a href="${appUrl}/inscricao?step=2" style="color: #dc2626;">${appUrl}/inscricao?step=2</a></li>
        <li>Envie seu BI/Passaporte (Frente e Verso)</li>
        <li>Envie o comprovante de pagamento da 1ª parcela (${details.amount_paid.toLocaleString('pt-MZ')} MZN)</li>
      </ol>
    </div>
    
    <div style="text-align: center; margin: 25px 0;">
      <a href="${appUrl}/inscricao?step=2" 
         style="display: inline-block; background-color: #dc2626; color: #ffffff; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">
        Finalizar Inscrição
      </a>
    </div>
    
    <p style="color: #4b5563; line-height: 1.6; font-size: 16px;">
      Se tiver alguma dificuldade, não hesite em nos contactar.
    </p>
  </div>
  
  <div style="background-color: #f3f4f6; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
    <p style="color: #6b7280; margin: 0; font-size: 14px;">
      <strong>Rodauto - Escola de Condução</strong><br/>
      Email: rodauto@mozcodes.space<br/>
      ${appUrl}
    </p>
    <p style="color: #9ca3af; margin: 10px 0 0 0; font-size: 12px;">
      Este é um e-mail automático, por favor não responda.
    </p>
  </div>
</div>
        `.trim()
    },
    {
        id: 'general_communication',
        label: 'Comunicação Geral (Vazio)',
        requiresPartialPayment: false,
        subject: () => '',
        body: () => '',
    }
];

/**
 * Retorna o template preenchido com os dados do aluno.
 */
export const getTemplateContent = (templateId: string, details: StudentDetails) => {
    const template = EMAIL_TEMPLATES.find(t => t.id === templateId);
    if (!template) {
        return { subject: '', message: '' };
    }
    
    return {
        subject: template.subject(details),
        message: template.body(details, APP_URL),
    };
};