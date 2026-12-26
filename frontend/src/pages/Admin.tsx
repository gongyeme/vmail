import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { accountRequest, LoginDialog, useAccount } from "../components/Account";
import { AdminMailboxRecovery } from "../components/AdminMailboxRecovery";
import { Pagination } from "../dashboard/Pagination";
type User = {
  id: string;
  name: string;
  username?: string | null;
  email: string;
  role: string;
  banned: number;
  status: string;
  email_verified: number;
  created_at: number;
};
type UserList = {
  users: User[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};
type Usage = {
  date: string;
  key_id: string;
  api_calls: number;
  mailboxes_created: number;
  emails_received: number;
};
type Detail = {
  user: User;
  keys: { id: string; name: string; start: string; enabled: number }[];
  usage: Usage[];
  mailboxes: {
    id: string;
    address: string;
    created_at: number;
    expires_at: number;
  }[];
  nextCursor: string | null;
};
export function Admin() {
  const client = useQueryClient();
  const navigate = useNavigate();
  const [roleError, setRoleError] = useState(""),
    [roleBusy, setRoleBusy] = useState(false);
  const [verifyBusyId, setVerifyBusyId] = useState<string | null>(null);
  const { data: account, isLoading } = useAccount(),
    { i18n } = useTranslation(),
    zh = i18n.language.startsWith("zh");
  const [login, setLogin] = useState(false),
    [mailCursor, setMailCursor] = useState("");
  const [selectedBoxes, setSelectedBoxes] = useState<string[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [cuBusy, setCuBusy] = useState(false);
  const [cuError, setCuError] = useState("");
  const [cuUsername, setCuUsername] = useState("");
  const [cuPassword, setCuPassword] = useState("");
  const [cuName, setCuName] = useState("");
  const [cuRole, setCuRole] = useState("user");
  const [cuStatus, setCuStatus] = useState("active");
  const { id: selected = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedPage = Number(searchParams.get("page") ?? 1);
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;
  const requestedPageSize = Number(searchParams.get("pageSize") ?? 50);
  const pageSize = [20, 50, 100].includes(requestedPageSize)
    ? requestedPageSize
    : 50;
  const sort = searchParams.get("sort") === "oldest" ? "oldest" : "newest";
  const listQuery = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    sort,
  }).toString();
  const users = useQuery({
    queryKey: ["admin", "users", page, pageSize, sort],
    enabled: account?.role === "admin" && !selected,
    retry: false,
    placeholderData: keepPreviousData,
    queryFn: () => accountRequest<UserList>("/admin/users?" + listQuery),
  });
  const updateList = (changes: Record<string, string>) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      for (const [key, value] of Object.entries(changes)) next.set(key, value);
      return next;
    });
  };
  useEffect(() => {
    if (
      selected ||
      !users.data ||
      users.isPlaceholderData ||
      users.data.page === page
    )
      return;
    const currentPage = users.data.page;
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.set("page", String(currentPage));
        return next;
      },
      { replace: true },
    );
  }, [selected, users.data, users.isPlaceholderData, page, setSearchParams]);
  useEffect(() => setSelectedBoxes([]), [selected]);
  const details = useQuery({
    queryKey: ["admin", "user", selected, mailCursor],
    enabled: account?.role === "admin" && !!selected,
    retry: false,
    queryFn: () =>
      accountRequest<Detail>(
        "/admin/users/" +
          encodeURIComponent(selected) +
          "?cursor=" +
          encodeURIComponent(mailCursor),
      ),
  });
  const changeRole = async () => {
    if (!details.data) return;
    setRoleBusy(true);
    setRoleError("");
    try {
      await accountRequest(
        "/admin/users/" + encodeURIComponent(selected) + "/role",
        {
          method: "PATCH",
          body: JSON.stringify({
            role: details.data.user.role === "admin" ? "user" : "admin",
          }),
        },
      );
      await client.invalidateQueries({ queryKey: ["admin"] });
    } catch (e) {
      setRoleError(e instanceof Error ? e.message : "Role update failed");
    } finally {
      setRoleBusy(false);
    }
  };
  const moderate = async (action: "disable-keys" | "ban") => {
    if (!details.data) return;
    setRoleBusy(true);
    setRoleError("");
    try {
      await accountRequest(
        "/admin/users/" + encodeURIComponent(selected) + "/" + action,
        {
          method: action === "ban" ? "PATCH" : "POST",
          body: JSON.stringify(
            action === "ban" ? { banned: !details.data.user.banned } : {},
          ),
        },
      );
      await client.invalidateQueries({ queryKey: ["admin"] });
      await client.invalidateQueries({ queryKey: ["api-keys"] });
    } catch (e) {
      setRoleError(e instanceof Error ? e.message : "Action failed");
    } finally {
      setRoleBusy(false);
    }
  };
  const approve = async (approved: boolean) => {
    if (!details.data) return;
    setRoleBusy(true);
    setRoleError("");
    try {
      await accountRequest(
        "/admin/users/" + encodeURIComponent(selected) + "/approve",
        {
          method: "PATCH",
          body: JSON.stringify({ approved }),
        },
      );
      await client.invalidateQueries({ queryKey: ["admin"] });
    } catch (e) {
      setRoleError(e instanceof Error ? e.message : "Approval failed");
    } finally {
      setRoleBusy(false);
    }
  };
  const verifyById = async (id: string) => {
    setVerifyBusyId(id);
    setRoleError("");
    try {
      await accountRequest(
        "/admin/users/" + encodeURIComponent(id) + "/verify",
        { method: "PATCH" },
      );
      await client.invalidateQueries({ queryKey: ["admin"] });
    } catch (e) {
      setRoleError(e instanceof Error ? e.message : "Verification failed");
    } finally {
      setVerifyBusyId(null);
    }
  };
  const verifyUser = () => {
    if (!details.data) return;
    return verifyById(selected);
  };
  const deleteAccount = async () => {
    if (!details.data) return;
    const target = details.data.user;
    const label = target.username || target.email;
    const ok = window.confirm(
      zh
        ? `确定删除账号「${label}」吗？其名下邮箱、会话、API Key 将一并清除，此操作不可恢复。`
        : `Delete account "${label}"? Its mailboxes, sessions and API keys will be removed. This cannot be undone.`,
    );
    if (!ok) return;
    setRoleBusy(true);
    setRoleError("");
    try {
      await accountRequest(
        "/admin/users/" + encodeURIComponent(target.id),
        { method: "DELETE" },
      );
      await client.invalidateQueries({ queryKey: ["admin"] });
      navigate("/dashboard/admin/users?" + listQuery);
    } catch (e) {
      setRoleError(e instanceof Error ? e.message : "Delete account failed");
    } finally {
      setRoleBusy(false);
    }
  };
  const createUser = async () => {
    const username = cuUsername.trim().toLowerCase();
    if (!/^[a-zA-Z0-9_.]{3,30}$/.test(username)) {
      setCuError(
        zh
          ? "用户名需 3-30 位字母、数字、点或下划线"
          : "Username must be 3-30 letters, digits, dots or underscores",
      );
      return;
    }
    if (cuPassword.length < 8) {
      setCuError(zh ? "密码至少 8 位" : "Password must be at least 8 characters");
      return;
    }
    setCuBusy(true);
    setCuError("");
    try {
      await accountRequest("/admin/users", {
        method: "POST",
        body: JSON.stringify({
          username,
          password: cuPassword,
          name: cuName.trim() || username,
          role: cuRole,
          status: cuStatus,
        }),
      });
      setShowCreate(false);
      setCuUsername("");
      setCuPassword("");
      setCuName("");
      setCuRole("user");
      setCuStatus("active");
      await client.invalidateQueries({ queryKey: ["admin"] });
    } catch (e) {
      setCuError(e instanceof Error ? e.message : "Create failed");
    } finally {
      setCuBusy(false);
    }
  };
  const deleteBoxes = async (addresses: string[]) => {
    if (addresses.length === 0) return;
    setRoleBusy(true);
    setRoleError("");
    try {
      await accountRequest("/admin/mailboxes/delete", {
        method: "POST",
        body: JSON.stringify({ addresses }),
      });
      setSelectedBoxes([]);
      await client.invalidateQueries({ queryKey: ["admin"] });
    } catch (e) {
      setRoleError(e instanceof Error ? e.message : "Delete mailboxes failed");
    } finally {
      setRoleBusy(false);
    }
  };
  const detailMailboxes = details.data?.mailboxes ?? [];
  const totals = (details.data?.usage ?? []).reduce(
    (sum, row) => ({
      calls: sum.calls + row.api_calls,
      boxes: sum.boxes + row.mailboxes_created,
      received: sum.received + row.emails_received,
    }),
    { calls: 0, boxes: 0, received: 0 },
  );
  return (
    <div className="dashboard-legacy">
      <main>
        {selected && (
          <Link
            to={"/dashboard/admin/users?" + listQuery}
            className="text-action"
          >
            ← {zh ? "返回用户列表" : "Back to users"}
          </Link>
        )}
        <h1 className="text-3xl font-semibold">
          {selected
            ? zh
              ? "用户详情"
              : "User details"
            : zh
              ? "用户管理"
              : "Users"}
        </h1>
        <p className="mt-3 text-sm text-zinc-400">
          {zh
            ? "查看所有注册用户、API Key 和最近 30 天的使用情况。统计约有 5 分钟延迟。"
            : "Browse registered users, API keys and the last 30 days of usage. Statistics may lag by about 5 minutes."}
        </p>
        {isLoading ? (
          <p className="mt-8">Loading…</p>
        ) : !account ? (
          <button
            className="mt-8 rounded-lg bg-cyan-400 px-5 py-3 text-zinc-950"
            onClick={() => setLogin(true)}
          >
            {zh ? "登录管理员账号" : "Sign in as administrator"}
          </button>
        ) : account.role !== "admin" ? (
          <p role="alert" className="mt-8 text-amber-300">
            {zh
              ? "此页面仅限管理员访问。"
              : "Administrator access is required."}
          </p>
        ) : (
          <div className="mt-8">
            {!selected && (
              <section className="dash-panel">
                {showCreate && (
                  <section className="dash-panel mb-6">
                    <h2>{zh ? "创建账号" : "Create account"}</h2>
                    <div className="mail-toolbar">
                      <input
                        className="dash-input"
                        placeholder={zh ? "用户名" : "Username"}
                        value={cuUsername}
                        autoComplete="username"
                        onChange={(e) => setCuUsername(e.target.value)}
                      />
                      <input
                        className="dash-input"
                        type="password"
                        placeholder={zh ? "密码（至少 8 位）" : "Password (min 8)"}
                        value={cuPassword}
                        autoComplete="new-password"
                        onChange={(e) => setCuPassword(e.target.value)}
                      />
                      <input
                        className="dash-input"
                        placeholder={zh ? "昵称（可选）" : "Display name (optional)"}
                        value={cuName}
                        onChange={(e) => setCuName(e.target.value)}
                      />
                      <select
                        className="dash-select"
                        value={cuRole}
                        onChange={(e) => setCuRole(e.target.value)}
                      >
                        <option value="user">{zh ? "普通用户" : "User"}</option>
                        <option value="admin">{zh ? "管理员" : "Admin"}</option>
                      </select>
                      <select
                        className="dash-select"
                        value={cuStatus}
                        onChange={(e) => setCuStatus(e.target.value)}
                      >
                        <option value="active">{zh ? "直接可用" : "Active"}</option>
                        <option value="pending">{zh ? "待批准" : "Pending"}</option>
                      </select>
                      <button
                        className="dash-primary"
                        disabled={cuBusy}
                        onClick={() => void createUser()}
                      >
                        {cuBusy
                          ? zh
                            ? "创建中…"
                            : "Creating…"
                          : zh
                            ? "创建"
                            : "Create"}
                      </button>
                      <button
                        className="dash-secondary"
                        onClick={() => setShowCreate(false)}
                      >
                        {zh ? "取消" : "Cancel"}
                      </button>
                    </div>
                    {cuError && (
                      <p role="alert" className="dash-error mt-3">
                        {cuError}
                      </p>
                    )}
                  </section>
                )}
                <div className="list-toolbar">
                  <p role="status" aria-live="polite">
                    {users.data
                      ? zh
                        ? `共 ${users.data.total.toLocaleString()} 位用户`
                        : `${users.data.total.toLocaleString()} users`
                      : users.isFetching
                        ? zh
                          ? "正在加载…"
                          : "Loading…"
                        : null}
                  </p>
                  <div className="list-options">
                    <button
                      className="dash-secondary"
                      onClick={() => setShowCreate((v) => !v)}
                    >
                      {zh ? "+ 创建账号" : "+ Create account"}
                    </button>
                    <select
                      aria-label={zh ? "用户排序" : "User sort order"}
                      value={sort}
                      disabled={users.isFetching}
                      onChange={(event) =>
                        updateList({ sort: event.target.value, page: "1" })
                      }
                    >
                      <option value="newest">
                        {zh ? "最新注册" : "Newest first"}
                      </option>
                      <option value="oldest">
                        {zh ? "最早注册" : "Oldest first"}
                      </option>
                    </select>
                    <select
                      aria-label={zh ? "每页用户数" : "Users per page"}
                      value={pageSize}
                      disabled={users.isFetching}
                      onChange={(event) =>
                        updateList({ pageSize: event.target.value, page: "1" })
                      }
                    >
                      {[20, 50, 100].map((size) => (
                        <option key={size} value={size}>
                          {zh ? `${size} 条 / 页` : `${size} per page`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div
                  className="dash-table-wrap list-table-wrap"
                  aria-busy={users.isFetching}
                >
                  <table className="dash-table admin-users-table">
                    <thead>
                      <tr>
                        {(zh
                          ? ["用户", "用户名", "角色", "状态", "注册时间", ""]
                          : ["User", "Username", "Role", "Status", "Joined", ""]
                        ).map((x, i) => (
                          <th key={i}>{x}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {users.data?.users.map((user) => (
                        <tr key={user.id}>
                          <td>{user.name}</td>
                          <td>{user.username || user.email}</td>
                          <td>{user.role}</td>
                          <td>
                            <span
                              className={
                                "status-badge " +
                                (user.banned
                                  ? "expired"
                                  : user.status === "pending"
                                    ? "warning"
                                    : "active")
                              }
                            >
                              {user.banned
                                ? zh
                                  ? "已封禁"
                                  : "Banned"
                                : user.status === "pending"
                                  ? zh
                                    ? "待批准"
                                    : "Pending"
                                  : zh
                                    ? "正常"
                                    : "Active"}
                            </span>
                          </td>
                          <td>
                            {new Date(user.created_at).toLocaleDateString()}
                          </td>
                          <td>
                            <div className="flex items-center gap-3">
                              <Link
                                to={
                                  "/dashboard/admin/users/" +
                                  encodeURIComponent(user.id) +
                                  "?" +
                                  listQuery
                                }
                              >
                                {zh ? "查看详情" : "View details"} →
                              </Link>
                              {user.email_verified === 0 && (
                                <button
                                  disabled={verifyBusyId === user.id}
                                  onClick={() => void verifyById(user.id)}
                                  className="rounded-lg border border-emerald-600 px-2.5 py-1 text-xs text-emerald-300 hover:border-emerald-400 disabled:opacity-40"
                                >
                                  {verifyBusyId === user.id
                                    ? zh
                                      ? "验证中…"
                                      : "Verifying…"
                                    : zh
                                      ? "标记已验证"
                                      : "Mark verified"}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {users.data?.total === 0 && (
                        <tr>
                          <td colSpan={6} className="empty-state">
                            {zh ? "暂无用户" : "No users yet"}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {users.data && (
                  <Pagination
                    key={sort}
                    data={users.data}
                    busy={users.isFetching}
                    label={zh ? "用户列表分页" : "User list pagination"}
                    onPageChange={(page) => updateList({ page: String(page) })}
                  />
                )}
              </section>
            )}
            {selected && (
              <section className="min-w-0 rounded-xl border border-zinc-700 p-5">
                {details.data ? (
                  <>
                    <h2 className="text-lg font-semibold">
                      {details.data.user?.name}
                    </h2>
                    <p className="mb-5 mt-1 text-sm text-zinc-400">
                      {details.data.user?.username || details.data.user?.email}
                    </p>
                    <div className="mb-7 grid grid-cols-3 gap-3">
                      {[
                        [totals?.calls, zh ? "API 调用" : "API calls"],
                        [totals?.boxes, zh ? "创建邮箱" : "Mailboxes"],
                        [totals?.received, zh ? "接收邮件" : "Received"],
                      ].map(([value, label]) => (
                        <div key={label} className="rounded-lg bg-zinc-800 p-3">
                          <p className="text-xl font-semibold">
                            {value?.toLocaleString()}
                          </p>
                          <p className="mt-1 text-xs text-zinc-400">{label}</p>
                        </div>
                      ))}
                    </div>
                    {details.data.user?.id !== account.id && (
                      <button
                        disabled={roleBusy}
                        onClick={() => void changeRole()}
                        className="mb-5 rounded-lg border border-zinc-600 px-4 py-2 text-sm hover:border-cyan-400 disabled:opacity-40"
                      >
                        {details.data.user?.role === "admin"
                          ? zh
                            ? "取消管理员角色"
                            : "Remove administrator role"
                          : zh
                            ? "设为管理员"
                            : "Make administrator"}
                      </button>
                    )}
                    {details.data.user?.id !== account.id && (
                      <button
                        disabled={roleBusy}
                        onClick={() => void approve(details.data.user?.status !== "active")}
                        className="mb-5 ml-3 rounded-lg border border-cyan-600 px-4 py-2 text-sm text-cyan-300 hover:border-cyan-400 disabled:opacity-40"
                      >
                        {details.data.user?.status === "active"
                          ? zh
                            ? "撤销批准"
                            : "Revoke access"
                          : zh
                            ? "批准通过"
                            : "Approve"}
                      </button>
                    )}
                    {details.data.user && details.data.user.email_verified === 0 && (
                      <button
                        disabled={verifyBusyId !== null}
                        onClick={() => void verifyUser()}
                        className="mb-5 ml-3 rounded-lg border border-emerald-600 px-4 py-2 text-sm text-emerald-300 hover:border-emerald-400 disabled:opacity-40"
                      >
                        {zh ? "标记已验证" : "Mark verified"}
                      </button>
                    )}
                    <div className="mb-5 space-y-3">
                      <p className="text-sm text-zinc-400">
                        {details.data.user?.banned
                          ? zh
                            ? "账号已封禁。解封不会恢复旧 Key。"
                            : "Account banned. Unbanning does not restore old keys."
                          : zh
                            ? "禁用全部 Key 后用户可重新申请；封禁会同时阻止账号继续使用服务。"
                            : "Disabling keys allows new key creation. Banning also blocks further account access."}
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <button
                          disabled={roleBusy}
                          onClick={() => void moderate("disable-keys")}
                          className="rounded-lg border border-amber-700 px-4 py-2 text-sm text-amber-300 disabled:opacity-40"
                        >
                          {zh ? "禁用全部 Key" : "Disable all keys"}
                        </button>
                        {details.data.user?.id !== account.id &&
                          details.data.user?.role !== "admin" && (
                            <button
                              disabled={roleBusy}
                              onClick={() => void moderate("ban")}
                              className="rounded-lg border border-red-800 px-4 py-2 text-sm text-red-300 disabled:opacity-40"
                            >
                              {details.data.user?.banned
                                ? zh
                                  ? "解除封禁"
                                  : "Unban user"
                                : zh
                                  ? "封禁用户"
                                  : "Ban user"}
                            </button>
                          )}
                        {details.data.user?.id !== account.id &&
                          details.data.user?.role !== "admin" && (
                            <button
                              disabled={roleBusy}
                              onClick={() => void deleteAccount()}
                              className="rounded-lg border border-red-900 bg-red-950/40 px-4 py-2 text-sm text-red-200 hover:border-red-600 disabled:opacity-40"
                            >
                              {zh ? "删除账号" : "Delete account"}
                            </button>
                          )}
                      </div>
                    </div>
                    {roleError && (
                      <p role="alert" className="mb-4 text-sm text-red-300">
                        {roleError}
                      </p>
                    )}
                    <Link
                      className="text-action mb-5 inline-block"
                      to={
                        "/dashboard/admin/logs?user=" +
                        encodeURIComponent(selected)
                      }
                    >
                      {zh ? "查看此用户调用日志 →" : "View request logs →"}
                    </Link>
                    <Link
                      className="text-action mb-5 ml-5 inline-block"
                      to={
                        "/dashboard/admin/outbound?userId=" +
                        encodeURIComponent(selected)
                      }
                    >
                      {zh ? "查看此用户发送的邮件 →" : "View outgoing mail →"}
                    </Link>
                    <h3 className="mb-3 font-medium">API Keys</h3>
                    <div className="mb-7 space-y-2">
                      {(details.data.keys ?? []).map((key) => (
                        <div
                          key={key.id}
                          className="flex justify-between gap-3 rounded-lg bg-zinc-800/60 p-3 text-sm"
                        >
                          <div>
                            <p>
                              {key.name}{" "}
                              <span className="text-xs text-zinc-500">
                                {!key.enabled
                                  ? zh
                                    ? "已禁用"
                                    : "Disabled"
                                  : ""}
                              </span>
                            </p>
                            <p className="text-xs text-zinc-500">
                              {key.start}…
                            </p>
                          </div>
                          <span className="text-cyan-300">
                            {(details.data.usage ?? [])
                              .filter((r) => r.key_id === key.id)
                              .reduce((n, r) => n + r.api_calls, 0)
                              .toLocaleString()}{" "}
                            {zh ? "次" : "calls"}
                          </span>
                        </div>
                      ))}
                    </div>
                    <h3 className="mb-3 font-medium">
                      {zh
                        ? "每日明细（包含已撤销 Key）"
                        : "Daily usage (including revoked keys)"}
                    </h3>
                    <div className="mb-7 max-h-64 overflow-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="text-zinc-500">
                          <tr>
                            {[
                              "Date",
                              "Key",
                              "API",
                              "Mailboxes",
                              "Received",
                            ].map((x) => (
                              <th className="p-2" key={x}>
                                {x}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {(details.data.usage ?? []).map((row) => (
                            <tr
                              key={row.date + row.key_id}
                              className="border-t border-zinc-800"
                            >
                              <td className="p-2 whitespace-nowrap">
                                {row.date}
                              </td>
                              <td className="p-2" title={row.key_id}>
                                {row.key_id.slice(0, 8) || "Account"}
                              </td>
                              <td className="p-2">{row.api_calls}</td>
                              <td className="p-2">{row.mailboxes_created}</td>
                              <td className="p-2">{row.emails_received}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <h3 className="mb-3 font-medium">
                      {zh ? "创建的邮箱" : "Created mailboxes"}
                    </h3>
                    <AdminMailboxRecovery
                      key={selected}
                      userId={selected}
                      email={details.data.user.username || details.data.user.email}
                    />
                    <div className="mb-3 flex items-center gap-3">
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={
                            detailMailboxes.length > 0 &&
                            selectedBoxes.length === detailMailboxes.length
                          }
                          onChange={() =>
                            setSelectedBoxes(
                              selectedBoxes.length ===
                                detailMailboxes.length
                                ? []
                                : detailMailboxes.map((b) => b.address),
                            )
                          }
                        />
                        全选
                      </label>
                      <button
                        disabled={selectedBoxes.length === 0 || roleBusy}
                        onClick={() => void deleteBoxes(selectedBoxes)}
                        className="rounded-lg border border-red-800 px-3 py-1.5 text-sm text-red-300 disabled:opacity-40"
                      >
                        删除选中（{selectedBoxes.length}）
                      </button>
                    </div>
                    <div className="space-y-2">
                      {detailMailboxes.map((box) => {
                        const checked = selectedBoxes.includes(box.address);
                        return (
                          <div
                            key={box.id}
                            className="flex items-center gap-3 break-all rounded-lg bg-zinc-800/50 p-3 text-sm"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSelectedBoxes((prev) =>
                                  checked
                                    ? prev.filter((a) => a !== box.address)
                                    : [...prev, box.address],
                                )
                              }
                            />
                            <div className="flex-1">
                              <p>{box.address}</p>
                              <p className="mt-1 text-xs text-zinc-500">
                                {new Date(box.created_at * 1000).toLocaleString()} ·{" "}
                                {box.expires_at * 1000 > Date.now()
                                  ? "有效"
                                  : "已过期"}
                              </p>
                            </div>
                            <button
                              onClick={() => void deleteBoxes([box.address])}
                              disabled={roleBusy}
                              className="rounded-lg border border-red-800 px-2 py-1 text-xs text-red-300 disabled:opacity-40"
                            >
                              删除
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-4 flex gap-4 text-sm text-cyan-300">
                      {mailCursor && (
                        <button onClick={() => setMailCursor("")}>
                          {zh ? "首页" : "First page"}
                        </button>
                      )}
                      {details.data.nextCursor && (
                        <button
                          onClick={() =>
                            setMailCursor(details.data!.nextCursor!)
                          }
                        >
                          {zh ? "更多邮箱 →" : "More mailboxes →"}
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-zinc-400">
                    {selected
                      ? zh
                        ? "正在加载…"
                        : "Loading…"
                      : zh
                        ? "选择用户查看详细情况。"
                        : "Select a user to inspect their activity."}
                  </p>
                )}
              </section>
            )}
          </div>
        )}
        {(users.error || details.error) && (
          <p role="alert" className="mt-5 text-sm text-red-300">
            {users.error?.message || details.error?.message}
          </p>
        )}
        <LoginDialog open={login} onClose={() => setLogin(false)} />
      </main>
    </div>
  );
}
