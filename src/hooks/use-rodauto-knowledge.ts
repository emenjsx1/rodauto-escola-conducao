import { useState } from 'react';

// Conhecimento Estático da Rodauto
const KNOWLEDGE_BASE = {
    'cursos': 'Oferecemos cursos para as categorias A (Motociclos), B (Ligeiros), C (Pesados), D (Passageiros) e E (Reboques). O curso padrão Categoria B dura 2 meses e custa 15.000 MZN.',
    'inscricao': 'A inscrição é feita online em 4 passos: Dados Pessoais, Upload de Documentos (BI/Passaporte), Pagamento (Total ou Parcelado) e Confirmação. Você receberá um código de estudante após o primeiro passo.',
    'pagamento': 'Aceitamos M-Pesa, e-Mola e Transferência Bancária. Você pode pagar o valor total ou em duas parcelas (50% na inscrição).',
    'horarios': 'Nossos horários de aula são flexíveis: Manhã (08:00 - 12:00), Tarde (14:00 - 18:00) e Noite (18:00 - 21:00).',
    'exames': 'Para o Exame Teórico, você precisa de 40 aulas teóricas concluídas e 30 dias após o início do curso. Para o Exame Prático, você precisa de 27 aulas práticas e ter sido aprovado no teórico.',
    'localizacao': 'Estamos localizados na Avenida Julius Nyerere, nº 123, Maputo.',
    'default': 'Desculpe, não entendi sua pergunta. Posso ajudar com informações sobre cursos, inscrição, pagamento ou exames?',
};

/**
 * Simula a lógica de um agente de IA para responder a perguntas sobre a Rodauto.
 */
export function useRodautoKnowledge() {
    
    const getResponse = (query: string): string => {
        const lowerQuery = query.toLowerCase();

        if (lowerQuery.includes('curso') || lowerQuery.includes('categoria')) {
            return KNOWLEDGE_BASE.cursos;
        }
        if (lowerQuery.includes('inscrever') || lowerQuery.includes('inscrição') || lowerQuery.includes('processo')) {
            return KNOWLEDGE_BASE.inscricao;
        }
        if (lowerQuery.includes('pagamento') || lowerQuery.includes('preço') || lowerQuery.includes('parcela')) {
            return KNOWLEDGE_BASE.pagamento;
        }
        if (lowerQuery.includes('horario') || lowerQuery.includes('aula')) {
            return KNOWLEDGE_BASE.horarios;
        }
        if (lowerQuery.includes('exame') || lowerQuery.includes('requisito')) {
            return KNOWLEDGE_BASE.exames;
        }
        if (lowerQuery.includes('localizacao') || lowerQuery.includes('onde fica')) {
            return KNOWLEDGE_BASE.localizacao;
        }
        
        return KNOWLEDGE_BASE.default;
    };

    return { getResponse };
}