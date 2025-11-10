import { serve } from "https://deno.land/std@0.190.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Content-Type': 'application/json',
}

serve(async (req) => {
  console.log(`[INVOCATION START] Method: ${req.method}`);
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }
  
  let payload;
  try {
    // Tenta ler o corpo da requisição
    payload = await req.json();
  } catch (e) {
    console.error('Failed to parse request body:', e);
    return new Response(
      JSON.stringify({ error: 'Invalid JSON body received.' }),
      { status: 400, headers: corsHeaders }
    );
  }

  try {
    const { to, subject, body } = payload;
    
    console.log(`[PAYLOAD RECEIVED] To: ${to}, Subject: ${subject?.substring(0, 30)}...`);

    if (!to || !subject || !body) {
      return new Response(JSON.stringify({ error: 'Missing required fields: to, subject, body' }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
    
    if (!RESEND_API_KEY) {
        console.error('RESEND_API_KEY is not set in Supabase secrets.');
        return new Response(
            JSON.stringify({ error: 'Email service not configured (RESEND_API_KEY missing).' }),
            { status: 400, headers: corsHeaders }
        );
    }

    // Usamos HTML e substituímos quebras de linha por <br> para formatação básica
    const htmlBody = body.replace(/\n/g, '<br>');

    const resendResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${RESEND_API_KEY}`,
        },
        body: JSON.stringify({
            // IMPORTANTE: Substitua 'onboarding@resend.dev' pelo seu endereço de e-mail verificado na Resend.
            // Se você não tem um domínio verificado, use um endereço de e-mail que você possa verificar.
            from: 'Rodauto <onboarding@resend.dev>', 
            to: [to],
            subject: subject,
            html: htmlBody,
        }),
    });
    
    if (!resendResponse.ok) {
        const errorData = await resendResponse.json();
        console.error('Resend API Error:', errorData);
        // Retorna o erro da Resend para o cliente para melhor depuração
        return new Response(
            JSON.stringify({ error: `Failed to send email via Resend: ${JSON.stringify(errorData)}` }),
            { status: 500, headers: corsHeaders }
        );
    }
    
    console.log(`[EMAIL SENT] Subject: ${subject}`);
    
    return new Response(
      JSON.stringify({ message: 'Email sent successfully', to, subject }),
      {
        status: 200,
        headers: corsHeaders,
      }
    )
  } catch (error) {
    console.error('Error processing email request:', error);
    // Garante que o erro seja retornado como JSON no status 500
    return new Response(
      JSON.stringify({ error: error.message || 'Failed to process email request.' }),
      {
        status: 500,
        headers: corsHeaders,
      }
    )
  }
})