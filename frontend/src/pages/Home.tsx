import { useEffect, useState, useRef, useCallback } from "react";
import clsx from "clsx";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Turnstile } from "@marsidev/react-turnstile";
import { useTranslation } from "react-i18next";
import Cookies from "js-cookie";
// feat: 导入全局 toast
import { toast } from "react-hot-toast";

import { SiteStats } from "../components/SiteStats";
import { MailList } from "../components/MailList.tsx";
import { CopyButton } from "../components/CopyButton.tsx";
import RefreshIcon from "../components/icons/RefreshIcon.tsx";
import { Modal } from "../components/modal.tsx";
// feat: 导入 loginByPassword
import {
  getEmails,
  getEmailById,
  getMailboxMeta,
  deleteEmails,
  loginByPassword,
  refreshMailboxToken,
  verifyTurnstile,
} from "../services/api.ts";
import { useConfig } from "../hooks/useConfig.ts";
// feat: 导入加密函数


// feat: 导入密码模态框和相关 hook
import { usePasswordModal } from "../components/password.tsx";
import PasswordIcon from "../components/icons/Password.tsx";
import Close from "../components/icons/Close.tsx"; // 导入关闭图标

// refactor: 将导入从 'database' 包更改为本地的类型定义文件
import type { Email } from "../database_types.ts";
import { InfoModal } from "../components/InfoModal.tsx";
import { MailDetail } from "./MailDetail.tsx";
// feat: 导入倒计时组件
import { CountdownTimer } from "../components/CountdownTimer.tsx";
// feat: 导入发件弹窗
import { useSenderModal } from "../components/sender.tsx";
import { trackEvent } from "../lib/analytics.ts";
import { SEO_LOCALES, type SeoLocaleConfig } from "../../../shared/seo";

const defaultLocale = SEO_LOCALES.find((l) => l.i18nCode === "zh") ?? SEO_LOCALES[0];
export function Home({ locale = defaultLocale }: { locale?: SeoLocaleConfig }) {
  const config = useConfig();
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const zh = i18n.language.startsWith("zh");
  const zhPlaceholder = zh ? "自定义前缀（留空随机）" : "Custom prefix (random if empty)";

  // 状态管理
  const [address, setAddress] = useState<string | undefined>(() =>
    Cookies.get("userMailbox"),
  );
  const [mailboxToken, setMailboxToken] = useState<string>(
    () => Cookies.get("mailboxToken") || "",
  );
  useEffect(() => {
    if (address && !mailboxToken && config.upgradeNotice === 'signed-mailbox-tokens-v2') {
      Cookies.remove('userMailbox'); Cookies.remove('emailExpiry'); setAddress(undefined);
      toast(t('Mailbox security has been upgraded. Please create a new mailbox; legacy passwords no longer work.'), { duration: 10000 });
    }
  }, [address, mailboxToken, config.upgradeNotice, t]);
  // feat: 新增状态，用于存储邮箱过期时间戳
  const [expiryTimestamp, setExpiryTimestamp] = useState<number | undefined>(
    () => {
      const expiry = Cookies.get("emailExpiry");
      return expiry ? parseInt(expiry, 10) : undefined;
    },
  );
  const [turnstileToken, setTurnstileToken] = useState<string>("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null); // 新增状态，用于存储当前选中的邮件
  const [selectedDomain, setSelectedDomain] = useState<string>(
    config.emailDomain[0],
  ); // feat: 新增状态，用于存储当前选中的域名
  const [localPart, setLocalPart] = useState<string>(""); // 自定义邮箱前缀（可留空走随机）
  const [mailboxPassword, setMailboxPassword] = useState<string>(""); // 自设邮箱密码（可留空）
  const [showCreateModal, setShowCreateModal] = useState(false); // 新建邮箱弹窗
  const [creating, setCreating] = useState(false); // 建箱请求中
  const [mailboxHasPassword, setMailboxHasPassword] = useState(false); // 当前箱是否设过密码
  // 前端暂存的邮箱明文密码（仅本机 cookie，不落库；清缓存/换设备后清空）
  const [plainPassword, setPlainPassword] = useState<string>(
    () => Cookies.get("mailboxPlainPassword") ?? "",
  );
  const [autoCreated, setAutoCreated] = useState(false); // 进页面是否已自动分配过临时箱
  const [showEmailModal, setShowEmailModal] = useState(false); // feat: 新增状态，用于控制邮件详情模态框的显示
  const [showPromoModal, setShowPromoModal] = useState(false);

  // feat: 初始化密码模态框
  const { PasswordModal, setShowPasswordModal } = usePasswordModal();
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // feat: 初始化发件弹窗
  const { SenderModal, setShowSenderModal } = useSenderModal(
    address || "",
    mailboxToken,
  );
  const canSendEmails = Boolean(address && mailboxToken && config.sendChannel);

  // feat: 新增状态，用于跟踪当前邮箱地址是否曾经收到过邮件
  const [hasReceivedEmail, setHasReceivedEmail] = useState(false);

  // 使用 React Query 获取邮件列表
  const {
    data: emails = [],
    isLoading,
    isFetching,
    refetch,
    error: emailsError,
  } = useQuery<Email[], Error>({
    queryKey: ["emails", address],
    queryFn: () => getEmails(address!, 50),
    enabled: !!address && !!mailboxToken, // 只有在 address 存在时才执行查询
    refetchInterval: false,
    retry: false, // 失败后不自动重试
  });

  useEffect(() => {
    if (emailsError) {
      toast.error(`${t("Failed to get emails")}: ${emailsError.message}`, {
        duration: 5000,
      });
    }
  }, [emailsError, t]);

  const mailboxMetaSignatureRef = useRef<string | null>(null);

  const { data: mailboxMeta } = useQuery({
    queryKey: ["emails-meta", address],
    queryFn: () => getMailboxMeta(address!),
    enabled: !!address && !!mailboxToken,
    refetchInterval: () =>
      document.visibilityState === "visible" ? 5000 : false,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    retry: false,
  });

  useEffect(() => {
    if (!mailboxMeta) {
      return;
    }

    const signature = `${mailboxMeta.latestEmailId}:${mailboxMeta.latestEmailCreatedAt ?? ""}`;
    if (mailboxMetaSignatureRef.current === null) {
      mailboxMetaSignatureRef.current = signature;
      return;
    }

    if (mailboxMetaSignatureRef.current !== signature) {
      mailboxMetaSignatureRef.current = signature;
      queryClient.invalidateQueries({ queryKey: ["emails", address] });
    }
  }, [address, mailboxMeta, queryClient]);

  // feat: 将密码提示封装成一个函数，并用 useCallback 包裹以优化性能。
  // refactor: 移除自定义的 toast.custom, 使用全局 toast
  const showPasswordToast = useCallback(
    (password: string) => {
      toast(
        (toastInstance) => (
          // 优化：为弹窗添加独立的标题栏和关闭按钮，并调整整体样式
          <div className="w-full max-w-lg p-4 bg-white text-[#1f1b3a] rounded-2xl shadow-lg border border-slate-200">
            {/* 标题栏：包含图标、标题和关闭按钮 */}
            <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <PasswordIcon className="h-6 w-6 text-cyan-600" />
                <h3 className="text-lg font-semibold">{t("View password")}</h3>
              </div>
              <button
                onClick={() => toast.dismiss(toastInstance.id)}
                className="p-1 rounded-full text-gray-500 hover:bg-slate-100 hover:text-[#1f1b3a] focus:outline-none focus:ring-2 focus:ring-cyan-500"
                aria-label="关闭">
                <Close className="h-5 w-5" />
              </button>
            </div>

            {/* 内容区域 */}
            <div>
              <p className="text-sm text-gray-600">
                {t("Save your password and continue using this email in 1 day")}
              </p>
              <div className="mt-2 flex items-center text-sm bg-slate-100 px-2 py-1 rounded">
                <span className="flex-1 font-mono break-all text-gray-800">
                  {password}
                </span>
                <CopyButton text={password} className="p-1" />
              </div>
              <p className="mt-3 text-xs text-amber-600">
                {t(
                  "Remember your password, otherwise your email will expire and cannot be retrieved",
                )}
              </p>
            </div>
          </div>
        ),
        {
          id: "password-notification", // 防止重复通知
          duration: 5000, // 5秒后自动关闭
          position: "top-center",
          // 优化：移除默认样式，让自定义组件完全控制外观
          style: {
            background: "transparent",
            border: "none",
            padding: 0,
            boxShadow: "none",
          },
        },
      );
    },
    [t],
  );

  // feat(fix): 使用useEffect来检测新邮件、显示密码通知，并控制”查看密码”按钮的可见性
  const prevEmailsLength = useRef(emails.length);
  useEffect(() => {
    // 修复：只要邮件列表不为空，就确保 hasReceivedEmail 状态为 true。
    // 这修复了从其他页面导航回来时，因组件重新挂载导致状态重置、图标不显示的问题。
    if (emails.length > 0 && !hasReceivedEmail) {
      setHasReceivedEmail(true);
      trackEvent("email_received", { count: emails.length, locale: locale.i18nCode });
    }

    // 当用户停止使用邮箱时（地址被清除），重置状态并关闭通知
    if (!address) {
      setHasReceivedEmail(false);
      // feat: 清除过期时间戳状态
      setExpiryTimestamp(undefined);
      toast.dismiss("password-notification");
    } else {
      // feat: 当地址存在时，尝试读取过期时间 cookie
      const expiry = Cookies.get("emailExpiry");
      if (expiry && !expiryTimestamp) {
        setExpiryTimestamp(parseInt(expiry, 10));
      }
    }

    prevEmailsLength.current = emails.length;
    // }, [emails, address, hasReceivedEmail]); // 依赖项包含 emails, address 和 hasReceivedEmail 以响应所有相关变化
    // feat: 添加 expiryTimestamp 到依赖项
  }, [emails, address, hasReceivedEmail, expiryTimestamp, locale.i18nCode]);

  // 创建新邮箱地址的处理函数
  const handleCreateAddress = async (opts?: { closeModal?: boolean }) => {
    const requireTurnstile = config.turnstileEnabled;

    if (requireTurnstile && !turnstileToken) {
      toast.error(t("No captcha response"));
      return;
    }

    setCreating(true);
    try {
      const authorization = await verifyTurnstile(
        selectedDomain,
        requireTurnstile ? turnstileToken : undefined,
        localPart.trim(),
        mailboxPassword || undefined,
      );
      const mailbox = authorization.mailbox;
      // 过期时间以后端返回为准（公共临时箱 48 小时，自留箱 30 天）
      const now = Date.now();
      const expires = authorization.expiresAt ?? now + 48 * 60 * 60 * 1000;
      Cookies.set("userMailbox", mailbox, { expires: 1 }); // cookie 有效期1天
      Cookies.set("emailExpiry", expires.toString(), { expires: 1 }); // 存储过期时间戳
      if (authorization.mailboxToken) {
        Cookies.set("mailboxToken", authorization.mailboxToken, { expires: 1 });
      } else {
        Cookies.remove("mailboxToken");
      }
      setAddress(mailbox);
      setMailboxToken(authorization.mailboxToken || "");
      setExpiryTimestamp(expires); // 更新状态
      setHasReceivedEmail(false); // 重置接收邮件状态
      setMailboxHasPassword(!!mailboxPassword);
      if (mailboxPassword) {
        Cookies.set("mailboxPlainPassword", mailboxPassword, { expires: 1 });
        setPlainPassword(mailboxPassword);
      } else {
        Cookies.remove("mailboxPlainPassword");
        setPlainPassword("");
      }
      setMailboxPassword(""); // 清空密码框，避免留存
      setLocalPart("");
      trackEvent("mailbox_created", { domain: selectedDomain, locale: locale.i18nCode });
      if (opts?.closeModal) setShowCreateModal(false);
      toast.success(
        mailboxPassword
          ? t("Email created successfully. Your mailbox password has been saved.")
          : t("Email created successfully"),
      );
    } catch (error: any) {
      const code = error?.code || "";
      const reasonMap: Record<string, string> = {
        MAILBOX_TAKEN: t("This prefix is already in use, pick another one."),
        PENDING_APPROVAL: t("Account pending approval, contact admin."),
        UNAUTHORIZED: t("Please sign in again."),
        ACCOUNT_BANNED: t("Account is banned."),
        QUOTA_EXCEEDED: t("Daily mailbox creation limit reached."),
        MAILBOX_LIMIT: t("Daily mailbox creation limit reached."),
      };
      const reason =
        reasonMap[code] || error?.message || t("Failed to verify captcha");
      toast.error(reason);
      console.error("Create mailbox failed:", code, error);
    } finally {
      setCreating(false);
    }
  };

  // 进页面若无邮箱，自动分配一个 6 位随机临时箱（有人机验证时不自动建）
  useEffect(() => {
    if (address || autoCreated || !config) return;
    if (config.turnstileEnabled) return;
    setAutoCreated(true);
    void handleCreateAddress();
  }, [address, autoCreated, config]);

  // 停止使用当前邮箱地址
  const handleStopAddress = () => {
    Cookies.remove("userMailbox");
    Cookies.remove("mailboxToken");
    // feat: 移除过期时间 cookie
    Cookies.remove("emailExpiry");
    Cookies.remove("mailboxPlainPassword");
    setPlainPassword("");
    setAddress(undefined);
    setMailboxToken("");
    mailboxMetaSignatureRef.current = null;
    setHasReceivedEmail(false); // 重置状态
    setSelectedEmail(null); // 清除选中的邮件
    setExpiryTimestamp(undefined); // 清除过期时间状态
    setMailboxHasPassword(false); // 重置密码标记
    queryClient.invalidateQueries({ queryKey: ["emails"] }); // 清理缓存
  };

  // 更换为新的随机邮箱：销毁当前箱后重新随机创建一个
  const handleRefreshMailbox = async () => {
    if (creating) return;
    Cookies.remove("userMailbox");
    Cookies.remove("mailboxToken");
    Cookies.remove("emailExpiry");
    Cookies.remove("mailboxPlainPassword");
    setPlainPassword("");
    setAddress(undefined);
    setMailboxToken("");
    setExpiryTimestamp(undefined);
    setSelectedEmail(null);
    setHasReceivedEmail(false);
    setMailboxHasPassword(false);
    setLocalPart("");
    setMailboxPassword("");
    queryClient.invalidateQueries({ queryKey: ["emails"] });
    await handleCreateAddress();
  };

  // feat: 手动刷新邮件
  const handleRefresh = () => {
    refetch();
    toast.success(t("Mailbox refreshed"));
  };

  // 修改：将延长邮箱有效期改为重置邮箱有效期
  const handleResetExpiry = useCallback(async () => {
    let refreshedExpiry: number | undefined;
    if (mailboxToken) {
      try {
        const refreshed = await refreshMailboxToken(mailboxToken);
        Cookies.set("mailboxToken", refreshed.mailboxToken, { expires: 1 });
        setMailboxToken(refreshed.mailboxToken);
        refreshedExpiry = refreshed.expiresAt;
      } catch {
        toast.error(t("SEND_UNAUTHORIZED"));
        return;
      }
    }

    // 过期时间以后端返回为准（公共临时箱 48 小时，自留箱 30 天）
    const newExpiry = refreshedExpiry ?? Date.now() + 48 * 60 * 60 * 1000;
    Cookies.set("emailExpiry", newExpiry.toString(), { expires: 1 });
    setExpiryTimestamp(newExpiry); // 更新状态
    toast.success(t("Validity reset successfully"));
  }, [mailboxToken, t]);

  // 删除邮件的 useMutation hook
  const deleteMutation = useMutation({
    mutationFn: (ids: string[]) => deleteEmails(ids),
    onSuccess: () => {
      toast.success(t("Emails deleted successfully")); // feat: 使用全局 toast 提示
      setSelectedIds([]); // 清空选择
      if (selectedEmail && selectedIds.includes(selectedEmail.id)) {
        setSelectedEmail(null); // 如果删除的邮件是被选中的，则清除
      }
      queryClient.invalidateQueries({ queryKey: ["emails", address] }); // 刷新列表
    },
    onError: () => {
      toast.error(t("Failed to delete emails")); // feat: 使用全局 toast 提示
    },
  });

  // 定义 handleDeleteEmails 函数
  const handleDeleteEmails = (ids: string[]) => {
    if (ids.length === 0) {
      toast.error(t("Please select emails to delete"));
      return;
    }
    deleteMutation.mutate(ids);
  };

  // feat: 处理密码登录的函数
  // fix: 移除登录时的 turnstile token 校验逻辑
  const handleLogin = async (address: string, password: string) => {
    setIsLoggingIn(true);
    try {
      // 地址 + 自设密码登录
      const data = await loginByPassword(address, password);
      // feat: 登录成功后也设置过期时间戳
      const now = Date.now();
      const expires = data.expiresAt ?? now + 30 * 24 * 60 * 60 * 1000;
      Cookies.set("userMailbox", data.address, { expires: 1 });
      Cookies.set("emailExpiry", expires.toString(), { expires: 1 });
      if (data.mailboxToken) {
        Cookies.set("mailboxToken", data.mailboxToken, { expires: 1 });
      } else {
        Cookies.remove("mailboxToken");
      }
      setAddress(data.address);
      setMailboxToken(data.mailboxToken || "");
      setExpiryTimestamp(expires); // 更新状态
      setMailboxHasPassword(true); // 凭密码登录，当前箱为密码保护箱
      Cookies.set("mailboxPlainPassword", password, { expires: 1 });
      setPlainPassword(password);
      setShowPasswordModal(false); // 关闭模态框
      trackEvent("mailbox_recovered", { locale: locale.i18nCode });
      toast.success(t("Login successful"));
    } catch (error: any) {
      // fix: 使用 i18n 翻译错误信息
      toast.error(`${t("Login failed")}: ${t(error.message)}`);
    } finally {
      setIsLoggingIn(false);
    }
  };

  // feat: 获取密码（优先前端暂存的明文；无暂存时回退签名令牌）
  const getPassword = () => plainPassword || mailboxToken;
  const handleSelectEmail = async (email: Email) => {
    try { setSelectedEmail(await getEmailById(email.id)); }
    catch { toast.error(t("Failed to get emails")); }
  };

  // 新增：关闭邮件详情
  const handleCloseDetail = () => {
    setSelectedEmail(null);
  };

  // feat: 新增处理函数，用于在模态框中显示邮件
  const handleExpandEmail = () => {
    setShowEmailModal(true);
  };

  return (
    <>
    <div className="home-workspace">
      <PasswordModal onLogin={handleLogin} isLoggingIn={isLoggingIn} />
      <SenderModal />
      {selectedEmail && (
        <InfoModal
          showModal={showEmailModal}
          setShowModal={setShowEmailModal}
          title={t("Email Detail")}>
          <MailDetail
            email={selectedEmail}
            onClose={() => setShowEmailModal(false)}
          />
        </InfoModal>
      )}
      {config.showAff && showPromoModal && (
        <InfoModal
          showModal={showPromoModal}
          setShowModal={setShowPromoModal}
          title="🎉 邮啊邮 & Nbility 联动福利">
          <div className="space-y-4 text-gray-200">
            {/* 主标题 */}
            <div className="text-center">
              <p className="text-base font-semibold text-cyan-400 mb-1">
                注册即送 Claude Code、Codex 免费额度
              </p>
              <p className="text-xs text-gray-400">
                一站式 AI 编程助手中转平台
              </p>
            </div>

            {/* 核心功能 - 简化版 */}
            <div className="bg-slate-700/50 rounded-lg p-3 space-y-2">
              <h3 className="text-xs font-semibold text-white flex items-center gap-1.5">
                <span className="text-cyan-400">✨</span> 核心优势
              </h3>
              <ul className="space-y-1.5 text-xs">
                <li className="flex items-start gap-1.5">
                  <span className="text-green-400 mt-0.5">✓</span>
                  <span>注册即用，快速接入 AI Coding 工作流</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-green-400 mt-0.5">✓</span>
                  <span>两种付费模式，按次、按量计费灵活选择</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-green-400 mt-0.5">✓</span>
                  <span>支持 Claude、Codex 等多模型灵活切换</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-green-400 mt-0.5">✓</span>
                  <span>兼容 Claude Code、Cursor、RooCode 等 8+ 工具</span>
                </li>
              </ul>
            </div>

            {/* Terminal 样式代码展示 - 紧凑版 */}
            <div className="bg-gray-900 rounded-lg overflow-hidden border border-gray-700 shadow-lg">
              {/* Terminal 标题栏 */}
              <div className="bg-gray-800 px-3 py-1.5 flex items-center gap-2 border-b border-gray-700">
                <div className="flex gap-1">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-500"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500"></div>
                </div>
                <span className="text-[10px] text-gray-400 ml-1">
                  TERMINAL — zsh
                </span>
              </div>
              {/* Terminal 内容 */}
              <div className="p-3 font-mono text-xs space-y-1">
                <div className="text-gray-500"># 配置 Claude</div>
                <div>
                  <span className="text-purple-400">export</span>{" "}
                  <span className="text-cyan-400">ANTHROPIC_BASE_URL</span>
                  <span className="text-white">=</span>
                  <span className="text-green-400">
                    "https://api.nbility.ai"
                  </span>
                </div>
                <div>
                  <span className="text-purple-400">export</span>{" "}
                  <span className="text-cyan-400">ANTHROPIC_API_KEY</span>
                  <span className="text-white">=</span>
                  <span className="text-green-400">"sk-..."</span>
                </div>
                <div className="text-gray-500 pt-1"># 开始编码</div>
                <div>
                  <span className="text-green-400">$</span>{" "}
                  <span className="text-white">claude</span>
                </div>
              </div>
            </div>

            {/* CTA 按钮 - 更紧凑 */}
            <div className="pt-1">
              <a
                href="https://nbility.ai/auth/register?aff=Dptp"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent("promo_clicked", { partner: "nbility" })}
                className="block w-full text-center rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 font-bold text-white shadow-lg shadow-cyan-500/50 hover:shadow-cyan-500/70 hover:scale-[1.02] transition-all duration-200">
                🚀 立即注册领取免费额度
              </a>
              <p className="text-[10px] text-center text-gray-500 mt-2">
                通过 邮啊邮 专属邀请链接注册，享受额外优惠
              </p>
            </div>
          </div>
        </InfoModal>
      )}
      <div className="home-main">
        {/* 标题区 */}
        <header className="hero">
          <h1 className="hero-title">
            {t("Free temp email, password-protected disposable inbox.")}
          </h1>
          <p className="hero-sub">{t("Email infrastructure built for receiving mail.")}</p>
          {config.showAff && locale.i18nCode.startsWith("zh") && (
            <button
              type="button"
              onClick={() => {
                trackEvent("promo_opened", { partner: "nbility" });
                setShowPromoModal(true);
              }}
              className="mt-3 text-sm text-cyan-500 hover:text-cyan-400 transition-colors underline underline-offset-4 decoration-cyan-500/60">
              邮啊邮 & Nbility 联动注册送 Claude Code、Codex 免费额度
            </button>
          )}
        </header>

        {/* 邮箱地址 / 密码卡片 */}
        <section className="mailbox-card">
          <span className="mailbox-badge">{t("Public inbox")}</span>
          <div className="mb-row">
            <label className="mb-label">{t("Email address")}</label>
            <div className="mb-field">
              <span className="mb-value">{address || "···"}</span>
              <button
                type="button"
                className="p-1 rounded-md ml-auto focus:outline-none focus-visible:outline-none"
                onClick={handleRefreshMailbox}
                title={t("New random mailbox")}
                aria-label={t("New random mailbox")}
              >
                <RefreshIcon
                  className={clsx("h-5 w-5 text-gray-400", creating && "animate-spin")}
                />
              </button>
              <CopyButton
                text={address || ""}
                className="p-1 rounded-md"
                onCopy={() =>
                  trackEvent("mailbox_copied", { locale: locale.i18nCode })
                }
              />
              <button
                type="button"
                className="mb-btn primary"
                onClick={() => setShowCreateModal(true)}
              >
                ＋ {t("New mailbox")}
              </button>
            </div>
          </div>
          <div className="mb-row">
            <label className="mb-label">{t("Password")}</label>
            <div className="mb-field">
              <span className="mb-value muted break-all">
                {address
                  ? mailboxHasPassword
                    ? plainPassword || "••••"
                    : t("Public inbox, no password")
                  : "···"}
              </span>
              {plainPassword && (
                <CopyButton text={plainPassword} className="p-1 rounded-md" />
              )}
              <button
                type="button"
                className="mb-btn ghost ml-auto"
                onClick={() => setShowPasswordModal(true)}
              >
                ↗ {t("Sign in to another mailbox")}
              </button>
            </div>
          </div>
          {expiryTimestamp && (
            <div className="mb-foot">
              <CountdownTimer
                expiryTimestamp={expiryTimestamp}
                onReset={handleResetExpiry}
              />
            </div>
          )}
        </section>

        {/* 状态徽章 */}
        <div className="status-row">
          <span className="status-live">
            <i className="status-dot" />
            {t("Receiving in real time")}
          </span>
          <span className="status-storage">{t("Storage")} 0.1 / 10.0 MB</span>
        </div>

        {address && (
          <div className="stop-row">
            <button
              type="button"
              className="mb-btn ghost danger"
              onClick={handleStopAddress}
            >
              {t("Stop")}
            </button>
          </div>
        )}
      </div>

      {/* 创建新邮箱弹窗 */}
      <Modal showModal={showCreateModal} setShowModal={setShowCreateModal}>
        <div className="create-modal">
          <button
            type="button"
            className="create-modal-close"
            onClick={() => setShowCreateModal(false)}
            aria-label="关闭"
          >
            <Close className="size-5" />
          </button>
          <h3 className="create-modal-title">{t("Create new mailbox")}</h3>
          <p className="create-modal-sub">
            {t("Leave the username empty for a random one.")}
          </p>
          <div className="create-field">
            <label className="create-label">{t("Username")}</label>
            <div className="create-prefix">
              <input
                type="text"
                value={localPart}
                onChange={(e) => setLocalPart(e.target.value)}
                placeholder={zhPlaceholder}
                maxLength={32}
                className="create-input"
              />
              <select
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value)}
                className="create-domain"
              >
                {config.emailDomain.map((domain) => (
                  <option key={domain} value={domain}>
                    @{domain}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="create-field">
            <label className="create-label">{t("Password")}</label>
            <input
              type="text"
              value={mailboxPassword}
              onChange={(e) => setMailboxPassword(e.target.value)}
              placeholder={
                zh ? "设置密码（留空则不设密码）" : "Set a password (leave empty for none)"
              }
              maxLength={128}
              autoComplete="new-password"
              className="create-input"
            />
            <p className="create-hint">
              {zh
                ? "下次凭「邮箱地址 + 密码」进入；请妥善记住。创建后会替换当前邮箱。"
                : "Sign back in later with the mailbox address and password. Keep it safe. This replaces the current mailbox."}
            </p>
          </div>
          {config.turnstileEnabled && (
            <div className="create-field">
              <div className="create-label">{t("Validater")}</div>
              <div className="[&_iframe]:!w-full h-[65px] max-w-full">
                <Turnstile
                  className="w-full"
                  siteKey={config.turnstileKey}
                  onSuccess={setTurnstileToken}
                  options={{ theme: "light", size: "flexible" }}
                />
              </div>
            </div>
          )}
          <div className="create-actions">
            <button
              type="button"
              className="mb-btn ghost"
              onClick={() => setShowCreateModal(false)}
            >
              {t("Cancel")}
            </button>
            <button
              type="button"
              className="mb-btn primary"
              disabled={creating || (config.turnstileEnabled && !turnstileToken)}
              onClick={() => handleCreateAddress({ closeModal: true })}
            >
              {creating ? t("Creating...") : t("Create")}
            </button>
          </div>
        </div>
      </Modal>

      {/* 右侧邮件列表或邮件详情 */}
      {/* refactor: 始终渲染 MailList，并通过 selectedEmail prop 控制其内部显示逻辑 */}
      <div className="home-inbox">
        <MailList
          isAddressCreated={!!address}
          emails={emails}
          isLoading={isLoading}
          isFetching={isFetching}
          onDelete={handleDeleteEmails}
          isDeleting={deleteMutation.isPending}
          onRefresh={handleRefresh} // feat: 传递新的刷新函数
          selectedIds={selectedIds}
          setSelectedIds={setSelectedIds}
          onSelectEmail={handleSelectEmail} // 传递选择邮件的函数
          // feat: 传递新状态和回调函数
          showViewPasswordButton={false}
          onShowPassword={() => {
            const password = getPassword();
            if (password) {
              showPasswordToast(password);
            }
          }}
          // feat: 传递当前选中的邮件和关闭详情页的回调
          selectedEmail={selectedEmail}
          onCloseDetail={handleCloseDetail}
          onExpand={handleExpandEmail} // feat: 传递展开邮件的回调
          canSendEmails={canSendEmails}
          onOpenSender={() => setShowSenderModal(true)} // 打开发件弹窗
        />
      </div>
      <div className="home-statistics"><SiteStats /></div>
    </div>
    </>
  );
}
