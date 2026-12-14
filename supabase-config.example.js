/* ==========================================================================
   SpendWise — Example Supabase Configuration
   Copy this file to `supabase-config.js` for local static opening, or use
   `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` environment variables on Vercel.
   ========================================================================== */

(function initSupabaseConfig(global) {
  "use strict";

  const SUPABASE_URL = "https://your-project-ref.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_your_key_here";

  const SUPABASE_SCHEMA = {
    table: "transactions",
    columns: {
      id: "id",
      userId: "user_id",
      title: "title",
      amount: "amount",
      type: "type",
      category: "category",
      date: "transaction_date",
      createdAt: "created_at",
    },
  };

  if (!global.supabase || typeof global.supabase.createClient !== "function") {
    console.error("Supabase JS library not found.");
    global.spendwiseSupabase = null;
    global.SPENDWISE_SUPABASE_SCHEMA = SUPABASE_SCHEMA;
    return;
  }

  const client = global.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

  global.spendwiseSupabase = client;
  global.SPENDWISE_SUPABASE_SCHEMA = SUPABASE_SCHEMA;
})(window);
