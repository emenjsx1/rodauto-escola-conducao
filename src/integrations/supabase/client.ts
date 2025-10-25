import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://iqfbohzxavhgbltwuzmo.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlxZmJvaHp4YXZoZ2JsdHd1em1vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEzNzEyOTUsImV4cCI6MjA3Njk0NzI5NX0.eTfIpSgpfHSWZBWk4SKjwTYU7S4JMBen2IpI5elwm10';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);