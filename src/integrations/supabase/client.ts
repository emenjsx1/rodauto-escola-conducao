import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ihozrsfnfmwmrkbzpqlj.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imlob3pyc2ZuZm13bXJrYnpwcWxqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI5NDM0NDcsImV4cCI6MjA3ODUxOTQ0N30.k60F5T-nkbTDXdlWa85ogk_xTtAB35b9ZIsIvCnDgOE';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);