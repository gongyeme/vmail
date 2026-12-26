import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";
import { useEffect, useState, lazy, Suspense } from "react";
import {
  BrowserRouter,
  Route,
  Routes,
  Navigate,
  useLocation,
} from "react-router-dom";
import { Home } from "./pages/Home.tsx";
const DashboardLayout = lazy(() =>
  import("./dashboard/DashboardLayout").then((m) => ({
    default: m.DashboardLayout,
  })),
);
const OverviewPage = lazy(() =>
  import("./dashboard/Pages").then((m) => ({ default: m.OverviewPage })),
);
const AccountPage = lazy(() =>
  import("./dashboard/Pages").then((m) => ({ default: m.AccountPage })),
);
const MailboxesPage = lazy(() =>
  import("./dashboard/Pages").then((m) => ({ default: m.MailboxesPage })),
);
const MessagesPage = lazy(() =>
  import("./dashboard/Pages").then((m) => ({ default: m.MessagesPage })),
);
const MessagePage = lazy(() =>
  import("./dashboard/Pages").then((m) => ({ default: m.MessagePage })),
);
const AdminSettingsPage = lazy(() =>
  import("./dashboard/AdminSettingsPage").then((m) => ({
    default: m.AdminSettingsPage,
  })),
);
const AdminOverviewPage = lazy(() =>
  import("./dashboard/AdminOverviewPage").then((m) => ({
    default: m.AdminOverviewPage,
  })),
);
const OutboundPage = lazy(() =>
  import("./dashboard/OutboundPage").then((m) => ({ default: m.OutboundPage })),
);
const AdminLogsPage = lazy(() =>
  import("./dashboard/AdminLogsPage").then((m) => ({
    default: m.AdminLogsPage,
  })),
);
const AdminMailboxHistoryPage = lazy(() =>
  import("./dashboard/AdminMailboxHistoryPage").then((m) => ({
    default: m.AdminMailboxHistoryPage,
  })),
);
const ApiKeys = lazy(() =>
  import("./pages/ApiKeys").then((m) => ({ default: m.ApiKeys })),
);
const Admin = lazy(() =>
  import("./pages/Admin").then((m) => ({ default: m.Admin })),
);
const GuestInbox = lazy(() =>
  import("./pages/GuestInbox").then((m) => ({ default: m.GuestInbox })),
);
import { ApiDocs } from "./pages/ApiDocs.tsx";
import { About } from "./pages/About.tsx";
import { Privacy } from "./pages/Privacy.tsx";
import { Terms } from "./pages/Terms.tsx";
import { StaticPageShell } from "./pages/StaticPageShell.tsx";
import { FeatureLanding } from "./pages/FeatureLanding.tsx";
import { NotFound } from "./pages/NotFound.tsx";
import { ConfigContext, AppConfig } from "./hooks/useConfig.ts";
import { getUnlockStatus, unlockSite, getAccountSession } from "./services/api.ts";
import { SiteUnlock } from "./components/SiteUnlock.tsx";
import { AuthPage } from "./components/AuthPage.tsx";
import { Layout } from "./Layout.tsx";
import { FEATURE_LANDINGS, SEO_LOCALES } from "../../shared/seo";

// 私有部署：首页固定使用简体中文 SEO 文案
const zhHomeLocale =
  SEO_LOCALES.find((l) => l.i18nCode === "zh") ?? SEO_LOCALES[0];
import { useSeoHead } from "./hooks/useSeoHead.ts";

declare global {
  interface Window {
    __VMAIL_CONFIG__?: AppConfig;
  }
}

// 创建一个新的 QueryClient 实例，用于TanStack Query的数据缓存和管理
const queryClient = new QueryClient();

function RouteHeadSync() {
  const { pathname } = useLocation();
  useSeoHead(pathname);
  return null;
}

function App() {
  // AppConfig 状态，可以为 AppConfig 类型或 null
  const [config, setConfig] = useState<AppConfig | null>(() =>
    typeof window !== "undefined" && window.__VMAIL_CONFIG__
      ? window.__VMAIL_CONFIG__
      : null,
  );
  const [isUnlocked, setIsUnlocked] = useState(() =>
    typeof window !== "undefined" && window.__VMAIL_CONFIG__
      ? !window.__VMAIL_CONFIG__.sitePasswordEnabled
      : false,
  );
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [isUnlocking, setIsUnlocking] = useState(false);
  // 账号会话：loading / authed / anon。私有站点必须登录后才能进入。
  const [sessionState, setSessionState] = useState<"loading" | "authed" | "anon">("loading");
  const [sessionVersion, setSessionVersion] = useState(0);
  const [configError, setConfigError] = useState(false);

  useEffect(() => {
    if (config) return;
    let ctrl: AbortController | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;
    let cancelled = false;
    // 组件挂载后，从后端 /config 接口获取前端配置；超时中止并重试一次，避免网络抖动时永久转圈。
    const load = async () => {
      ctrl = new AbortController();
      const hardTimer = setTimeout(() => ctrl!.abort(), 8000);
      try {
        const res = await axios.get<AppConfig>("/config", { signal: ctrl.signal });
        if (!cancelled) {
          setConfig(res.data);
          setConfigError(false);
        }
      } catch {
        if (cancelled) return;
        if (attempts < 1) {
          attempts += 1;
          retryTimer = setTimeout(load, 1500);
        } else {
          setConfigError(true);
        }
      } finally {
        clearTimeout(hardTimer);
      }
    };
    load();
    return () => {
      cancelled = true;
      ctrl?.abort();
      clearTimeout(retryTimer);
    };
  }, [config]);

  useEffect(() => {
    if (!config) {
      return;
    }

    if (!config.sitePasswordEnabled) {
      setIsUnlocked(true);
      return;
    }

    getUnlockStatus()
      .then((status) => {
        setIsUnlocked(status.unlocked || !status.sitePasswordEnabled);
      })
      .catch(() => {
        setIsUnlocked(false);
      });
  }, [config]);

  useEffect(() => {
    if (!config) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    getAccountSession(ctrl.signal)
      .then((session) => setSessionState(session ? "authed" : "anon"))
      .catch(() => setSessionState("anon"))
      .finally(() => clearTimeout(timer));
    return () => {
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [config, sessionVersion]);

  const handleUnlock = async (password: string) => {
    setIsUnlocking(true);
    setUnlockError(null);
    try {
      await unlockSite(password);
      setIsUnlocked(true);
    } catch (err: any) {
      setUnlockError(err?.message || "Invalid password");
    } finally {
      setIsUnlocking(false);
    }
  };

  // 在配置加载完成前，显示加载中状态；超时失败后给出刷新入口，避免白屏卡死。
  if (!config) {
    return (
      <div className="bg-[#eef0fb] text-[#475569] w-screen h-screen flex flex-col items-center justify-center gap-4 px-6">
        {configError ? (
          <>
            <p className="text-center">加载缓慢，请检查网络后刷新页面重试。</p>
            <button
              onClick={() => window.location.reload()}
              className="rounded-md bg-cyan-600 px-5 py-2 text-white hover:opacity-90"
            >
              刷新页面
            </button>
          </>
        ) : (
          "Loading..."
        )}
      </div>
    );
  }

  if (config.setupRequired) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#eef0fb] p-6 text-[#1f1b3a]">
        <div className="max-w-lg rounded-xl border border-amber-200 bg-white p-8">
          <h1 className="mb-4 text-xl font-semibold">
            邮啊邮需要完成升级配置
          </h1>
          <p className="mb-3 text-sm leading-7 text-gray-600">
            The site operator needs to configure MAILBOX_TOKEN_SECRET.
            站点管理员需要配置邮箱签名密钥才能启用邮箱服务。
          </p>
          <a
            className="text-sm text-cyan-600 underline"
            href="https://github.com/oiov/vmail/blob/main/docs/UPGRADE.md"
          >
            Upgrade instructions / 升级指南
          </a>
        </div>
      </div>
    );
  }
  // 独立只读收件箱入口：不要求站点账号会话，也不经过站点解锁门。
  // 命中访客专用域名（按 Host），或访问 /inbox 路径，均视为访客入口。
  const guestHosts = config.guestDomains ?? [];
  const guestHost =
    typeof window !== "undefined" &&
    guestHosts.includes(window.location.hostname.toLowerCase().split(":")[0]);
  const isGuest =
    guestHost ||
    (typeof window !== "undefined" &&
      window.location.pathname.startsWith("/inbox"));

  if (!isUnlocked && !isGuest) {
    return (
      <SiteUnlock
        onUnlock={handleUnlock}
        isUnlocking={isUnlocking}
        error={unlockError}
      />
    );
  }

  if (sessionState === "loading" && !isGuest) {
    return (
      <div className="bg-[#eef0fb] text-[#475569] w-screen h-screen flex items-center justify-center">
        Loading...
      </div>
    );
  }
  if (sessionState === "anon" && !isGuest) {
    return <AuthPage onSuccess={() => setSessionVersion((v) => v + 1)} />;
  }

  return (
    <ConfigContext.Provider value={config}>
      {/* 使用 QueryClientProvider 为应用提供 React Query 功能 */}
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <RouteHeadSync />
          <Suspense
            fallback={
              <div className="min-h-screen bg-[#eef0fb] p-10 text-[#475569]">
                Loading…
              </div>
            }
          >
            <Routes>
              {/* 访客专用域名：根路径直接进只读收件箱，不挂站点导航与账号会话 */}
              {guestHost && <Route path="/" element={<GuestInbox />} />}
              {/* 独立只读收件箱：不挂站点导航与账号会话 */}
              <Route path="/inbox" element={<GuestInbox />} />
              {/* 使用 Layout 组件作为所有页面的布局框架 */}
              <Route element={<Layout />}>
                {SEO_LOCALES.map((locale) => (
                  <Route
                    key={locale.path}
                    path={locale.path}
                    element={<Home locale={zhHomeLocale} />}
                  />
                ))}
                {/* 兜底：根路径再次映射中文首页 */}
                {FEATURE_LANDINGS.map((feature) => (
                  <Route
                    key={feature.path}
                    path={feature.path}
                    element={<FeatureLanding feature={feature} />}
                  />
                ))}
                <Route path="/api-docs" element={<ApiDocs />} />
                <Route
                  path="/about"
                  element={
                    <StaticPageShell title="关于">
                      <About />
                    </StaticPageShell>
                  }
                />
                <Route
                  path="/privacy"
                  element={
                    <StaticPageShell title="隐私政策">
                      <Privacy />
                    </StaticPageShell>
                  }
                />
                <Route
                  path="/terms"
                  element={
                    <StaticPageShell title="服务条款">
                      <Terms />
                    </StaticPageShell>
                  }
                />
                <Route
                  path="/admin"
                  element={<Navigate to="/dashboard/admin/users" replace />}
                />
                <Route path="*" element={<NotFound />} />
              </Route>
              <Route path="/dashboard" element={<DashboardLayout />}>
                <Route index element={<OverviewPage />} />
                <Route path="keys" element={<ApiKeys />} />
                <Route path="account" element={<AccountPage />} />
                <Route path="mailboxes" element={<MailboxesPage />} />
                <Route path="messages" element={<MessagesPage />} />
                <Route path="outbound" element={<OutboundPage />} />
                <Route path="outbound/:id" element={<OutboundPage />} />
                <Route path="admin/outbound" element={<OutboundPage admin />} />
                <Route
                  path="admin/outbound/:id"
                  element={<OutboundPage admin />}
                />
                <Route
                  path="messages/:mailboxId/:messageId"
                  element={<MessagePage />}
                />
                <Route path="admin/users" element={<Admin />} />
                <Route path="admin" element={<AdminOverviewPage />} />
                <Route path="admin/users/:id" element={<Admin />} />
                <Route path="admin/logs" element={<AdminLogsPage />} />
                <Route
                  path="admin/mailbox-history"
                  element={<AdminMailboxHistoryPage />}
                />
                <Route path="admin/settings" element={<AdminSettingsPage />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </QueryClientProvider>
    </ConfigContext.Provider>
  );
}

export default App;
