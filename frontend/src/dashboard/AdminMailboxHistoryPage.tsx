import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAccount } from "../components/Account";
import { AdminMailboxHistory } from "../components/AdminMailboxHistory";
import { PageTitle } from "./Pages";

export function AdminMailboxHistoryPage() {
  const { data: a } = useAccount(),
    { i18n } = useTranslation(),
    zh = i18n.language.startsWith("zh"),
    navigate = useNavigate();
  if (a?.role !== "admin")
    return (
      <p role="alert">
        {zh ? "此页面仅限管理员访问。" : "Administrator access is required."}
      </p>
    );
  return (
    <>
      <PageTitle
        title={zh ? "邮箱台账" : "Mailbox history"}
        description={
          zh
            ? "查看全站创建过的全部邮箱地址履历，按归属账号筛选。"
            : "Inspect every mailbox created across the site and filter by owner."
        }
      />
      <div className="dashboard-legacy">
        <AdminMailboxHistory
          zh={zh}
          onSelectUser={(id) =>
            navigate("/dashboard/admin/users/" + encodeURIComponent(id))
          }
        />
      </div>
    </>
  );
}
