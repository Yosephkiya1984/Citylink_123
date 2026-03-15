import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data, error } = await supabase.from('merchant_services').select('*, users:merchant_id(*)').limit(1);
  console.log("merchant_services with users:", data, error);
  
  const { data: d2, error: e2 } = await supabase.from('merchant_services').select('*, merchants:merchant_id(*)').limit(1);
  console.log("merchant_services with merchants:", d2, e2);
}
run();
