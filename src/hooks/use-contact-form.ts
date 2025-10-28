import { useState } from 'react';
import { toast } from 'sonner';

const N8N_WEBHOOK_URL = 'https://n8n.ejss.space/webhook/rodauto';

interface ContactFormData {
  nome: string;
  email: string;
  telefone: string;
  mensagem: string;
}

export function useContactForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const submitForm = async (data: ContactFormData) => {
    setIsSubmitting(true);
    setIsSuccess(false);

    try {
      const response = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        // Se o N8N retornar um erro HTTP (ex: 400, 500)
        throw new Error(`Webhook returned status ${response.status}`);
      }

      toast.success("Mensagem enviada com sucesso! Em breve entraremos em contacto.");
      setIsSuccess(true);
      return true;

    } catch (error) {
      console.error('Error submitting contact form to webhook:', error);
      toast.error("Erro ao enviar a mensagem. Tente novamente mais tarde.");
      setIsSuccess(false);
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    isSubmitting,
    isSuccess,
    submitForm,
  };
}