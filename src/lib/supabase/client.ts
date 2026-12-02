import { createBrowserClient } from "@supabase/ssr";

let browserClient: ReturnType<typeof createBrowserClient> | null = null;
let dynamicSupabaseUrl = "";
let dynamicSupabaseAnonKey = "";

export function setDynamicSupabaseConfig(url: string, key: string) {
  if (url && key) {
    dynamicSupabaseUrl = url.trim();
    dynamicSupabaseAnonKey = key.trim();
    browserClient = null;
  }
}

const PROD_SUPABASE_HOST = "jpkxwdwjrgerdqxjxesw.supabase.co";
const APP_ENV = (process.env.NEXT_PUBLIC_APP_ENV || "").trim().toLowerCase();

export const isSupabaseConfigured = (): boolean => {
  const url =
    dynamicSupabaseUrl ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    (APP_ENV === "uat" ? "" : `https://${PROD_SUPABASE_HOST}`);
  const key = dynamicSupabaseAnonKey || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (APP_ENV === "uat" && (!url || url.includes(PROD_SUPABASE_HOST))) {
    return false;
  }
  return Boolean(
    url &&
    key &&
    key !== "your-anon-key-here" &&
    key !== "your_supabase_anon_key" &&
    key.length > 20
  );
};

export function createClient() {
  const supabaseUrl =
    dynamicSupabaseUrl ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    (APP_ENV === "uat" ? "" : `https://${PROD_SUPABASE_HOST}`);
  const supabaseAnonKey = dynamicSupabaseAnonKey || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  if (typeof window !== "undefined") {
    if (!browserClient) {
      browserClient = createBrowserClient(supabaseUrl, supabaseAnonKey);
    }
    return browserClient;
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
