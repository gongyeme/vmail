import { useState } from "react";
import { useTranslation } from "react-i18next";
import { signInUsername, signUpUsername, getAccountSession } from "../services/api";

interface AuthPageProps {
  onSuccess: () => void;
}

type Mode = "signIn" | "signUp";

export function AuthPage({ onSuccess }: AuthPageProps) {
  const { i18n } = useTranslation();
  const zh = i18n.language.startsWith("zh");
  const [mode, setMode] = useState<Mode>("signIn");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const switchMode = (next: Mode) => {
    setMode(next);
    setError("");
    setNotice("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    if (!username.trim() || !password.trim()) {
      setError(zh ? "请填写用户名和密码" : "Username and password are required");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signUp") {
        await signUpUsername(username.trim().toLowerCase(), password, name.trim() || username.trim());
        // 未在白名单内的账号需管理员批准；此处会话不会签发成功。
        setNotice(
          zh
            ? "注册成功，等待管理员批准后即可使用。"
            : "Registered. Please wait for administrator approval.",
        );
      } else {
        await signInUsername(username.trim().toLowerCase(), password);
        const session = await getAccountSession();
        if (session) {
          onSuccess();
        } else {
          setNotice(
            zh
              ? "账号尚未获得批准，请联系管理员。"
              : "Your account is pending approval. Please contact the administrator.",
          );
        }
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || "";
      const reasonMap: Record<string, string> = {
        INVALID_USERNAME_OR_PASSWORD: zh
          ? "用户名或密码错误"
          : "Invalid username or password",
        PENDING_APPROVAL: zh
          ? "账号尚未获得批准，请联系管理员。"
          : "Your account is pending approval.",
        ACCOUNT_BANNED: zh ? "账号已被封禁。" : "Account is banned.",
        FORBIDDEN: zh ? "账号无权登录或尚未批准。" : "Forbidden.",
      };
      const fallback = err instanceof Error ? err.message : zh ? "操作失败" : "Failed";
      setError(reasonMap[code] || fallback);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#eef0fb] flex items-center justify-center px-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-cyan-100 bg-white/80 p-8 shadow-sm"
      >
        <img
          src="/logo.png"
          alt="邮啊邮"
          className="mb-6 h-12 w-12 rounded-xl"
        />
        <h1 className="text-2xl font-semibold text-[#1f1b3a]">
          {mode === "signIn" ? (zh ? "登录" : "Sign in") : zh ? "注册" : "Sign up"}
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          {zh
            ? "本站为私有服务，需登录并经管理员批准后方可使用。"
            : "This is a private service. Sign in and get approved to continue."}
        </p>

        {mode === "signUp" && (
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={zh ? "昵称" : "Name"}
            autoComplete="nickname"
            className="mt-5 w-full rounded-xl border border-cyan-100 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-cyan-500 text-[#1f1b3a]"
          />
        )}
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder={zh ? "用户名" : "Username"}
          autoComplete="username"
          className="mt-4 w-full rounded-xl border border-cyan-100 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-cyan-500 text-[#1f1b3a]"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={zh ? "密码" : "Password"}
          autoComplete={mode === "signIn" ? "current-password" : "new-password"}
          className="mt-4 w-full rounded-xl border border-cyan-100 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-cyan-500 text-[#1f1b3a]"
        />

        {error && <p className="mt-4 text-sm text-rose-600">{error}</p>}
        {notice && <p className="mt-4 text-sm text-amber-600">{notice}</p>}

        <button
          type="submit"
          disabled={busy}
          className="mt-6 w-full rounded-xl bg-cyan-600 py-2.5 font-medium text-white hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy
            ? zh
              ? "请稍候…"
              : "Please wait…"
            : mode === "signIn"
              ? zh
                ? "登录"
                : "Sign in"
              : zh
                ? "注册"
                : "Sign up"}
        </button>

        <button
          type="button"
          onClick={() => switchMode(mode === "signIn" ? "signUp" : "signIn")}
          className="mt-4 w-full text-center text-sm text-cyan-600 hover:underline"
        >
          {mode === "signIn"
            ? zh
              ? "没有账号？去注册"
              : "No account? Sign up"
            : zh
              ? "已有账号？去登录"
              : "Have an account? Sign in"}
        </button>
      </form>
    </div>
  );
}
