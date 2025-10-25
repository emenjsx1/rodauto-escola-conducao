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
    const { to, subject, body } = await req.json();

    if (!to || !subject || !body) {
      return new Response(JSON.stringify({ error: 'Missing required fields: to, subject, body' }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    // --- SIMULAÇÃO DE ENVIO DE E-MAIL ---
    // Em um ambiente real, você usaria a chave de API do seu serviço de e-mail (ex: Resend)
    // const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
    
    console.log(`[EMAIL MOCK] Sending email to: ${to}`);
    console.log(`[EMAIL MOCK] Subject: ${subject}`);
    // console.log(`[EMAIL MOCK] Body: ${body}`);
    
    // Aqui estaria a chamada real à API de e-mail (ex: fetch('https://api.resend.com/emails', ...))
    // Supondo sucesso na simulação:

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