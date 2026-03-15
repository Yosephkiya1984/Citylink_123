console.log(Object.keys(process.env).filter(k => k.includes('DB') || k.includes('DATABASE') || k.includes('SUPABASE') || k.includes('POSTGRES')));
