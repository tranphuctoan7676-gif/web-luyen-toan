import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { signOut } from "../dang-nhap/actions";

export default function AccountPage() {
  return (
    <Suspense fallback={<p className="text-slate-500">Đang tải...</p>}>
      <Account />
    </Suspense>
  );
}

async function Account() {
  if (!isSupabaseConfigured()) {
    return <p>Chưa cấu hình Supabase. Xem hướng dẫn trong README.</p>;
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/dang-nhap?next=/tai-khoan");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, grade")
    .eq("id", user.id)
    .single();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Xin chào {profile?.full_name || user.email}</h1>
      <p>
        Vai trò: {profile?.role === "parent" ? "Phụ huynh" : "Học sinh"}
        {profile?.grade ? ` · Lớp ${profile.grade}` : ""}
      </p>
      <form action={signOut}>
        <button className="rounded border px-4 py-2">Đăng xuất</button>
      </form>
    </div>
  );
}
