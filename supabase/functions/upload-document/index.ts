import { serve } from "https://deno.land/std@0.190.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Content-Type': 'application/json',
}

serve(async (req) => {
  console.log(`[UPLOAD START] Method: ${req.method}`);
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }
  
  try {
    const { fileBase64, filePath, contentType } = await req.json();

    if (!fileBase64 || !filePath || !contentType) {
      return new Response(JSON.stringify({ error: 'Missing required fields: fileBase64, filePath, contentType' }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    // Inicializa o cliente Supabase com a Service Role Key
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'); 
    
    if (!supabaseUrl || !supabaseServiceRoleKey) {
        console.error('Supabase configuration missing in Edge Function environment.');
        return new Response(
            JSON.stringify({ error: 'Supabase configuration missing in Edge Function environment. Ensure SUPABASE_SERVICE_ROLE_KEY is set.' }),
            { status: 500, headers: corsHeaders }
        );
    }

    const supabaseClient = createClient(
        supabaseUrl,
        supabaseServiceRoleKey
    );

    // Decodifica o arquivo Base64
    const fileBuffer = Uint8Array.from(atob(fileBase64), c => c.charCodeAt(0));

    // Faz o upload para o bucket 'receipts'
    const { error: uploadError } = await supabaseClient.storage
        .from('receipts')
        .upload(filePath, fileBuffer, {
            contentType: contentType,
            upsert: true,
        });
    
    if (uploadError) {
        console.error('Storage Upload Error:', uploadError);
        // Retorna a mensagem de erro do Storage para o cliente
        return new Response(
            JSON.stringify({ error: `Storage Upload Failed: ${uploadError.message}` }),
            { status: 500, headers: corsHeaders }
        );
    }
    
    return new Response(
      JSON.stringify({ message: 'File uploaded successfully', filePath }),
      {
        status: 200,
        headers: corsHeaders,
      }
    )
  } catch (error) {
    console.error('Error processing upload request:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Failed to process upload request.' }),
      {
        status: 500,
        headers: corsHeaders,
      }
    )
  }
})