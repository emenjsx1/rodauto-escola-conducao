import { serve } from "https://deno.land/std@0.190.0/http/server.ts"

// IMPORTANTE: Para que esta função funcione, você deve configurar um serviço de e-mail (ex: SendGrid, Resend)
// e adicionar a chave de API como um segredo no Supabase (ex: RESEND_API_KEY).

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Content-Type': 'application/json',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }
  
  try {
    // Verifica a autenticação (opcional, mas boa prática)
    // const authHeader = req.headers.get('Authorization')
    // if (!authHeader) {
    //   return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders })
    // }

    const { to, subject, body } = await req.json();

    if (!to || !subject || !body) {
      return new Response(JSON.stringify({ error: 'Missing required fields: to, subject, body' }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    // --- SIMULAÇÃO DE ENVIO DE E-MAIL ---
    // Em um ambiente real, você usaria a chave de API do seu serviço de e-mail (ex: Resend)
    // Exemplo de chamada Resend (requer configuração de segredo RESEND_API_KEY):
    /*
    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
    const resendResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${RESEND_API_KEY}`,
        },
        body: JSON.stringify({
            from: 'Rodauto <noreply@seu-dominio.com>', // Deve ser um domínio verificado
            to: [to],
            subject: subject,
            html: body.replace(/\n/g, '<br>'), // Se o corpo for texto simples, converte para HTML
        }),
    });
    
    if (!resendResponse.ok) {
        console.error('Resend API Error:', await resendResponse.json());
        throw new Error('Failed to send email via Resend.');
    }
    */
    
    console.log(`[EMAIL MOCK] Sending email to: ${to}`);
    console.log(`[EMAIL MOCK] Subject: ${subject}`);
    
    return new Response(
      JSON.stringify({ message: 'Email sent successfully (MOCK)', to, subject }),
      {
        status: 200,
        headers: corsHeaders,
      }
    )
  } catch (error) {
    console.error('Error processing email request:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to process email request.' }),
      {
        status: 500,
        headers: corsHeaders,
      }
    )
  }
})