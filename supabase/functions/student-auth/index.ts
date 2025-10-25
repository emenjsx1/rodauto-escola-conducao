import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Content-Type': 'application/json',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { student_code } = await req.json();
    
    return new Response(JSON.stringify({ 
        message: 'Edge Function is running!',
        code_received: student_code 
    }), {
      status: 200,
      headers: corsHeaders,
    });

  } catch (error) {
    console.error('Edge Function Test Error:', error);
    return new Response(JSON.stringify({ error: 'Test failed' }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});