import { useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { accountRequest } from "./Account";
import { Pagination, PageSizeSelect } from "../dashboard/Pagination";
import { AdminMailboxViewer } from "./AdminMailboxViewer";

type Owner = { id: string; name: string; username: string | null; email: string };
type Row = {
  address: string;
  domain: string;
  userId: string | null;
  createdAt: number;
  lastMessageAt: number | null;
  expiresAt: number | null;
  status: "active" | "expired" | "released";
  owner: Owner | null;
};
type Resp = {
  records: Row[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

const STATUS: Record<Row["status"], { zh: string; en: string; cls: string }> = {
  active: { zh: "使用中", en: "Active", cls: "" },
  expired: { zh: "已过期", en: "Expired", cls: "expired" },
  released: { zh: "已删除", en: "Deleted", cls: "released" },
};

// 同一地址若同时出现在活跃箱与履历中，优先展示活跃箱，避免重复两行。
function dedupe(records: Row[]): Row[] {
  const map = new Map<string, Row>();
  for (const r of records) {
    const prev = map.get(r.address);
    if (!prev || (prev.status === "released" && r.status !== "released"))
      map.set(r.address, r);
  }
  return [...map.values()];
}

export function AdminMailboxHistory({
  zh,
  onSelectUser,
}: {
  zh: boolean;
  onSelectUser: (id: string) => void;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [owner, setOwner] = useState("");
  const [ownerInput, setOwnerInput] = useState("");
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");
  const client = useQueryClient();
  const [busy, setBusy] = useState(""); // 正在处理的地址
  const [viewerAddress, setViewerAddress] = useState<string | null>(null);

  const list = useQuery({
    queryKey: ["admin", "mailbox-history", page, pageSize, sort, owner, q],
    retry: false,
    placeholderData: keepPreviousData,
    queryFn: () => {
      const p = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        sort,
      });
      if (owner) p.set("userId", owner);
      if (q) p.set("q", q);
      return accountRequest<Resp>("/admin/mailboxes/history?" + p.toString());
    },
  });

  function applyOwner(value: string) {
    setOwner(value.trim());
    setPage(1);
  }

  function applyQ(value: string) {
    setQ(value.trim());
    setPage(1);
  }

  async function activate(row: Row) {
    setBusy(row.address);
    try {
      await accountRequest("/admin/mailboxes/reactivate", {
        method: "POST",
        body: JSON.stringify({ address: row.address }),
      });
      toast.success(zh ? "邮箱已重新启用" : "Mailbox reactivated");
      await client.invalidateQueries({ queryKey: ["admin"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Reactivation failed");
    } finally {
      setBusy("");
    }
  }

  async function remove(row: Row) {
    if (
      !window.confirm(
        zh
          ? `永久删除 ${row.address}？其中邮件将一并删除，且不可恢复。`
          : `Permanently delete ${row.address}? Its messages are also removed and cannot be recovered.`,
      )
    )
      return;
    setBusy(row.address);
    try {
      await accountRequest("/admin/mailboxes/delete", {
        method: "POST",
        body: JSON.stringify({ addresses: [row.address] }),
      });
      toast.success(zh ? "邮箱已删除" : "Mailbox deleted");
      await client.invalidateQueries({ queryKey: ["admin"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setBusy("");
    }
  }

  return (
    <section
      className="mt-8 min-w-0 rounded-xl border border-zinc-700 p-5"
      aria-labelledby="mailbox-history-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="mailbox-history-title" className="text-xl font-semibold">
          {zh ? "全部邮箱台账" : "Mailbox history"}
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <PageSizeSelect
            value={pageSize}
            busy={list.isFetching}
            onChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
          <select
            aria-label={zh ? "排序" : "Sort order"}
            value={sort}
            disabled={list.isFetching}
            onChange={(e) => {
              setSort(e.target.value === "oldest" ? "oldest" : "newest");
              setPage(1);
            }}
          >
            <option value="newest">{zh ? "最新创建" : "Newest first"}</option>
            <option value="oldest">{zh ? "最早创建" : "Oldest first"}</option>
          </select>
        </div>
      </div>
      <p className="my-3 text-sm leading-6 text-zinc-400">
        {zh
          ? "全站创建过的邮箱地址，含已过期与已删除记录；删除后仅保留地址履历，不再接收邮件。可按归属账号筛选。"
          : "Every mailbox created across the site, including expired and deleted ones. Deleted addresses keep the record only and no longer receive mail. Filter by owner."}
      </p>
      <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyQ(qInput);
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            className="dash-input w-64"
            placeholder={zh ? "搜索邮箱地址关键词" : "Search address keyword"}
            value={qInput}
            disabled={list.isFetching}
            onChange={(e) => setQInput(e.target.value)}
          />
          <button type="submit" className="dash-secondary" disabled={list.isFetching}>
            {zh ? "搜索" : "Search"}
          </button>
        </form>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyOwner(ownerInput);
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            className="dash-input w-64"
            placeholder={zh ? "按归属账号 ID 筛选" : "Filter by owner ID"}
            value={ownerInput}
            disabled={list.isFetching}
            onChange={(e) => setOwnerInput(e.target.value)}
          />
          <button type="submit" className="dash-secondary" disabled={list.isFetching}>
            {zh ? "筛选" : "Filter"}
          </button>
        </form>
        {(owner || q) && (
          <button
            className="text-zinc-400 disabled:opacity-40"
            disabled={!owner && !q}
            onClick={() => {
              setOwner("");
              setOwnerInput("");
              setQ("");
              setQInput("");
              setPage(1);
            }}
          >
            {zh ? "全部" : "Clear"}
          </button>
        )}
        {q && (
          <span className="break-all text-xs text-zinc-500">
            {zh ? "地址：" : "address: "}
            {q}
          </span>
        )}
        {owner && (
          <span className="break-all text-xs text-zinc-500">{owner}</span>
        )}
      </div>
      {list.error && (
        <p role="alert" className="mb-3 text-red-300">
          {list.error.message}
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="dash-table mailbox-table">
          <thead>
            <tr>
              {(zh
                ? ["邮箱地址", "归属账号", "创建时间", "最后收信", "状态", "操作"]
                : ["Address", "Owner", "Created", "Last message", "Status", "Actions"]
              ).map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dedupe(list.data?.records ?? []).map((row) => {
              const st = STATUS[row.status];
              const isBusy = busy === row.address;
              const released = row.status === "released";
              return (
                <tr key={row.address}>
                  <td className="break-all">{row.address}</td>
                  <td>
                    {row.owner ? (
                      <button
                        onClick={() => onSelectUser(row.owner!.id)}
                        className="text-left text-cyan-300"
                      >
                        <span className="block">
                          {row.owner.username || row.owner.name}
                        </span>
                        <span className="text-zinc-400">{row.owner.email}</span>
                      </button>
                    ) : (
                      <span className="text-zinc-500">—</span>
                    )}
                  </td>
                  <td>{new Date(row.createdAt * 1000).toLocaleDateString()}</td>
                  <td>
                    {row.lastMessageAt
                      ? new Date(row.lastMessageAt * 1000).toLocaleString()
                      : "—"}
                  </td>
                  <td>
                    <span className={"status-badge " + st.cls}>
                      {zh ? st.zh : st.en}
                    </span>
                  </td>
                  <td>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        className="dash-secondary"
                        disabled={list.isFetching}
                        onClick={() => setViewerAddress(row.address)}
                      >
                        {zh ? "查看信件" : "View mail"}
                      </button>
                      {released ? (
                        <button
                          className="dash-primary"
                          disabled={isBusy || list.isFetching}
                          onClick={() => void activate(row)}
                        >
                          {isBusy ? (zh ? "启用中…" : "Activating…") : zh ? "启用" : "Activate"}
                        </button>
                      ) : (
                        <button
                          className="dash-secondary mailbox-delete"
                          disabled={isBusy || list.isFetching}
                          onClick={() => void remove(row)}
                        >
                          {isBusy ? (zh ? "删除中…" : "Deleting…") : zh ? "删除" : "Delete"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {list.isLoading ? (
        <p className="py-5 text-zinc-400">{zh ? "正在加载…" : "Loading…"}</p>
      ) : (
        list.data?.records.length === 0 && (
          <p className="py-5 text-zinc-400">
            {zh
              ? "暂无符合条件的邮箱记录。"
              : "No matching mailbox records."}
          </p>
        )
      )}
      {list.data && list.data.total > 0 && (
        <Pagination
          data={list.data}
          busy={list.isFetching}
          onPageChange={setPage}
          label={zh ? "台账分页" : "History pagination"}
        />
      )}
      {viewerAddress && (
        <AdminMailboxViewer
          address={viewerAddress}
          zh={zh}
          onClose={() => setViewerAddress(null)}
        />
      )}
    </section>
  );
}
