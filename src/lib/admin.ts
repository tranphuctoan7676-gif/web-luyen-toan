import { notFound, redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "./supabase/server";

/** Trả về Supabase client nếu người dùng hiện tại là admin; không thì chặn. */
export async function requireAdmin() {
  if (!isSupabaseConfigured()) notFound();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/dang-nhap?next=/admin");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") notFound();
  return { supabase, user };
}
