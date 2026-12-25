// 这个文件内容直接从您的 _h.terms.tsx 迁移而来
export function Terms() {
  return (
    // 修复：移除 text-black 类，文本颜色将由父组件 InfoModal 控制
    <div>
      <div className="max-w-[1400px] ">
        <p className="mt-8">
          欢迎使用 Vmail！本服务条款（以下简称“条款”）规范你对本站及服务的访问与使用。访问或使用我们的服务，即表示你同意受本条款约束。若不同意本条款，请勿使用我们的服务。
        </p>

        <h2 className="mt-8 text-2xl font-bold" id="Collection of Information">
          1. 服务说明
        </h2>
        <p className="mt-4">
          Vmail 是一款轻量临时邮箱服务，让你无需透露任何个人信息即可获取临时邮箱地址，从而保护隐私。服务支持选择多个域名，方便在不同场景下使用；同时运行于 Cloudflare 网络，保障极速体验。
        </p>

        <h2 className="mt-8 text-2xl font-bold" id="Storage of Emails">
          2. 使用限制
        </h2>
        <p className="mt-4">
          2.1 版权：与 Vmail 及其服务相关的全部版权归 Vmail 所有。未经 Vmail 明确许可，你不得复制、转载、分发、修改 Vmail 或其任何部分，或据此创作衍生作品。
        </p>

        <h2 className="mt-8 text-2xl font-bold" id="Deletion of Emails">
          3. 用户责任
        </h2>
        <p className="mt-4">
          3.1 注册：使用 Vmail 无需注册或提供任何个人信息。但对于通过本服务生成的临时邮箱地址，你应自行妥善保管其保密性。
        </p>
        <p className="mt-4">
          3.2 禁止行为：使用 Vmail 期间，你同意不从事任何可能违反适用法律法规或本条款的行为。禁止行为包括但不限于：
        </p>
        <ul className="mt-4">
          <li>a) 发送垃圾邮件或未经请求的邮件。</li>
          <li>b) 干扰或破坏我们服务的正常运行。</li>
          <li>c) 试图未经授权访问我们的系统或网络。</li>
        </ul>

        <h2 className="mt-8 text-2xl font-bold" id="Data Security">
          4. 免责声明
        </h2>
        <p className="mt-4">
          Vmail 按“现状”和“可用”状态提供。我们不保证服务不中断、无错误或绝对安全。你使用 Vmail 需自行承担风险；我们在法律允许的范围内免除所有明示或默示担保，包括但不限于适销性、特定用途适用性及不侵权担保。
        </p>

        <h2 className="mt-8 text-2xl font-bold" id="Third-Party Services">
          5. 责任限制
        </h2>
        <p className="mt-4">
          在法律允许的最大范围内，Vmail 及其关联方均不对因你访问或使用 Vmail、或通过 Vmail 提供的任何内容或服务而产生的任何间接、偶然、特殊、后果性或惩罚性损害负责，包括但不限于利润、数据、使用机会、商誉或其他无形损失的损失。
        </p>

        <h2 className="mt-8 text-2xl font-bold" id="">
          6. 条款变更
        </h2>
        <p className="mt-4">
          我们保留随时修改本条款的权利，恕不另行通知。条款的任何变更在发布后即刻生效。修改后的条款发布后，你继续使用 Vmail 即视为接受该等变更。
        </p>

        <h2 className="mt-8 text-2xl font-bold" id="Cookies">
          7. 适用法律与管辖
        </h2>
        <p className="mt-4">
          本条款受 Vmail 所在地法律管辖并据此解释。因本条款引起或与之相关的任何争议，均由该所在地法院专属管辖。
        </p>

        <p className="mt-4">
          如果你对本条款有任何疑问或顾虑，请联系我们。
        </p>
        <p className="mt-8">最后更新：2024-04-10</p>
      </div>
    </div>
  );
}
