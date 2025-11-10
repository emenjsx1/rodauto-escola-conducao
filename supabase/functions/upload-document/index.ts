import { serve } from "https://deno.land/std@0.190.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0'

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
    const { fileBase64, filePath, contentType } = await req.json();

    if (!fileBase64 || !filePath || !contentType) {
      return new Response(JSON.stringify({ error: 'Missing required fields: fileBase64, filePath, contentType' }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    // Inicializa o cliente Supabase com a Service Role Key
    const supabaseClient = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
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
        throw new Error(uploadError.message);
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