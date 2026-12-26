import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns/format";
import { Modal } from "./modal";
import Close from "./icons/Close";
import MailIcon from "./icons/MailIcon";
import ArrowUturnLeft from "./icons/ArrowUturnLeft";
import { MailDetail } from "../pages/MailDetail";
import { accountRequest } from "./Account";
import type { Email } from "../database_types";

type ListItem = {
  id: string;
  from: { address: string; name: string } | null;
  subject: string | null;
  receivedAt: number;
  preview: string | null;
};
type ListResp = {
  data: ListItem[];
  pagination: { nextCursor: string | null };
};

/**
 * 管理员在后台台账中只读查看某个邮箱收到的邮件：
 * 弹窗内先列邮件，点开可看详情；不提供删除/发件等写操作。
 */
export function AdminMailboxViewer({
  address,
  zh,
  onClose,
}: {
  address: string;
  zh: boolean;
  onClose: () => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const list = useQuery({
    queryKey: ["admin-mailbox-emails", address],
    retry: false,
    queryFn: () =>
      accountRequest<ListResp>(
        `/admin/mailboxes/${encodeURIComponent(address)}/emails`,
      ),
  });

  const detail = useQuery({
    queryKey: ["admin-mailbox-email", address, selectedId],
    enabled: !!selectedId,
    retry: false,
    queryFn: () =>
      accountRequest<{ data: Email }>(
        `/admin/mailboxes/${encodeURIComponent(address)}/emails/${encodeURIComponent(selectedId!)}`,
      ),
  });

  const emails = list.data?.data ?? [];
  const selected = detail.data?.data ?? null;

  return (
    <Modal showModal setShowModal={(v) => !v && onClose()} theme="dark">
      <div className="w-full max-h-[80vh] flex flex-col bg-white/95 backdrop-blur-xl shadow-xl md:max-w-3xl md:rounded-2xl md:border md:border-cyan-100">
        <div className="flex-shrink-0 flex items-center gap-2 p-4 border-b border-cyan-100 relative">
          <MailIcon className="h-6 w-6 text-cyan-600" />
          <h3 className="font-display text-lg font-bold text-[#1f1b3a] truncate">
            {selected
              ? zh
                ? "邮件详情"
                : "Message"
              : `${zh ? "收件箱" : "Inbox"} · ${address}`}
          </h3>
          <Close
            className="absolute top-4 right-4 h-6 w-6 text-gray-400 hover:text-[#1f1b3a] cursor-pointer"
            onClick={onClose}
            onPointerDown={(e) => e.stopPropagation()}
          />
        </div>

        <div className="flex-grow overflow-y-auto p-4 text-gray-700">
          {selected ? (
            <>
              <button
                onClick={() => setSelectedId(null)}
                className="mb-3 flex items-center gap-1 text-sm font-semibold text-cyan-500 hover:text-cyan-400"
              >
                <ArrowUturnLeft />
                {zh ? "返回邮件列表" : "Back to list"}
              </button>
              <MailDetail email={selected} onClose={() => setSelectedId(null)} />
            </>
          ) : list.isLoading ? (
            <p className="py-10 text-center text-zinc-400">
              {zh ? "正在加载…" : "Loading…"}
            </p>
          ) : emails.length === 0 ? (
            <p className="py-10 text-center text-zinc-400">
              {zh ? "该邮箱暂无收件。" : "No messages in this mailbox."}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {emails.map((m) => (
                <div
                  key={m.id}
                  onClick={() => setSelectedId(m.id)}
                  className="cursor-pointer rounded-xl border border-cyan-100 p-3 text-left transition-all hover:bg-slate-50"
                >
                  <div className="flex items-center gap-2">
                    <div className="font-semibold text-sm truncate">
                      {m.from?.name || m.from?.address || "—"}
                    </div>
                    <div className="ml-auto shrink-0 text-xs text-zinc-400">
                      {m.receivedAt ? format(new Date(m.receivedAt), "PPpp") : ""}
                    </div>
                  </div>
                  <div className="text-xs font-medium">{m.subject || "(无主题)"}</div>
                  <div className="line-clamp-2 text-xs text-gray-500">
                    {m.preview || ""}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
