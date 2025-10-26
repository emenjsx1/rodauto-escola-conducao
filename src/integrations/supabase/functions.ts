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
            console.error('Edge Function Error:', error);
            toast.error("Erro ao enviar notificação por e-mail.");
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