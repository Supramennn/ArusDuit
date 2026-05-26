/* ============================================================
   ArusDuit — Supabase Client & CRUD Helpers
   Set values in supabase-config.js to activate.
   Falls back to localStorage when not configured.
   ============================================================ */

const ArusDuitDB = (function () {
  "use strict";

  const config = window.ARUSDUIT_SUPABASE_CONFIG || {};
  const SUPABASE_URL = config.url || "";
  const SUPABASE_ANON_KEY = config.anonKey || "";
  const USE_SUPABASE = !!(SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase);
  let client = null;

  if (USE_SUPABASE) {
    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }

  // ---- Session helpers ----

  async function getUser() {
    if (USE_SUPABASE && client) {
      const { data } = await client.auth.getUser();
      return data?.user || null;
    }
    // Demo mode
    try {
      const session = JSON.parse(localStorage.getItem("arusduit-auth"));
      if (session && session.expires_at > Date.now()) return session.user;
      return null;
    } catch {
      return null;
    }
  }

  async function signOut() {
    if (USE_SUPABASE && client) {
      await client.auth.signOut();
    }
    localStorage.removeItem("arusduit-auth");
    window.location.href = "signin.html";
  }

  // ---- Categories ----

  async function getCategories() {
    if (USE_SUPABASE && client) {
      const { data, error } = await client
        .from("arusduit_categories")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data.map((c) => ({
        id: c.id,
        name: c.name,
        type: c.type,
        color: c.color,
      }));
    }
    return null; // use localStorage fallback
  }

  async function addCategory(category) {
    if (USE_SUPABASE && client) {
      const user = await getUser();
      const { data, error } = await client.from("arusduit_categories").insert({
        user_id: user.id,
        name: category.name,
        type: category.type,
        color: category.color,
      }).select().single();
      if (error) throw error;
      return data;
    }
    return null;
  }

  // ---- Transactions ----

  async function getTransactions() {
    if (USE_SUPABASE && client) {
      const { data, error } = await client
        .from("arusduit_transactions")
        .select("*")
        .order("date", { ascending: true });
      if (error) throw error;
      return data.map((t) => ({
        id: t.id,
        date: t.date,
        type: t.type,
        categoryId: t.category_id,
        description: t.description,
        amount: t.amount,
        method: t.method,
        note: t.note || "",
      }));
    }
    return null;
  }

  async function addTransaction(transaction) {
    if (USE_SUPABASE && client) {
      const user = await getUser();
      const { data, error } = await client.from("arusduit_transactions").insert({
        user_id: user.id,
        date: transaction.date,
        type: transaction.type,
        category_id: transaction.categoryId,
        description: transaction.description,
        amount: transaction.amount,
        method: transaction.method,
        note: transaction.note || "",
      }).select().single();
      if (error) throw error;
      return data;
    }
    return null;
  }

  async function updateTransaction(id, transaction) {
    if (USE_SUPABASE && client) {
      const { data, error } = await client
        .from("arusduit_transactions")
        .update({
          date: transaction.date,
          type: transaction.type,
          category_id: transaction.categoryId,
          description: transaction.description,
          amount: transaction.amount,
          method: transaction.method,
          note: transaction.note || "",
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return null;
  }

  async function deleteTransaction(id) {
    if (USE_SUPABASE && client) {
      const { error } = await client
        .from("arusduit_transactions")
        .delete()
        .eq("id", id);
      if (error) throw error;
      return true;
    }
    return null;
  }

  // ---- Budgets ----

  async function getBudgets() {
    if (USE_SUPABASE && client) {
      const { data, error } = await client
        .from("arusduit_budgets")
        .select("*");
      if (error) throw error;
      return data.map((b) => ({
        categoryId: b.category_id,
        amount: b.amount,
      }));
    }
    return null;
  }

  async function setBudget(categoryId, amount) {
    if (USE_SUPABASE && client) {
      const user = await getUser();
      const { data, error } = await client
        .from("arusduit_budgets")
        .upsert(
          {
            user_id: user.id,
            category_id: categoryId,
            amount: amount,
            month: "recurring",
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,category_id,month" }
        )
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return null;
  }

  // ---- Profile ----

  async function getProfile() {
    if (USE_SUPABASE && client) {
      const user = await getUser();
      if (!user) return null;
      const { data, error } = await client
        .from("arusduit_profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    }
    const user = await getUser();
    return user
      ? { full_name: user.full_name, email: user.email }
      : null;
  }

  // ---- Public API ----

  return {
    isSupabaseActive: USE_SUPABASE,
    getUser,
    signOut,
    getCategories,
    addCategory,
    getTransactions,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    getBudgets,
    setBudget,
    getProfile,
  };
})();
