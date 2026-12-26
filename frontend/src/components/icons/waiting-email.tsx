export function WaitingEmail() { // 名称与 MailList.tsx 中的导入匹配
  return (
    <img
      src="/empty-state.png"
      alt="等待邮件"
      className="waiting-email-logo"
      draggable={false}
    />
  );
}
