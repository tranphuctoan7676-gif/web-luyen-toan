import { Suspense } from "react";
import { signIn, signInWithGoogle, signUp } from "./actions";

const MESSAGES: Record<string, string> = {
  "sai-thong-tin": "Email hoặc mật khẩu không đúng.",
  "dang-ky": "Không đăng ký được. Kiểm tra lại email, mật khẩu tối thiểu 6 ký tự.",
  google: "Không đăng nhập được bằng Google.",
  "kiem-tra-email": "Đã gửi email xác nhận. Mở email để kích hoạt tài khoản.",
};

const input = "w-full rounded border px-3 py-2";

export default function LoginPage({ searchParams }: PageProps<"/dang-nhap">) {
  return (
    <Suspense fallback={<p className="text-center text-slate-500">Đang tải...</p>}>
      <LoginForms searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginForms({ searchParams }: { searchParams: PageProps<"/dang-nhap">["searchParams"] }) {
  const sp = await searchParams;
  const code = (sp.loi ?? sp.tb) as string | undefined;
  const next = typeof sp.next === "string" ? sp.next : "";

  return (
    <div className="mx-auto max-w-md space-y-6">
      {code && MESSAGES[code] && (
        <p className="rounded bg-amber-50 p-3 text-sm text-amber-800">{MESSAGES[code]}</p>
      )}

      <form action={signIn} className="space-y-3 rounded border bg-white p-4">
        <h1 className="text-xl font-bold">Đăng nhập</h1>
        <input type="hidden" name="next" value={next} />
        <input name="email" type="email" required placeholder="Email" className={input} />
        <input name="password" type="password" required placeholder="Mật khẩu" className={input} />
        <button className="w-full rounded bg-indigo-600 py-2 text-white">Đăng nhập</button>
      </form>

      <form action={signInWithGoogle}>
        <button className="w-full rounded border bg-white py-2">Đăng nhập bằng Google</button>
      </form>

      <form action={signUp} className="space-y-3 rounded border bg-white p-4">
        <h2 className="text-xl font-bold">Tạo tài khoản</h2>
        <input name="full_name" required placeholder="Họ và tên" className={input} />
        <input name="email" type="email" required placeholder="Email" className={input} />
        <input name="password" type="password" required minLength={6} placeholder="Mật khẩu" className={input} />
        <select name="role" className={input} defaultValue="student">
          <option value="student">Tôi là học sinh</option>
          <option value="parent">Tôi là phụ huynh</option>
        </select>
        <select name="grade" className={input} defaultValue="7">
          <option value="7">Lớp 7</option>
          <option value="8">Lớp 8</option>
        </select>
        <button className="w-full rounded bg-slate-800 py-2 text-white">Đăng ký</button>
      </form>
    </div>
  );
}
