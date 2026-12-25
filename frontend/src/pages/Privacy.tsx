// 这个文件内容直接从您的 _h.privacy.tsx 迁移而来
export function Privacy() {
  return (
    // 修复：移除 text-black 类，文本颜色将由父组件 InfoModal 控制
    <div>
      <div className="max-w-[1400px] ">
        <p className="mt-8">
          在 Vmail，我们重视用户隐私，并致力于保护个人信息。本隐私政策说明了我们在本一次性邮箱网站上，对数据进行收集、使用、存储与删除的相关做法。
        </p>

        <h2 className="mt-8 text-2xl font-bold" id="Collection of Information">
          1. 信息收集
        </h2>
        <p className="mt-4">
          我们仅在会话期间收集并存储邮箱名称。该信息是一次性邮箱服务正常运行所必需的。
        </p>

        <h2 className="mt-8 text-2xl font-bold" id="Storage of Emails">
          2. 邮件存储
        </h2>
        <p className="mt-4">
          通过本一次性邮箱服务收发的所有邮件，会临时存储在 Cloudflare 数据中心。这一存储是在活跃会话期间正常投递和检索邮件所必需的。
        </p>

        <h2 className="mt-8 text-2xl font-bold" id="Deletion of Emails">
          3. 邮件删除
        </h2>
        <p className="mt-4">
          邮件过期后，我们会确保将其从系统中彻底删除。也就是说，包括邮件内容及相关信息在内的所有关联数据，都会从服务器上永久移除。
        </p>

        <h2 className="mt-8 text-2xl font-bold" id="Data Security">
          4. 数据安全
        </h2>
        <p className="mt-4">
          我们采取适当措施保护本站存储的个人信息与邮件。但请注意，任何数据传输或存储方式都无法做到绝对安全。我们会尽力采用业界普遍认可的手段保护用户数据，但无法保证绝对安全。
        </p>

        <h2 className="mt-8 text-2xl font-bold" id="Third-Party Services">
          5. 第三方服务
        </h2>
        <p className="mt-4">
          我们可能使用 Cloudflare 等第三方服务协助网站的运营与维护。这些第三方服务可能仅为提供其服务而接触到邮箱名称、内容等特定用户数据。我们确保所使用的第三方服务均信誉良好，并具备相应的数据保护措施。
        </p>

        <h2 className="mt-8 text-2xl font-bold" id="">
          6. 信息共享
        </h2>
        <p className="mt-4">
          除法律要求，或为保护我们的权利、财产或安全所必需外，我们不会向第三方共享、出售或披露任何个人信息或邮件内容。
        </p>

        <h2 className="mt-8 text-2xl font-bold" id="Cookies">
          7. Cookie
        </h2>
        <p className="mt-4">
          我们可能使用 Cookie 来提升本站的使用体验。这些 Cookie 可能收集非个人信息，仅用于网站分析与功能实现。
        </p>

        <h2 className="mt-8 text-2xl font-bold" id="Children's Privacy">
          8. 未成年人隐私
        </h2>
        <p className="mt-4">
          本站不面向 13 岁以下人群使用。我们不会有意收集儿童的个人信息。如果你认为我们可能不慎收集了 13 岁以下儿童的个人信息，请立即联系我们，我们将采取相应措施删除该信息。
        </p>

        <h2
          className="mt-8 text-2xl font-bold"
          id="Changes to the Privacy Policy">
          9. 隐私政策变更
        </h2>
        <p className="mt-4">
          我们保留随时修改或更新本隐私政策的权利。任何变更在修订后的隐私政策于本站发布后即刻生效。建议定期查阅本隐私政策，了解最新更新。
        </p>

        <h2 className="mt-8 text-2xl font-bold" id="Contact Us">
          10. 联系我们
        </h2>
        <p className="mt-4">
          如果你对本隐私政策或本站的隐私做法有任何疑问、顾虑或反馈，请联系我们。
        </p>
        <p className="mt-8">最后更新：2024-03-15</p>
      </div>
    </div>
  );
}
