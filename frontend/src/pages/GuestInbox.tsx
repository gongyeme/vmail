import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Cookies from "js-cookie";
import { useTranslation } from "react-i18next";

import { MailList } from "../components/MailList";
import {
  getEmails,
  getEmailById,
  getMailboxMeta,
  loginByPassword,
} from "../services/api";
import type { Email } from "../database_types";

/**
 * 独立只读收件箱入口：凭「邮箱地址 + 邮箱自设密码」登录，
 * 仅查看当前邮箱收到的邮件，不能注册、新建邮箱、发件或管理账号。
 * 不挂账号会话拦截，也不显示站点主导航。
 */
export function GuestInbox() {
  const { i18n } = useTranslation();
  const zh = i18n.language.startsWith("zh");
  const queryClient = useQueryClient();

  const [address, setAddress] = useState<string | undefined>(() =>
    Cookies.get("userMailbox"),
  );
  const [token, setToken] = useState<string>(
    () => Cookies.get("mailboxToken") || "",
  );
  const [addrInput, setAddrInput] = useState("");
  const [pwdInput, setPwdInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);

  const ready = Boolean(address && token);

  const {
    data: emails = [],
    isLoading,
    isFetching,
    refetch,
  } = useQuery<Email[], Error>({
    queryKey: ["guest-emails", address],
    queryFn: () => getEmails(address!, 50),
    enabled: ready,
    retry: false,
    refetchInterval: false,
  });

  const { data: meta } = useQuery({
    queryKey: ["guest-meta", address],
    queryFn: () => getMailboxMeta(address!),
    enabled: ready,
    refetchInterval: () =>
      document.visibilityState === "visible" ? 5000 : false,
    refetchOnWindowFocus: true,
    retry: false,
  });

  const signatureRef = useRef<string | null>(null);
  useEffect(() => {
    if (!meta) return;
    const sig = `${meta.latestEmailId}:${meta.latestEmailCreatedAt ?? ""}`;
    if (signatureRef.current === null) {
      signatureRef.current = sig;
      return;
    }
    if (signatureRef.current !== sig) {
      signatureRef.current = sig;
      queryClient.invalidateQueries({ queryKey: ["guest-emails", address] });
    }
  }, [meta, address, queryClient]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const a = addrInput.trim().toLowerCase();
    if (!a || !pwdInput) {
      setError(zh ? "请填写邮箱地址和密码" : "Enter mailbox address and password");
      return;
    }
    setBusy(true);
    try {
      const data = await loginByPassword(a, pwdInput);
      Cookies.set("userMailbox", data.address, { expires: 1 });
      if (data.mailboxToken) {
        Cookies.set("mailboxToken", data.mailboxToken, { expires: 1 });
      }
      if (data.expiresAt) {
        Cookies.set("emailExpiry", String(data.expiresAt), { expires: 1 });
      }
      setAddress(data.address);
      setToken(data.mailboxToken || "");
      setSelectedEmail(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : zh ? "登录失败" : "Login failed",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    Cookies.remove("userMailbox");
    Cookies.remove("mailboxToken");
    Cookies.remove("emailExpiry");
    setAddress(undefined);
    setToken("");
    setSelectedEmail(null);
    setPwdInput("");
    queryClient.clear();
  };

  const handleSelect = async (email: Email) => {
    try {
      setSelectedEmail(await getEmailById(email.id));
    } catch {
      /* 详情加载失败时保留列表 */
    }
  };

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#eef0fb] flex items-center justify-center px-6">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-2xl border border-cyan-100 bg-white/80 p-8 shadow-sm"
        >
          <img
            src="/logo.png"
            alt="邮啊邮"
            className="mb-6 h-12 w-12 rounded-xl"
          />
          <h1 className="text-2xl font-semibold text-[#1f1b3a]">
            {zh ? "邮箱收件箱" : "Mailbox inbox"}
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            {zh
              ? "凭邮箱地址和该邮箱的密码登录，仅可查看收到的邮件，不能注册或新建邮箱。"
              : "Sign in with the mailbox address and its password to read incoming mail only. No sign-up or mailbox creation."}
          </p>

          <input
            type="text"
            value={addrInput}
            onChange={(e) => setAddrInput(e.target.value)}
            placeholder={zh ? "邮箱地址" : "Mailbox address"}
            autoComplete="username"
            className="mt-5 w-full rounded-xl border border-cyan-100 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-cyan-500 text-[#1f1b3a]"
          />
          <input
            type="password"
            value={pwdInput}
            onChange={(e) => setPwdInput(e.target.value)}
            placeholder={zh ? "邮箱密码" : "Mailbox password"}
            autoComplete="current-password"
            className="mt-4 w-full rounded-xl border border-cyan-100 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-cyan-500 text-[#1f1b3a]"
          />

          {error && <p className="mt-4 text-sm text-rose-600">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="mt-6 w-full rounded-xl bg-cyan-600 py-2.5 font-medium text-white hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? (zh ? "请稍候…" : "Please wait…") : zh ? "登录" : "Sign in"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#eef0fb] px-4 py-6">
      <div className="mx-auto max-w-3xl flex flex-col gap-4">
        <header className="flex items-center gap-3 rounded-2xl border border-cyan-100 bg-white/70 px-4 py-3 shadow-sm">
          <div className="min-w-0">
            <p className="text-xs text-gray-500">{zh ? "当前邮箱" : "Mailbox"}</p>
            <p className="truncate font-semibold text-[#1f1b3a]">{address}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="ml-auto rounded-xl border border-cyan-100 bg-white px-4 py-2 text-sm text-cyan-600 hover:bg-slate-50"
          >
            {zh ? "退出" : "Sign out"}
          </button>
        </header>

        <MailList
          readOnly
          isAddressCreated
          emails={emails}
          isLoading={isLoading}
          isFetching={isFetching}
          onDelete={() => undefined}
          isDeleting={false}
          onRefresh={() => void refetch()}
          selectedIds={[]}
          setSelectedIds={() => undefined}
          onSelectEmail={handleSelect}
          showViewPasswordButton={false}
          onShowPassword={() => undefined}
          selectedEmail={selectedEmail}
          onCloseDetail={() => setSelectedEmail(null)}
          onExpand={() => undefined}
          canSendEmails={false}
          onOpenSender={() => undefined}
        />
      </div>
    </div>
  );
}
