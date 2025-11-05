import { toast } from 'sonner';

const PUSHCUT_WEBHOOK_URL = import.meta.env.VITE_PUSHCUT_WEBHOOK_URL;

interface PushcutPayload {
    title: string;
    text: string;
    // Outros campos opcionais do Pushcut podem ser adicionados aqui, como 'sound', 'url', etc.
    json?: Record<string, any>;
}

/**
 * Envia uma notificação para o webhook do Pushcut.
 * Requer que VITE_PUSHCUT_WEBHOOK_URL esteja definido no .env.local.
 */
export async function sendPushcutNotification(payload: PushcutPayload): Promise<boolean> {
    if (!PUSHCUT_WEBHOOK_URL) {
        console.warn("VITE_PUSHCUT_WEBHOOK_URL não está configurado. Notificação Pushcut ignorada.");
        return false;
    }

    try {
        const url = PUSHCUT_WEBHOOK_URL;
        
        // O Pushcut espera os parâmetros na query string ou no corpo JSON, dependendo da configuração.
        // Vamos usar o corpo JSON para maior flexibilidade.
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                title: payload.title,
                text: payload.text,
                ...payload.json,
            }),
        });

        if (!response.ok) {
            console.error("Pushcut Webhook failed with status:", response.status);
            // Não disparamos um toast de erro para o usuário final, apenas logamos.
            return false;
        }

        console.log("Pushcut notification sent successfully.");
        return true;

    } catch (error) {
        console.error('Error sending Pushcut notification:', error);
        return false;
    }
}