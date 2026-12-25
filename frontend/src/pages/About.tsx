// 这个文件内容直接从您的 _h.about.tsx 迁移而来
export function About() {
  return (
    // 修复：移除 text-black 类，文本颜色将由父组件 InfoModal 控制
    <div>
      <div className="max-w-[1400px] ">
        <p className="mt-8">
          <strong>Vmail</strong> 是一款虚拟临时邮箱服务。
        </p>
        <p className="mt-4">
          无需透露任何个人信息即可获取临时邮箱，充分保护你的隐私。
        </p>
        <p className="mt-4">
          支持选择域名，方便在不同场景下使用。
        </p>
        <p className="mt-4">
          100% 运行在 <strong>Cloudflare</strong> 网络之上，为你提供极速体验。
        </p>

        <p className="mt-4">
          滥用临时邮箱服务不仅违反我们的服务条款，也会影响其他用户的正常使用。请每位用户负责任地使用我们的服务，确保资源得到合理分配与使用。
        </p>

        <h2 className="mt-8 text-2xl font-bold" id="copyrights">
          <a href="#copyrights">版权声明</a>
        </h2>
        <p className="mt-4">
          全部版权归{" "}
          <a href="https://vmail.dev" rel="nofollow">
            <strong>Vmail.DEV</strong>
          </a>{" "}
          所有。
        </p>
      </div>
    </div>
  );
}
