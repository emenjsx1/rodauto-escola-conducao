import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { sign } from "https://deno.land/x/djwt@v2.8/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Content-Type': 'application/json',
};

// O segredo JWT é lido do ambiente Supabase
const SUPABASE_JWT_SECRET = Deno.env.get('SUPABASE_JWT_SECRET');

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { student_code } = await req.json();
    const upperCaseCode = student_code ? student_code.toUpperCase() : null;

    console.log(`Attempting login for code: ${upperCaseCode}`);

    if (!upperCaseCode) {
      return new Response(JSON.stringify({ error: 'Student code is required' }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    // Cria um cliente Supabase com a chave de serviço para acesso seguro ao banco de dados
    const supabaseService = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // 1. Verifica se o código existe e se o pagamento foi aprovado (usando payment_approved)
    const { data: enrollment, error: dbError } = await supabaseService
      .from('enrollments')
      .select('id, full_name, payment_approved')
      .eq('student_code', upperCaseCode)
      .eq('payment_approved', true)
      .single();

    if (dbError) {
        console.error('DB Query Error:', dbError); // Log mais específico
        // Se o erro for 'PGRST116' (no rows found), tratamos como falha de autenticação
        if (dbError.code === 'PGRST116') {
             return new Response(JSON.stringify({ error: 'Invalid or unapproved student code.' }), {
                status: 401,
                headers: corsHeaders,
            });
        }
        // Para qualquer outro erro de DB (ex: falha de conexão, RLS inesperado), retornamos 500
        return new Response(JSON.stringify({ error: 'Database query failed.' }), {
            status: 500,
            headers: corsHeaders,
        });
    }
    
    if (!enrollment) {
        console.log('Enrollment not found or payment not approved.');
        return new Response(JSON.stringify({ error: 'Invalid or unapproved student code.' }), {
            status: 401,
            headers: corsHeaders,
        });
    }

    console.log(`Enrollment found for ${enrollment.full_name}. Generating token.`);

    if (!SUPABASE_JWT_SECRET) {
        console.error("JWT Secret not configured.");
        return new Response(JSON.stringify({ error: 'Server configuration error.' }), {
            status: 500,
            headers: corsHeaders,
        });
    }

    // 2. Gera um JWT personalizado
    const payload = {
      // Claims padrão do Supabase
      aud: "authenticated",
      exp: Math.floor(Date.now() / 1000) + (60 * 60 * 24 * 7), // 7 dias de validade
      sub: enrollment.id, // Usamos o enrollment ID como subject (uid)
      role: "authenticated",
      
      // Claim personalizado para RLS
      student_code: upperCaseCode,
    };

    const token = await sign({ alg: "HS256", typ: "JWT" }, payload, SUPABASE_JWT_SECRET);

    return new Response(JSON.stringify({ token, user_id: enrollment.id, full_name: enrollment.full_name }), {
      status: 200,
      headers: corsHeaders,
    });

  } catch (error) {
    console.error('Edge Function General Error:', error);
    return new Response(JSON.stringify({ error: 'Internal Server Error' }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});