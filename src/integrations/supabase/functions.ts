import { supabase } from './client';
import { toast } from 'sonner';

interface EmailPayload {
    to: string;
    subject: string;
    body: string; // Pode ser HTML ou texto simples
}

/**
 * Chama a Edge Function para enviar um e-mail.
 * NOTA: A Edge Function 'send-email' deve estar configurada no Supabase.
 */
export async function sendNotificationEmail(payload: EmailPayload): Promise<boolean> {
    try {
        const { data, error } = await supabase.functions.invoke('send-email', {
            body: payload,
            method: 'POST',
        });

        if (error) {
            console.error('Edge Function Invocation Error:', error);
            // Se o erro for um FunctionsHttpError (status não 2xx), tentamos extrair a mensagem de erro.
            if ('context' in error && error.context?.body?.error) {
                toast.error(`Erro no envio (EF): ${error.context.body.error.substring(0, 100)}...`);
            } else {
                toast.error(`Erro ao enviar notificação por e-mail: ${error.message}`); 
            }
            return false;
        }
        
        // Verifica se a Edge Function retornou um erro no corpo (status 200, mas erro capturado)
        if (data && data.error) {
            console.error('Edge Function Internal Error:', data.error);
            // Exibe a mensagem de erro detalhada retornada pela Edge Function
            toast.error(`Erro no envio: ${data.error.substring(0, 100)}...`);
            return false;
        }
        
        console.log('Email notification sent:', data);
        return true;

    } catch (e) {
        console.error('Error invoking send-email function:', e);
        toast.error("Erro de rede ao tentar enviar e-mail.");
        return false;
    }
}