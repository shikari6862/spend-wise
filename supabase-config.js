/* ==========================================================================
   SpendWise — Supabase Configuration (Browser UMD Setup)
   Loaded after @supabase/supabase-js@2 CDN and before script.js.
   ========================================================================== */

(function initSupabaseConfig(global) {
  "use strict";

  const SUPABASE_URL = "https://xvkdietupxxvizfohiua.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_5yidWKf3oRfEoowMNtJNHg_U21ZqOOh";

  // Table and column mapping aligned with your Supabase SQL schema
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
    console.error(
      "Supabase JS library not found. Ensure the @supabase/supabase-js CDN script loads before supabase-config.js."
    );
    global.spendwiseSupabase = null;
    global.SPENDWISE_SUPABASE_SCHEMA = SUPABASE_SCHEMA;
    return;
  }

  // Use a distinct global name (`spendwiseSupabase`) so `window.supabase` is never shadowed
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
