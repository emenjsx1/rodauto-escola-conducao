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
        subject: (details) => `🚨 Lembrete: 2ª Parcela do Curso Rodauto Pendente - Código ${details.studentCode}`,
        body: (details, appUrl) => {
            const remaining = details.total_price - details.amount_paid;
            return `
Olá ${details.full_name.split(' ')[0]},

Esperamos que esteja a desfrutar das suas aulas!

Gostaríamos de lembrar que a 2ª parcela do seu curso (${remaining.toLocaleString('pt-MZ')} MZN) está pendente.

Para evitar interrupções no seu progresso (especialmente no agendamento de aulas práticas e exames), por favor, finalize o pagamento o mais breve possível.

Você pode enviar o comprovante através do Portal do Aluno: ${appUrl}/aluno

Se já efetuou o pagamento, por favor, ignore esta mensagem.

Atenciosamente,
Equipe Rodauto
            `.trim();
        }
    },
    {
        id: 'pending_enrollment_reminder',
        label: 'Lembrete: Finalizar Inscrição (Docs/Pagamento)',
        requiresPartialPayment: false,
        subject: (details) => `⏳ Ação Necessária: Finalize sua Inscrição Rodauto - Código ${details.studentCode}`,
        body: (details, appUrl) => `
Olá ${details.full_name.split(' ')[0]},

Notamos que sua inscrição inicial foi registrada, mas ainda não recebemos todos os documentos e/ou o comprovante de pagamento.

Para garantir sua vaga e iniciar suas aulas, por favor, finalize o processo:

1. Acesse o link de continuação: ${appUrl}/inscricao?step=2
2. Envie seu BI/Passaporte (Frente e Verso).
3. Envie o comprovante de pagamento da 1ª parcela (${details.amount_paid.toLocaleString('pt-MZ')} MZN).

Se tiver alguma dificuldade, não hesite em nos contactar.

Atenciosamente,
Equipe Rodauto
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