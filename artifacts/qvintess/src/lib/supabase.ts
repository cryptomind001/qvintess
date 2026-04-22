import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!url || !anonKey) {
  throw new Error(
    "VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set in the environment.",
  );
}

export const supabase = createClient(url, anonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: "implicit",
    storageKey: "qvintess.auth",
  },
});

export type Profile = {
  id: string;
  code: string;
  created_at: string;
};

export type DBPost = {
  id: number;
  user_id: string;
  content: string;
  category: string;
  created_at: string;
  profiles?: { code: string } | null;
};

export type DBComment = {
  id: number;
  post_id: number;
  user_id: string;
  content: string;
  created_at: string;
  profiles?: { code: string } | null;
};

export type DBLike = {
  post_id: number;
  user_id: string;
};
