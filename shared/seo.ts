export type SeoLocaleSlug =
  | ""
  | "ja"
  | "pt"
  | "fr"
  | "es"
  | "de"
  | "ko"
  | "zh"
  | "zh-tw"
  | "it"
  | "tr"
  | "ru"
  | "hi";

export type SeoFaqItem = {
  question: string;
  answer: string;
};

export type SeoHighlightItem = {
  title: string;
  description: string;
  href?: string;
};

export type SeoLocaleConfig = {
  slug: SeoLocaleSlug;
  path: string;
  i18nCode: string;
  htmlLang: string;
  hreflang: string;
  nativeName: string;
  title: string;
  description: string;
  h1: string;
  summary: string;
  highlights: SeoHighlightItem[];
  stepsTitle: string;
  steps: string[];
  faqTitle: string;
  faqs: SeoFaqItem[];
};

export type FeatureLandingSlug =
  | "temporary-email-with-password"
  | "cloudflare-temp-email"
  | "send-temporary-email"
  | "email-testing-for-qa"
  | "custom-domain-temp-email";

export type FeatureLandingConfig = {
  slug: FeatureLandingSlug;
  path: `/${FeatureLandingSlug}`;
  title: string;
  description: string;
  h1: string;
  eyebrow: string;
  lead: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  highlights: SeoHighlightItem[];
  stepsTitle: string;
  steps: string[];
  comparisonTitle: string;
  comparisonRows: Array<{
    capability: string;
    vmail: string;
    typical: string;
  }>;
  codeBlock?: {
    title: string;
    language: string;
    code: string;
  };
  faqs: SeoFaqItem[];
};

export type PublicPageMeta = {
  kind: "home" | "feature" | "api-docs" | "static" | "private" | "not-found";
  path: string;
  canonicalPath: string;
  title: string;
  description: string;
  htmlLang: string;
  i18nCode: string;
  robots: "index, follow" | "noindex, nofollow";
  h1: string;
  summary: string;
  includeHreflang: boolean;
  faqs?: SeoFaqItem[];
  locale?: SeoLocaleConfig;
  feature?: FeatureLandingConfig;
};

export const SEO_LOCALES: readonly SeoLocaleConfig[] = [
  {
    slug: "",
    path: "/",
    i18nCode: "en",
    htmlLang: "en",
    hreflang: "en",
    nativeName: "English",
    title: "Vmail — Free Temporary Email with Password, Send & REST API",
    description:
      "Free temporary email in one click: 24h inbox with password recovery, send & receive support, and open REST API on Cloudflare Workers.",
    h1: "Virtual Temporary Email",
    summary:
      "Vmail is a privacy-first, open-source temporary email service running 100% on Cloudflare Workers and D1. Generate a disposable address instantly, recover it for 24 hours with a signed password, send replies, or automate email testing with the free REST API.",
    highlights: [
      {
        title: "24-Hour Recovery Password",
        description:
          "Save your signed mailbox token to reopen the same temporary inbox across devices or reset its 24-hour timer.",
        href: "/temporary-email-with-password",
      },
      {
        title: "Send & Receive Temporary Email",
        description:
          "Receive verification codes in real time and send outbound messages with Reply-To routed back to your inbox.",
        href: "/send-temporary-email",
      },
      {
        title: "Open-Source Cloudflare Workers",
        description:
          "100% serverless on Cloudflare Email Routing, Workers, and D1. Audit the code or self-host on your own domain.",
        href: "/cloudflare-temp-email",
      },
      {
        title: "Free REST API for QA & Automation",
        description:
          "Create mailboxes and read verification emails programmatically in Playwright, Cypress, CI, and scripts.",
        href: "/api-docs",
      },
    ],
    stepsTitle: "How to use Vmail temporary email",
    steps: [
      "Choose an available domain and click Create temporary email to generate a fresh disposable address.",
      "Copy the address to receive verification codes, sign-up links, or test messages in real time.",
      "Save the generated recovery password if you need to return to the same inbox within 24 hours.",
    ],
    faqTitle: "Frequently asked questions",
    faqs: [
      {
        question: "How long does a Vmail temporary email last?",
        answer:
          "Each temporary mailbox stays active for 24 hours by default, and you can reset the 24-hour validity window before it expires. Expired messages are automatically deleted.",
      },
      {
        question: "Can I recover my temporary email with a password?",
        answer:
          "Yes. Once your mailbox receives a message, Vmail lets you view and save a signed recovery password (token) so you can reopen the same inbox later.",
      },
      {
        question: "Can Vmail send emails as well as receive them?",
        answer:
          "Yes. Signed-in users can send emails directly from an active temporary mailbox with Reply-To pointing back to that disposable address, subject to daily anti-abuse quotas.",
      },
      {
        question: "Does Vmail provide a free temp mail API?",
        answer:
          "Yes. Vmail offers a RESTful v1 API for creating mailboxes, listing messages with cursor pagination, reading full message bodies, and deleting messages.",
      },
    ],
  },
  {
    slug: "ja",
    path: "/ja",
    i18nCode: "ja",
    htmlLang: "ja",
    hreflang: "ja",
    nativeName: "日本語",
    title: "Vmail — 無料の捨てメアド・一時メール（パスワード復元・送信・API対応）",
    description:
      "登録不要ですぐ使える無料の捨てメアド・一時メールサービス。24時間有効な使い捨てアドレスをワンクリック作成。パスワード復元、メール送信、Cloudflare Workersベースの無料REST APIに対応。",
    h1: "無料の捨てメアド・一時メール",
    summary:
      "VmailはCloudflare Workers上で動作するオープンソースの使い捨てメール（捨てメアド）サービスです。個人情報を入力せずに一時メールアドレスを即座に作成し、認証コード受信やパスワードによる24時間復元、API連携まで利用できます。",
    highlights: [
      {
        title: "パスワードで24時間復元",
        description:
          "署名付きパスワードを保存すれば、同じ捨てメアドを別ブラウザや別端末から再オープンできます。",
        href: "/temporary-email-with-password",
      },
      {
        title: "受信だけでなく送信にも対応",
        description:
          "認証メールの即時受信に加え、ログインユーザーは一時アドレスから返信付きメール送信も可能です。",
        href: "/send-temporary-email",
      },
      {
        title: "Cloudflare上で高速・オープンソース",
        description:
          "Cloudflare Email RoutingとWorkersで稼働。ソースコード公開済みで独自ドメインでのセルフホストも可能です。",
        href: "/cloudflare-temp-email",
      },
      {
        title: "テスト自動化向けREST API",
        description:
          "PlaywrightやCIパイプラインから使い捨てメールを作成・取得できる無料APIを提供しています。",
        href: "/api-docs",
      },
    ],
    stepsTitle: "捨てメアドの使い方",
    steps: [
      "ドメインを選択し「一時メールを作成」をクリックして、新しい捨てメアドを即時発行します。",
      "メールアドレスをコピーして、会員登録や認証コードの受信に利用します。",
      "あとで同じ受信箱を開きたい場合は、表示されるパスワードを保存してください（24時間有効）。",
    ],
    faqTitle: "よくある質問",
    faqs: [
      {
        question: "Vmailの捨てメアドはどれくらい使えますか？",
        answer:
          "作成した一時メールは24時間有効で、期限前にリセットすればさらに24時間延長できます。期限切れのメールは自動削除されます。",
      },
      {
        question: "同じ捨てメアドをあとから再開できますか？",
        answer:
          "はい。メールを1通以上受信すると表示される復元用パスワードを保存しておけば、24時間以内なら再度ログインして同じ受信箱を開けます。",
      },
      {
        question: "登録や個人情報は必要ですか？",
        answer:
          "受信だけならアカウント登録や個人情報は一切不要です。APIキー発行やメール送信時のみ無料アカウントでログインします。",
      },
    ],
  },
  {
    slug: "pt",
    path: "/pt",
    i18nCode: "pt",
    htmlLang: "pt-BR",
    hreflang: "pt",
    nativeName: "Português",
    title: "Vmail — Email Temporário Grátis com Senha, Envio e API REST",
    description:
      "Crie um email temporário grátis sem cadastro: caixa de 24h com recuperação por senha, envio de emails e API REST no Cloudflare.",
    h1: "Email Temporário Virtual Grátis",
    summary:
      "O Vmail é um serviço gratuito e open-source de email temporário rodando 100% no Cloudflare Workers. Gere um endereço descartável na hora, proteja sua privacidade contra spam, recupere a caixa por 24 horas com senha ou automatize testes via API REST.",
    highlights: [
      {
        title: "Recuperação com Senha (24h)",
        description:
          "Salve sua senha assinada para reabrir o mesmo email temporário em outro dispositivo ou renovar o prazo.",
        href: "/temporary-email-with-password",
      },
      {
        title: "Receber e Enviar Emails",
        description:
          "Receba códigos de verificação em tempo real e envie mensagens com Reply-To para sua caixa descartável.",
        href: "/send-temporary-email",
      },
      {
        title: "Open Source no Cloudflare",
        description:
          "Infraestrutura serverless no Cloudflare Workers e D1, com opção de hospedagem própria no seu domínio.",
        href: "/cloudflare-temp-email",
      },
      {
        title: "API REST Gratuita",
        description:
          "Integre caixas temporárias em testes automatizados, QA e scripts com a API v1.",
        href: "/api-docs",
      },
    ],
    stepsTitle: "Como usar o email temporário",
    steps: [
      "Escolha um domínio disponível e clique em Criar email temporário para gerar seu endereço na hora.",
      "Copie o endereço e use em cadastros, códigos OTP ou testes sem expor seu email pessoal.",
      "Salve a senha de recuperação se precisar acessar a mesma caixa novamente em até 24 horas.",
    ],
    faqTitle: "Perguntas frequentes",
    faqs: [
      {
        question: "Quanto tempo dura um email temporário no Vmail?",
        answer:
          "Cada caixa permanece ativa por 24 horas e pode ter o prazo renovado antes de expirar. Mensagens expiradas são excluídas automaticamente.",
      },
      {
        question: "Posso recuperar meu email temporário depois?",
        answer:
          "Sim. Depois de receber uma mensagem, copie a senha de recuperação para reabrir o mesmo endereço em até 24 horas.",
      },
      {
        question: "O Vmail é gratuito e seguro?",
        answer:
          "Sim. O serviço é gratuito, open-source e não exige dados pessoais para criar e receber emails temporários.",
      },
    ],
  },
  {
    slug: "fr",
    path: "/fr",
    i18nCode: "fr",
    htmlLang: "fr",
    hreflang: "fr",
    nativeName: "Français",
    title: "Vmail — Email Temporaire Gratuit (Mot de Passe & API)",
    description:
      "Créez une adresse mail temporaire gratuite sans inscription : boîte jetable 24h avec mot de passe, envoi d'emails et API REST.",
    h1: "Email Temporaire Gratuit et Sécurisé",
    summary:
      "Vmail est un service d'adresse mail temporaire open-source hébergé à 100 % sur Cloudflare Workers. Protégez votre boîte personnelle contre le spam, récupérez votre boîte jetable pendant 24 heures par mot de passe et utilisez notre API REST gratuite.",
    highlights: [
      {
        title: "Récupération par Mot de Passe (24h)",
        description:
          "Conservez votre jeton signé pour rouvrir la même adresse mail temporaire ou réinitialiser sa durée de 24 heures.",
        href: "/temporary-email-with-password",
      },
      {
        title: "Réception et Envoi d'Emails",
        description:
          "Recevez vos codes de confirmation instantanément et envoyez des messages avec réponse directe dans votre boîte.",
        href: "/send-temporary-email",
      },
      {
        title: "Open Source sur Cloudflare",
        description:
          "Exécution rapide sur Cloudflare Workers et D1, déployable sur votre propre nom de domaine.",
        href: "/cloudflare-temp-email",
      },
      {
        title: "API REST Ouverte",
        description:
          "Automatisez la création de boîtes et la lecture des messages pour vos tests QA et CI.",
        href: "/api-docs",
      },
    ],
    stepsTitle: "Comment créer une adresse mail temporaire",
    steps: [
      "Sélectionnez un domaine et cliquez sur Créer un e-mail temporaire pour obtenir une adresse instantanément.",
      "Copiez l'adresse et recevez vos codes de vérification ou liens d'inscription en direct.",
      "Enregistrez le mot de passe de récupération pour retrouver votre boîte pendant 24 heures.",
    ],
    faqTitle: "Questions fréquentes",
    faqs: [
      {
        question: "Combien de temps reste active une adresse mail temporaire ?",
        answer:
          "Votre boîte jetable reste active pendant 24 heures et vous pouvez réinitialiser le compteur avant expiration.",
      },
      {
        question: "Puis-je récupérer mon email temporaire sur un autre appareil ?",
        answer:
          "Oui, grâce au mot de passe signé affiché dès la première réception, vous pouvez rouvrir la même boîte pendant 24 heures.",
      },
      {
        question: "Faut-il créer un compte pour utiliser Vmail ?",
        answer:
          "Non. Aucune inscription n'est requise pour générer une adresse et recevoir des emails.",
      },
    ],
  },
  {
    slug: "es",
    path: "/es",
    i18nCode: "es",
    htmlLang: "es",
    hreflang: "es",
    nativeName: "Español",
    title: "Vmail — Correo Temporal Gratis con Contraseña y API",
    description:
      "Crea un correo temporal gratis sin registro: bandeja de 24 horas con recuperación por contraseña, envío de emails y API REST.",
    h1: "Correo Temporal Virtual Gratis",
    summary:
      "Vmail es un servicio gratuito y de código abierto de correo temporal ejecutado al 100 % en Cloudflare Workers. Genera una dirección desechable al instante, protege tu privacidad, recupera tu bandeja durante 24 horas con contraseña o automatiza pruebas con la API REST.",
    highlights: [
      {
        title: "Recuperación con Contraseña (24h)",
        description:
          "Guarda tu contraseña firmada para volver a abrir el mismo correo temporal en cualquier dispositivo o reiniciar el plazo.",
        href: "/temporary-email-with-password",
      },
      {
        title: "Recibir y Enviar Correos",
        description:
          "Recibe códigos de verificación en segundos y envía correos con Reply-To hacia tu bandeja temporal.",
        href: "/send-temporary-email",
      },
      {
        title: "Código Abierto en Cloudflare",
        description:
          "Arquitectura serverless sobre Cloudflare Workers y D1, lista para autoalojar en tu propio dominio.",
        href: "/cloudflare-temp-email",
      },
      {
        title: "API REST Gratuita",
        description:
          "Crea bandejas y lee correos automáticamente desde Playwright, Cypress o pipelines de CI.",
        href: "/api-docs",
      },
    ],
    stepsTitle: "Cómo usar el correo temporal de Vmail",
    steps: [
      "Elige un dominio y haz clic en Crear correo temporal para generar una dirección desechable.",
      "Copia la dirección y úsala para recibir códigos de verificación o probar registros sin spam.",
      "Guarda la contraseña de recuperación si necesitas volver a entrar en la misma bandeja durante 24 horas.",
    ],
    faqTitle: "Preguntas frecuentes",
    faqs: [
      {
        question: "¿Cuánto tiempo dura un correo temporal en Vmail?",
        answer:
          "Cada bandeja dura 24 horas por defecto y puedes reiniciar la validez antes de que expire. Los correos vencidos se eliminan automáticamente.",
      },
      {
        question: "¿Puedo recuperar mi correo temporal con contraseña?",
        answer:
          "Sí. Tras recibir un mensaje, Vmail te permite guardar una contraseña firmada para reabrir la misma bandeja durante 24 horas.",
      },
      {
        question: "¿Vmail ofrece API para correo temporal?",
        answer:
          "Sí. Puedes generar hasta 3 API keys gratuitas para crear bandejas y consultar mensajes mediante nuestra API REST v1.",
      },
    ],
  },
  {
    slug: "de",
    path: "/de",
    i18nCode: "de",
    htmlLang: "de",
    hreflang: "de",
    nativeName: "Deutsch",
    title: "Vmail — Kostenlose Temporäre E-Mail mit Passwort & API",
    description:
      "Kostenlose Wegwerf-E-Mail ohne Registrierung: 24h Postfach mit Passwort-Wiederherstellung, Versand und Open-Source REST API.",
    h1: "Kostenlose Temporäre E-Mail",
    summary:
      "Vmail ist ein Open-Source-Dienst für temporäre E-Mail-Adressen auf Cloudflare Workers. Schütze deine Privatsphäre vor Spam, stelle dein Wegwerf-Postfach 24 Stunden lang per Passwort wieder her oder automatisiere E-Mail-Tests über die REST API.",
    highlights: [
      {
        title: "24h Passwort-Wiederherstellung",
        description:
          "Speichere dein signiertes Passwort, um dasselbe temporäre Postfach jederzeit wieder zu öffnen.",
        href: "/temporary-email-with-password",
      },
      {
        title: "E-Mails empfangen & senden",
        description:
          "Empfange Bestätigungscodes in Echtzeit und sende Nachrichten direkt aus dem temporären Postfach.",
        href: "/send-temporary-email",
      },
      {
        title: "Open Source auf Cloudflare",
        description:
          "Läuft vollständig serverlos auf Cloudflare Workers und D1 – auch selbst hostbar.",
        href: "/cloudflare-temp-email",
      },
      {
        title: "Kostenlose REST API",
        description:
          "Erstelle Postfächer und lese Nachrichten programmatisch für QA und CI-Pipelines.",
        href: "/api-docs",
      },
    ],
    stepsTitle: "So funktioniert die temporäre E-Mail",
    steps: [
      "Wähle eine Domain aus und klicke auf Temporäre E-Mail erstellen.",
      "Kopiere die Adresse für Verifizierungscodes oder Test-Registrierungen.",
      "Speichere das Passwort, um das Postfach innerhalb von 24 Stunden erneut zu öffnen.",
    ],
    faqTitle: "Häufig gestellte Fragen",
    faqs: [
      {
        question: "Wie lange ist eine temporäre E-Mail bei Vmail gültig?",
        answer:
          "Jedes Postfach ist 24 Stunden aktiv und kann vor Ablauf zurückgesetzt werden. Abgelaufene E-Mails werden automatisch gelöscht.",
      },
      {
        question: "Kann ich mein Wegwerf-Postfach wiederherstellen?",
        answer:
          "Ja. Mit dem signierten Wiederherstellungs-Passwort lässt sich dasselbe Postfach 24 Stunden lang wieder öffnen.",
      },
    ],
  },
  {
    slug: "ko",
    path: "/ko",
    i18nCode: "ko",
    htmlLang: "ko",
    hreflang: "ko",
    nativeName: "한국어",
    title: "Vmail — 무료 임시 이메일 (비밀번호 복구·발신·REST API 지원)",
    description:
      "가입 없이 1초 만에 무료 임시 이메일을 생성하세요. 24시간 유지되는 일회용 메일함, 비밀번호 복구, 메일 발신 및 Cloudflare Workers 기반 오픈소스 REST API를 제공합니다.",
    h1: "무료 가상 임시 이메일",
    summary:
      "Vmail은 Cloudflare Workers에서 실행되는 오픈소스 임시 이메일 서비스입니다. 개인정보 없이 일회용 주소를 생성하고 인증 메일을 실시간 수신하며, 비밀번호 복구와 무료 REST API를 활용할 수 있습니다.",
    highlights: [
      {
        title: "24시간 비밀번호 복구",
        description:
          "서명된 복구 비밀번호를 저장해 같은 임시 메일함을 다른 기기에서도 다시 열 수 있습니다.",
        href: "/temporary-email-with-password",
      },
      {
        title: "임시 메일 수신 및 발신",
        description:
          "실시간 인증 코드 수신은 물론 Reply-To가 연결된 메일 발신도 지원합니다.",
        href: "/send-temporary-email",
      },
      {
        title: "Cloudflare 오픈소스",
        description:
          "Cloudflare Workers와 D1으로 빠르고 안정적으로 동작하며 자체 도메인 호스팅도 가능합니다.",
        href: "/cloudflare-temp-email",
      },
      {
        title: "자동화용 무료 REST API",
        description:
          "QA 테스트와 CI 파이프라인에서 임시 메일을 생성하고 조회할 수 있습니다.",
        href: "/api-docs",
      },
    ],
    stepsTitle: "임시 이메일 사용 방법",
    steps: [
      "도메인을 선택하고 임시 이메일 생성 버튼을 눌러 일회용 주소를 발급받습니다.",
      "주소를 복사해 회원가입 인증 코드나 테스트 메일을 실시간으로 수신합니다.",
      "24시간 내 다시 접속해야 한다면 복구 비밀번호를 저장해 두세요.",
    ],
    faqTitle: "자주 묻는 질문",
    faqs: [
      {
        question: "임시 이메일은 얼마나 유지되나요?",
        answer:
          "기본 24시간 동안 유지되며 만료 전 유효기간을 초기화해 연장할 수 있습니다. 만료된 메일은 자동 삭제됩니다.",
      },
      {
        question: "비밀번호로 메일함을 복구할 수 있나요?",
        answer:
          "네. 메일을 수신한 뒤 발급되는 서명된 비밀번호로 24시간 동안 같은 메일함에 다시 로그인할 수 있습니다.",
      },
    ],
  },
  {
    slug: "zh",
    path: "/zh",
    i18nCode: "zh",
    htmlLang: "zh-CN",
    hreflang: "zh-Hans",
    nativeName: "简体中文",
    title: "Vmail — 免费临时邮箱（支持24小时密码恢复、发信与开源 REST API）",
    description:
      "一键免费创建临时邮箱，无需注册。支持 24 小时签名密码找回、收发邮件、多域名切换与开放 REST API，100% 运行于 Cloudflare Workers 的开源一次性邮箱。",
    h1: "免费虚拟临时邮箱",
    summary:
      "Vmail 是 100% 运行在 Cloudflare Workers 与 D1 上的开源临时邮箱服务。无需泄露真实邮箱即可即时生成一次性地址，支持 24 小时密码恢复、发信回复及面向开发者和自动化测试的免费 REST API。",
    highlights: [
      {
        title: "24 小时签名密码恢复",
        description:
          "保存邮箱恢复密码，随时跨设备重新进入同一个临时收件箱，或一键重置 24 小时有效期。",
        href: "/temporary-email-with-password",
      },
      {
        title: "支持收件与发信",
        description:
          "实时接收验证码与注册邮件，登录后还可直接以临时邮箱为 Reply-To 发送邮件。",
        href: "/send-temporary-email",
      },
      {
        title: "开源 Cloudflare Workers 架构",
        description:
          "基于 Cloudflare Email Routing + D1，免费部署到自己的域名，代码完全开源透明。",
        href: "/cloudflare-temp-email",
      },
      {
        title: "免费开放 REST API",
        description:
          "提供标准 v1 接口，轻松接入 Playwright、自动化测试脚本与 CI 流程。",
        href: "/api-docs",
      },
    ],
    stepsTitle: "如何使用临时邮箱",
    steps: [
      "选择可用后缀域名，点击“创建临时邮箱”即可立即获得一次性地址。",
      "复制地址用于接收验证码、测试注册或保护隐私，收件箱自动刷新。",
      "如需稍后继续查看邮件，收到邮件后保存恢复密码即可在 24 小时内重新登录。",
    ],
    faqTitle: "常见问题",
    faqs: [
      {
        question: "Vmail 临时邮箱的有效期是多久？",
        answer:
          "默认有效期为 24 小时，过期前可一键重置 24 小时有效期；过期邮件将由定时任务自动清理。",
      },
      {
        question: "关闭网页后如何找回之前的临时邮箱？",
        answer:
          "收到至少一封邮件后可查看并保存签名恢复密码，在 24 小时有效期内点击“已有密码？登录”即可恢复原收件箱。",
      },
      {
        question: "可以使用 API 自动创建临时邮箱和读取验证码吗？",
        answer:
          "可以。登录后可免费创建最多 3 个 API Key，调用 /api/v1 接口完成建箱、查信与删信。",
      },
    ],
  },
  {
    slug: "zh-tw",
    path: "/zh-tw",
    i18nCode: "zh-TW",
    htmlLang: "zh-Hant",
    hreflang: "zh-Hant",
    nativeName: "繁體中文",
    title: "Vmail — 免費臨時信箱・拋棄式電子郵件（支援密碼恢復、寄信與 API）",
    description:
      "免註冊一鍵建立免費臨時信箱。支援 24 小時簽章密碼恢復、收發信件、多網域切換與免費 REST API，完全運行於 Cloudflare Workers 的開源一次性信箱。",
    h1: "免費虛擬臨時信箱",
    summary:
      "Vmail 是完全運行在 Cloudflare Workers 與 D1 的開源臨時信箱服務。無須提供個人資料即可立即建立拋棄式電子郵件，支援 24 小時密碼恢復、寄信與開發者 REST API。",
    highlights: [
      {
        title: "24 小時密碼恢復",
        description:
          "保存簽章密碼即可在 24 小時內重新開啟同一個臨時信箱，或重置有效期限。",
        href: "/temporary-email-with-password",
      },
      {
        title: "支援收信與寄信",
        description:
          "即時接收驗證碼與通知信，登入帳號後亦可從臨時信箱寄出郵件並接收回覆。",
        href: "/send-temporary-email",
      },
      {
        title: "開源 Cloudflare Workers 部署",
        description:
          "採用 Cloudflare Email Routing 與 D1，免費自架到自己的網域。",
        href: "/cloudflare-temp-email",
      },
      {
        title: "免費 REST API",
        description:
          "輕鬆整合至自動化測試、Playwright 與 CI 流程。",
        href: "/api-docs",
      },
    ],
    stepsTitle: "如何使用臨時信箱",
    steps: [
      "選擇網域並點擊建立臨時信箱，立即取得拋棄式電子郵件地址。",
      "複製地址接收驗證碼或註冊信件，避免真實信箱收到垃圾郵件。",
      "若需再次使用同一個信箱，請保存系統產生的恢復密碼（有效 24 小時）。",
    ],
    faqTitle: "常見問題",
    faqs: [
      {
        question: "臨時信箱可以使用多久？",
        answer:
          "預設可使用 24 小時，到期前可手動重置有效期；過期郵件會自動刪除以保護隱私。",
      },
      {
        question: "可以重新登入同一個臨時信箱嗎？",
        answer:
          "可以。收到信件後保存恢復密碼，在 24 小時內都能重新登入查看信件。",
      },
    ],
  },
  {
    slug: "it",
    path: "/it",
    i18nCode: "it",
    htmlLang: "it",
    hreflang: "it",
    nativeName: "Italiano",
    title: "Vmail — Email Temporanea Gratis con Password e API",
    description:
      "Crea un'email temporanea gratis senza registrazione: casella usa e getta 24h con recupero password, invio email e API REST.",
    h1: "Email Temporanea Virtuale Gratis",
    summary:
      "Vmail è un servizio open-source di email temporanea basato su Cloudflare Workers. Genera un indirizzo usa e getta in un clic, recupera la casella per 24 ore con password e automatizza i test via API REST.",
    highlights: [
      {
        title: "Recupero con Password (24h)",
        description:
          "Salva la password firmata per riaprire la stessa casella temporanea o rinnovarne la durata.",
        href: "/temporary-email-with-password",
      },
      {
        title: "Ricevi e Invia Email",
        description:
          "Ricevi codici OTP in tempo reale e invia messaggi con Reply-To collegato alla tua casella.",
        href: "/send-temporary-email",
      },
      {
        title: "Open Source su Cloudflare",
        description:
          "Serverless su Cloudflare Workers e D1, pronto per il self-hosting sul tuo dominio.",
        href: "/cloudflare-temp-email",
      },
      {
        title: "API REST Gratuita",
        description:
          "Crea caselle e leggi messaggi via API per QA e automazione.",
        href: "/api-docs",
      },
    ],
    stepsTitle: "Come usare l'email temporanea",
    steps: [
      "Scegli un dominio e clicca su Crea email temporanea.",
      "Copia l'indirizzo per ricevere codici di verifica senza spam.",
      "Salva la password di recupero se vuoi riaprire la casella entro 24 ore.",
    ],
    faqTitle: "Domande frequenti",
    faqs: [
      {
        question: "Quanto dura un'email temporanea su Vmail?",
        answer:
          "Ogni casella resta attiva 24 ore ed è possibile reimpostare la scadenza prima del termine.",
      },
    ],
  },
  {
    slug: "tr",
    path: "/tr",
    i18nCode: "tr",
    htmlLang: "tr",
    hreflang: "tr",
    nativeName: "Türkçe",
    title: "Vmail — Ücretsiz Geçici E-posta (Şifre, Gönderim, API)",
    description:
      "Kayıt olmadan ücretsiz geçici e-posta oluşturun: 24 saatlik gelen kutusu, şifreyle kurtarma, e-posta gönderimi ve REST API.",
    h1: "Ücretsiz Geçici E-posta",
    summary:
      "Vmail, Cloudflare Workers üzerinde çalışan açık kaynaklı ve ücretsiz bir geçici e-posta servisidir. Anında tek kullanımlık adres oluşturun, 24 saat boyunca şifreyle geri dönün veya REST API ile testleri otomatikleştirin.",
    highlights: [
      {
        title: "24 Saat Şifreyle Kurtarma",
        description:
          "İmzalı şifrenizi kaydederek aynı geçici gelen kutusunu farklı cihazlardan yeniden açın.",
        href: "/temporary-email-with-password",
      },
      {
        title: "E-posta Alma ve Gönderme",
        description:
          "Doğrulama kodlarını anında alın ve Reply-To destekli geçici e-posta gönderin.",
        href: "/send-temporary-email",
      },
      {
        title: "Cloudflare Üzerinde Açık Kaynak",
        description:
          "Cloudflare Workers ve D1 altyapısıyla hızlı, güvenli ve kendi alan adınızda barındırılabilir.",
        href: "/cloudflare-temp-email",
      },
      {
        title: "Ücretsiz REST API",
        description:
          "QA testleri ve otomasyonlar için programatik gelen kutusu erişimi.",
        href: "/api-docs",
      },
    ],
    stepsTitle: "Geçici e-posta nasıl kullanılır?",
    steps: [
      "Bir alan adı seçin ve Geçici e-posta oluştur düğmesine tıklayın.",
      "Adresi kopyalayıp doğrulama kodlarını anında gelen kutunuzda görün.",
      "Aynı kutuya 24 saat içinde dönmek için kurtarma şifrenizi kaydedin.",
    ],
    faqTitle: "Sıkça sorulan sorular",
    faqs: [
      {
        question: "Geçici e-posta ne kadar süre aktif kalır?",
        answer:
          "Her gelen kutusu varsayılan olarak 24 saat aktiftir ve süresi dolmadan sıfırlanabilir.",
      },
    ],
  },
  {
    slug: "ru",
    path: "/ru",
    i18nCode: "ru",
    htmlLang: "ru",
    hreflang: "ru",
    nativeName: "Русский",
    title: "Vmail — Бесплатная Временная Почта с Паролем и API",
    description:
      "Создайте временную почту без регистрации: ящик на 24 часа с восстановлением по паролю, отправкой писем и открытым REST API.",
    h1: "Бесплатная Временная Почта",
    summary:
      "Vmail — сервис временной электронной почты с открытым исходным кодом на Cloudflare Workers. Создавайте одноразовые адреса мгновенно, восстанавливайте ящик по паролю в течение 24 часов и используйте бесплатный REST API.",
    highlights: [
      {
        title: "Восстановление по паролю (24ч)",
        description:
          "Сохраните подписанный пароль, чтобы снова открыть тот же временный ящик или продлить срок.",
        href: "/temporary-email-with-password",
      },
      {
        title: "Прием и отправка писем",
        description:
          "Мгновенно получайте коды подтверждения и отправляйте письма с Reply-To на ваш ящик.",
        href: "/send-temporary-email",
      },
      {
        title: "Open Source на Cloudflare",
        description:
          "Работает на Cloudflare Workers и D1, легко разворачивается на собственном домене.",
        href: "/cloudflare-temp-email",
      },
      {
        title: "Бесплатный REST API",
        description:
          "Создавайте ящики и читайте письма из автотестов и CI-пайплайнов.",
        href: "/api-docs",
      },
    ],
    stepsTitle: "Как использовать временную почту",
    steps: [
      "Выберите домен и нажмите «Создать временную почту» для мгновенного получения адреса.",
      "Скопируйте адрес для получения кодов подтверждения без спама.",
      "Сохраните пароль восстановления, чтобы вернуться в ящик в течение 24 часов.",
    ],
    faqTitle: "Частые вопросы",
    faqs: [
      {
        question: "Сколько действует временный почтовый ящик?",
        answer:
          "По умолчанию 24 часа с возможностью сбросить таймер до истечения. Просроченные письма удаляются автоматически.",
      },
    ],
  },
  {
    slug: "hi",
    path: "/hi",
    i18nCode: "hi",
    htmlLang: "hi",
    hreflang: "hi",
    nativeName: "हिन्दी",
    title: "Vmail — फ्री टेम्परेरी ईमेल (पासवर्ड रिकवरी और API)",
    description:
      "बिना साइन-अप फ्री टेम्परेरी ईमेल बनाएं: 24 घंटे का इनबॉक्स, पासवर्ड रिकवरी, ईमेल भेजने की सुविधा और Cloudflare पर REST API।",
    h1: "फ्री वर्चुअल टेम्परेरी ईमेल",
    summary:
      "Vmail एक ओपन-सोर्स टेम्परेरी ईमेल सेवा है जो पूरी तरह Cloudflare Workers पर चलती है। तुरंत डिस्पोजेबल ईमेल बनाएं, स्पैम से बचें, पासवर्ड से 24 घंटे तक इनबॉक्स रिकवर करें या REST API से ऑटोमेशन करें।",
    highlights: [
      {
        title: "24 घंटे पासवर्ड रिकवरी",
        description:
          "अपना साइन्ड पासवर्ड सेव करें और 24 घंटे के भीतर उसी टेम्परेरी इनबॉक्स को दोबारा खोलें।",
        href: "/temporary-email-with-password",
      },
      {
        title: "ईमेल प्राप्त करें और भेजें",
        description:
          "OTP और वेरिफिकेशन मेल तुरंत पाएं और Reply-To सपोर्ट के साथ ईमेल भेजें।",
        href: "/send-temporary-email",
      },
      {
        title: "Cloudflare पर ओपन सोर्स",
        description:
          "तेज और सुरक्षित सर्वरलेस आर्किटेक्चर, अपने डोमेन पर सेल्फ-होस्ट करने योग्य।",
        href: "/cloudflare-temp-email",
      },
      {
        title: "डेवलपर्स के लिए फ्री REST API",
        description:
          "QA टेस्टिंग और स्क्रिप्ट्स के लिए प्रोग्रामेटिक टेम्परेरी मेलबॉक्स API।",
        href: "/api-docs",
      },
    ],
    stepsTitle: "टेम्परेरी ईमेल कैसे उपयोग करें",
    steps: [
      "डोमेन चुनें और नया डिस्पोजेबल ईमेल बनाने के लिए क्लिक करें।",
      "ईमेल कॉपी करें और वेरिफिकेशन कोड या साइन-अप मेल तुरंत प्राप्त करें।",
      "यदि 24 घंटे में दोबारा लॉगिन करना हो, तो रिकवरी पासवर्ड सेव रखें।",
    ],
    faqTitle: "अक्सर पूछे जाने वाले प्रश्न",
    faqs: [
      {
        question: "Vmail टेम्परेरी ईमेल कितने समय तक चलता है?",
        answer:
          "प्रत्येक मेलबॉक्स 24 घंटे तक सक्रिय रहता है और समाप्ति से पहले आप इसकी अवधि रीसेट कर सकते हैं।",
      },
    ],
  },
];

// 私有部署：落地页链接的简体中文短标签
export const FEATURE_LANDING_ZH_LABELS: Record<string, string> = {
  "temporary-email-with-password": "24 小时密码找回",
  "cloudflare-temp-email": "开源 Cloudflare 架构",
  "send-temporary-email": "收发临时邮件",
  "email-testing-for-qa": "自动化测试 API",
  "custom-domain-temp-email": "自定义域名",
};

export const FEATURE_LANDINGS: readonly FeatureLandingConfig[] = [
  {
    slug: "temporary-email-with-password",
    path: "/temporary-email-with-password",
    title: "带密码的临时邮箱 — 24 小时收件箱 | Vmail",
    description:
      "跨设备重新打开你的临时邮箱。Vmail 为每个 24 小时一次性收件箱签发签名恢复密码，支持一键重置有效期。",
    h1: "带密码找回的临时邮箱",
    eyebrow: "可恢复的一次性收件箱",
    lead: "大多数一次性邮箱网站在你关闭标签页后就会把你拒之门外。Vmail 为你的临时地址提供加密签名的恢复密码，让你在 24 小时内跨浏览器、跨设备回到同一个收件箱。",
    ctaLabel: "创建可找回的邮箱",
    ctaHref: "/",
    secondaryCtaLabel: "查看 REST API",
    secondaryCtaHref: "/api-docs",
    highlights: [
      {
        title: "加密签名的邮箱令牌",
        description:
          "恢复密码是绑定你邮箱地址的 HMAC 签名令牌，无需注册账号或填写个人邮箱。",
      },
      {
        title: "24 小时滚动有效期",
        description:
          "每个邮箱保持活跃 24 小时，可在过期前点击「重置有效期」延长会话。",
      },
      {
        title: "跨设备访问收件箱",
        description:
          "在电脑上创建邮箱并保存密码，之后可在手机或其他浏览器重新打开同一个收件箱。",
      },
      {
        title: "隐私自动清理",
        description:
          "邮箱过期未续期后，已存储的邮件会由每小时运行的清理任务自动清除。",
      },
    ],
    stepsTitle: "Vmail 密码找回的工作方式",
    steps: [
      "打开 Vmail，点击「创建临时邮箱」生成一个一次性地址。",
      "收到第一封邮件后，点击收件箱工具栏的「查看密码」，复制你的签名恢复令牌。",
      "之后在任意设备点击「已有密码？登录」，粘贴令牌即可恢复邮箱并查看全部邮件。",
    ],
    comparisonTitle: "Vmail 对比普通单标签页临时邮箱",
    comparisonRows: [
      {
        capability: "关闭浏览器后重新打开收件箱",
        vmail: "支持 — 通过签名恢复密码",
        typical: "立即丢失，或仅靠 Cookie",
      },
      {
        capability: "保留时长",
        vmail: "24 小时（过期前可重置）",
        typical: "10 分钟到 1 小时",
      },
      {
        capability: "所需个人信息",
        vmail: "匿名邮箱无需任何信息",
        typical: "无，或付费升级才能保留",
      },
      {
        capability: "API 与开发者访问",
        vmail: "免费包含（最多 3 个 API Key）",
        typical: "通常付费或不可用",
      },
    ],
    faqs: [
      {
        question: "邮箱恢复密码什么时候生成？",
        answer:
          "签名邮箱令牌在你生成地址时即创建；收件箱收到第一封邮件后，「查看密码」按钮就会可用。",
      },
      {
        question: "别人能猜中我的临时邮箱密码吗？",
        answer:
          "不能。Vmail 使用由服务端密钥生成的 HMAC 签名令牌，可防止随机猜测或未经授权接管收件箱。",
      },
      {
        question: "弄丢了恢复密码怎么办？",
        answer:
          "由于匿名邮箱不收集你的个人邮箱或身份信息，丢失的恢复令牌无法重置。如果需要稍后回来查看，请务必保存密码。",
      },
    ],
  },
  {
    slug: "cloudflare-temp-email",
    path: "/cloudflare-temp-email",
    title: "Cloudflare 临时邮箱 — 开源 Workers 与 D1 | Vmail",
    description:
      "在 Cloudflare Workers、Email Routing 与 D1 上部署开源临时邮箱服务，支持多域名、REST API 与网页界面。",
    h1: "开源 Cloudflare 临时邮箱",
    eyebrow: "Cloudflare Workers + Email Routing + D1",
    lead: "借助 Cloudflare Email Routing、Workers、Durable Objects 与 D1 SQLite，在你自己的自定义域名上运行一个免服务器的一次性邮箱服务。既可使用 vmail.dev 托管版本，也能在几分钟内自托管开源代码库。",
    ctaLabel: "在线试用 Vmail",
    ctaHref: "/",
    secondaryCtaLabel: "查看 GitHub 仓库",
    secondaryCtaHref: "https://github.com/oiov/vmail",
    highlights: [
      {
        title: "100% 运行在 Cloudflare 无服务器架构",
        description:
          "来信通过 Cloudflare Email Routing 直接进入 Worker 的 email() 处理器，无需维护或修补 SMTP 服务器。",
      },
      {
        title: "D1 SQLite + Durable Objects 限流",
        description:
          "解析后的 MIME 邮件通过 Drizzle ORM 存入 Cloudflare D1，Durable Objects 负责执行公平的单邮箱与单 Key 配额。",
      },
      {
        title: "多域名与全捕获就绪",
        description:
          "在 EMAIL_DOMAIN 中配置一个或多个逗号分隔的域名，用户即可在界面或 API 中切换域名。",
      },
      {
        title: "可选 Turnstile、OAuth 与发信",
        description:
          "可接入 Cloudflare Turnstile 人机校验、GitHub/Google OAuth 管理 API Key，并通过 Cloudflare Send Email 或 Resend 发出邮件。",
      },
    ],
    stepsTitle: "4 步部署你自己的 Cloudflare 临时邮箱",
    steps: [
      "克隆 github.com/oiov/vmail，并创建一个 Cloudflare D1 数据库存储邮箱与邮件。",
      "在域名上启用 Cloudflare Email Routing，设置全捕获（Catch-All）规则指向已部署的 vmail Worker。",
      "在 .env 中配置 EMAIL_DOMAIN、MAILBOX_TOKEN_SECRET，以及可选的 Turnstile 或 OAuth 环境变量。",
      "运行 pnpm run deploy，应用 D1 迁移、构建前端资源并发布到 Cloudflare Workers。",
    ],
    comparisonTitle: "自托管 Cloudflare 上的 Vmail 对比传统邮件服务器",
    comparisonRows: [
      {
        capability: "服务器基础设施",
        vmail: "零 VPS — Cloudflare Workers + D1",
        typical: "专用 VPS + Postfix/Dovecot",
      },
      {
        capability: "月度基础成本",
        vmail: "个人使用可落在 Cloudflare 免费额度内",
        typical: "每月 5–20 美元 VPS + 维护时间",
      },
      {
        capability: "多域名支持",
        vmail: "内置于 EMAIL_DOMAIN 列表",
        typical: "需手动配置虚拟主机与 DNS",
      },
      {
        capability: "可编程 REST API",
        vmail: "内置 /api/v1，带 API Key",
        typical: "需自行开发后端",
      },
    ],
    codeBlock: {
      title: "快速自托管命令",
      language: "bash",
      code: `git clone https://github.com/oiov/vmail.git
cd vmail
pnpm install
cp .env.example .env
# 配置 D1_DATABASE_NAME、D1_DATABASE_ID、EMAIL_DOMAIN、MAILBOX_TOKEN_SECRET
pnpm run setup:check
pnpm run deploy`,
    },
    faqs: [
      {
        question: "Vmail 需要付费版 Cloudflare 套餐吗？",
        answer:
          "不需要。Vmail 面向 Cloudflare Email Routing、Workers 与 D1 设计，这些服务对个人和小团队部署都有充足的免费额度。",
      },
      {
        question: "来信 MIME 邮件如何解析？",
        answer:
          "Worker 的 email() 处理器用 postal-mime 解析原始 RFC 5322 流，校验大小与每日配额，再把结构化的 HTML 与纯文本正文存入 D1。",
      },
      {
        question: "可以用站点密码保护自托管实例吗？",
        answer:
          "可以。设置 PASSWORD 密钥后会开启全站访问门禁，仅授权团队成员能访问你的私有临时邮箱实例。",
      },
    ],
  },
  {
    slug: "send-temporary-email",
    path: "/send-temporary-email",
    title: "收发临时邮件 — 双向收件箱 | Vmail",
    description:
      "用 Vmail 临时地址收发邮件。Reply-To 会把回复路由回你的 24 小时一次性收件箱，并配有反滥用配额。",
    h1: "收发临时邮件",
    eyebrow: "双向一次性消息",
    lead: "需要回复某封邮件、或在不暴露真实收件箱的前提下主动发起对话？Vmail 允许已登录用户从活跃的临时邮箱发出邮件，所有回复都会回到这个一次性收件箱。",
    ctaLabel: "打开收件箱试发邮件",
    ctaHref: "/",
    secondaryCtaLabel: "阅读隐私政策",
    secondaryCtaHref: "/privacy",
    highlights: [
      {
        title: "自动 Reply-To 路由",
        description:
          "外发邮件把 Reply-To 设为你的活跃临时地址，收件人回复会直接落到你的 Vmail 收件箱。",
      },
      {
        title: "纯文本与 HTML 编写",
        description:
          "可在工作区内撰写干净的纯文本或排版好的 HTML 邮件，支持设置发件人显示名称。",
      },
      {
        title: "透明的每日配额与审计记录",
        description:
          "已登录账号享有每日发信配额与每分钟限流，并可在后台查看外发历史。",
      },
      {
        title: "反滥用保护投递",
        description:
          "账号鉴权与严格的每日限额维护域名信誉，确保合法邮件能够真正送达。",
      },
    ],
    stepsTitle: "如何用 Vmail 发送临时邮件",
    steps: [
      "在 Vmail 首页创建一个临时邮箱地址。",
      "点击收件箱工具栏的「发送邮件」，用 GitHub 或 Google 登录以解锁每日发信配额。",
      "填写收件人地址、主题与正文——任何回复都会进入你的临时收件箱。",
    ],
    comparisonTitle: "双向临时邮箱对比仅收信的一次性邮箱",
    comparisonRows: [
      {
        capability: "接收验证码与回复邮件",
        vmail: "实时收件箱（保留 24 小时）",
        typical: "仅收信",
      },
      {
        capability: "外发邮件",
        vmail: "支持，Reply-To 绑定你的邮箱",
        typical: "不支持",
      },
      {
        capability: "反垃圾与滥用保护",
        vmail: "OAuth 登录 + 每日/每分钟配额",
        typical: "常被主流邮件服务商拦截",
      },
      {
        capability: "外发投递记录",
        vmail: "在 /dashboard/outbound 可追踪",
        typical: "不可用",
      },
    ],
    faqs: [
      {
        question: "为什么发邮件需要登录？",
        answer:
          "匿名外发邮件极易被滥用于垃圾邮件，进而破坏所有人的送达率。要求 OAuth 登录并设每日配额，才能保证 Vmail 可靠地服务于合法的双向通信。",
      },
      {
        question: "我发出的临时邮件，回复会到哪里？",
        answer:
          "每封外发邮件都会在 Reply-To 头里带上你的活跃临时地址，只要邮箱保持活跃，回复就会直接进入你的 Vmail 收件箱。",
      },
      {
        question: "每日发信限额是多少？",
        answer:
          "每个已登录账号有每日发信配额（UTC 00:00 重置），并配每分钟限流。剩余配额可直接在写信弹窗中查看。",
      },
    ],
  },
  {
    slug: "email-testing-for-qa",
    path: "/email-testing-for-qa",
    title: "QA 与 Playwright 邮件测试的临时邮箱 API | Vmail",
    description:
      "用 Vmail 免费 REST API 与 JSON 邮件接口，在 Playwright、Cypress 与 CI 中自动化注册、OTP 与魔法链接邮件测试。",
    h1: "基于临时邮箱 API 的自动化邮件测试",
    eyebrow: "开发者与 QA 自动化",
    lead: "不要再在并行的 CI 任务之间共用一个测试收件箱。用 Vmail 的 RESTful v1 API 为每个测试用例分配独立临时邮箱，以 JSON 提取 OTP 验证码或验证链接，过期数据自动清理。",
    ctaLabel: "阅读 API 文档",
    ctaHref: "/api-docs",
    secondaryCtaLabel: "创建免费 API Key",
    secondaryCtaHref: "/dashboard/keys",
    highlights: [
      {
        title: "每个测试用例独立邮箱",
        description:
          "调用 POST /api/v1/mailboxes，可选自定义 localPart 与 expiresIn（60–86400 秒），并行测试互不冲突。",
      },
      {
        title: "结构化 JSON 邮件正文",
        description:
          "通过 GET /api/v1/mailboxes/:id/messages/:messageId 获取解析后的主题、头、纯文本与 HTML，无需 IMAP 轮询库。",
      },
      {
        title: "免费开发者额度",
        description:
          "登录后可创建最多 3 个免费 API Key，附带清晰的限流头与可预期的每日配额。",
      },
      {
        title: "适配 Playwright、Cypress 与 Python",
        description:
          "标准 HTTPS JSON 接口，支持 Bearer 令牌或 X-API-Key 鉴权，任意语言或 CI 运行器均可使用。",
      },
    ],
    stepsTitle: "端到端邮件测试流程",
    steps: [
      "登录后在 /dashboard/keys 生成免费 API Key（保存在 CI 密钥中，切勿写入公开前端代码）。",
      "在测试准备阶段 POST /api/v1/mailboxes 分配一个全新的一次性邮件地址。",
      "触发应用的注册或魔法链接流程，然后轮询 GET /api/v1/mailboxes/:id/messages，读取完整正文以断言 OTP 或链接。",
    ],
    comparisonTitle: "Vmail REST API 对比传统 IMAP / 共用测试收件箱",
    comparisonRows: [
      {
        capability: "并行测试隔离",
        vmail: "每次运行独立专用邮箱",
        typical: "共用收件箱产生竞态",
      },
      {
        capability: "协议与依赖",
        vmail: "普通 HTTPS 取数 / JSON",
        typical: "IMAP 客户端 + MIME 解析器",
      },
      {
        capability: "邮件清理",
        vmail: "自动过期 + DELETE 接口",
        typical: "需手动编写收件箱清理脚本",
      },
      {
        capability: "私有测试环境自托管选项",
        vmail: "开源 Cloudflare Workers 部署",
        typical: "仅 SaaS 或付费企业版",
      },
    ],
    codeBlock: {
      title: "Playwright / Node.js 验证邮件辅助函数",
      language: "typescript",
      code: `const API = "https://vmail.dev/api/v1";
const headers = {
  Authorization: \`Bearer \${process.env.VMAIL_API_KEY}\`,
  "Content-Type": "application/json",
};

// 1. 为本次测试创建独立邮箱
const createRes = await fetch(\`\${API}/mailboxes\`, {
  method: "POST",
  headers,
  body: JSON.stringify({ expiresIn: 3600 }),
});
const { data: mailbox } = await createRes.json();

// 2. 在注册测试中使用 mailbox.address，然后拉取邮件
const listRes = await fetch(\`\${API}/mailboxes/\${mailbox.id}/messages?limit=10\`, { headers });
const { data: messages } = await listRes.json();

// 3. 读取完整邮件正文并提取 6 位 OTP
const detailRes = await fetch(
  \`\${API}/mailboxes/\${mailbox.id}/messages/\${messages[0].id}\`,
  { headers },
);
const { data: message } = await detailRes.json();
const otp = message.text?.match(/\\b\\d{6}\\b/)?.[0];`,
    },
    faqs: [
      {
        question: "Vmail API 接受哪些鉴权头？",
        answer:
          "可在 Authorization: Bearer <API_KEY> 或 X-API-Key: <API_KEY> 中传入 API Key。API Key 务必保存在你的服务器或 CI 运行器上。",
      },
      {
        question: "测试应以多快的频率轮询来信？",
        answer:
          "生产脚本建议先采用保守的轮询间隔，并在收到 429 响应时遵守 Retry-After 头。每个邮箱每天最多接收 100 封邮件（单封最大 256 KiB）。",
      },
      {
        question: "可以为内部 QA 环境自托管 Vmail 吗？",
        answer:
          "可以。Vmail 在 Cloudflare Workers 上开源，你可以在公司测试域名上部署私有实例并自定义配额。",
      },
    ],
  },
  {
    slug: "custom-domain-temp-email",
    path: "/custom-domain-temp-email",
    title: "Cloudflare 上自定义域名的临时邮箱 | Vmail",
    description:
      "用 Vmail 与 Cloudflare Email Routing 在你自己的自定义域名上运行临时邮箱，支持多域名、私有配额与 REST API。",
    h1: "使用自有自定义域名的临时邮箱",
    eyebrow: "自定义域名与多域名支持",
    lead: "公共一次性邮箱域名常被注册表单拦截，也不适合内部测试场景。借助 Vmail 开源的 Cloudflare Workers 部署，你可以在几分钟内绑定一个或多个自定义域名，并完全掌控送达率与访问权限。",
    ctaLabel: "阅读 Cloudflare 部署指南",
    ctaHref: "/cloudflare-temp-email",
    secondaryCtaLabel: "试用托管版 Vmail",
    secondaryCtaHref: "/",
    highlights: [
      {
        title: "一份配置管理多个域名",
        description:
          "把 EMAIL_DOMAIN 设为逗号分隔的 Cloudflare 托管域名列表，网页界面与 REST API 都支持即时切换域名。",
      },
      {
        title: "零邮件服务器维护",
        description:
          "Cloudflare Email Routing 把自定义域名上的全捕获地址直接转发到 Vmail Worker 的 email() 处理器。",
      },
      {
        title: "私有团队与测试模式",
        description:
          "可选的站点密码保护与 OAuth 门禁的 API Key，让工程团队把自定义域名收件箱严格限制在内部使用。",
      },
      {
        title: "你域名上的完整 REST API",
        description:
          "在 POST /api/v1/mailboxes 中传入 domain 参数，为自动化 QA 与验证流程分配自定义域名地址。",
      },
    ],
    stepsTitle: "如何把自定义域名接入 Vmail",
    steps: [
      "把域名添加到 Cloudflare DNS，并启用 Cloudflare Email Routing。",
      "从开源 GitHub 仓库部署 Vmail，把 EMAIL_DOMAIN 设为你的自定义域名（或逗号分隔的多个域名）。",
      "在自定义域名上配置全捕获邮件路由规则，指向已部署的 Vmail Worker。",
      "从网页界面创建邮箱，或调用 POST /api/v1/mailboxes 并带上你的自定义域名。",
    ],
    comparisonTitle: "自定义域名 Vmail 对比公共一次性域名",
    comparisonRows: [
      {
        capability: "域名被拉黑风险",
        vmail: "低 — 使用你自己的专用域名",
        typical: "高 — 共用公共域名易被拦截",
      },
      {
        capability: "多域名支持",
        vmail: "通过 EMAIL_DOMAIN 配置，数量不限",
        typical: "固定域名池或付费档位",
      },
      {
        capability: "数据归属与隐私",
        vmail: "存储在你自己的 Cloudflare D1 数据库",
        typical: "存储在第三方服务器",
      },
      {
        capability: "基础设施成本",
        vmail: "运行在 Cloudflare Workers 免费/低价档位",
        typical: "每个域名按月订阅 SaaS",
      },
    ],
    codeBlock: {
      title: "在 .env / Worker 变量中配置多个自定义域名",
      language: "bash",
      code: `# 将各域名的 Cloudflare Email Routing 全捕获指向 vmail Worker
EMAIL_DOMAIN="mail.yourdomain.com,qa.yourdomain.com"
BETTER_AUTH_URL="https://mail.yourdomain.com"

# 通过 REST API 在指定自定义域名上分配邮箱
curl -X POST "https://mail.yourdomain.com/api/v1/mailboxes" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"domain":"qa.yourdomain.com","expiresIn":3600}'`,
    },
    faqs: [
      {
        question: "可以直接在托管版 vmail.dev 上使用自定义域名吗？",
        answer:
          "托管版 vmail.dev 只提供内置域名（vmail.dev 与 wemails.top）。要使用自有自定义域名，需在你的 Cloudflare 账号上自托管开源 Vmail Worker，由你掌控 DNS、Email Routing 与 D1 存储。",
      },
      {
        question: "Vmail 支持同时使用多个自定义域名吗？",
        answer:
          "支持。在 EMAIL_DOMAIN 中提供逗号分隔列表，并在每个域名上配置全捕获邮件路由，转发到同一个 Vmail Worker。",
      },
      {
        question: "可以把自定义域名临时邮箱实例限制在团队内部使用吗？",
        answer:
          "可以。设置可选的 PASSWORD 环境变量为网页界面加门禁，或要求 OAuth 登录才能使用 API Key 与外发邮件。",
      },
    ],
  },
];

export const STATIC_PAGES: Record<
  "/about" | "/privacy" | "/terms",
  { title: string; description: string; h1: string; summary: string }
> = {
  "/about": {
    title: "关于 Vmail — 基于 Cloudflare 的开源临时邮箱",
    description:
      "了解 Vmail：基于 Cloudflare Workers 与 D1 构建的开源临时邮箱服务，支持 24 小时密码找回与 REST API。",
    h1: "关于 Vmail",
    summary:
      "Vmail 是一款极速、隐私优先的虚拟临时邮箱服务，100% 运行在 Cloudflare 网络之上。",
  },
  "/privacy": {
    title: "隐私政策 — Vmail 临时邮箱",
    description:
      "阅读 Vmail 隐私政策，了解临时邮箱的数据留存、Cloudflare 存储以及过期后的自动删除规则。",
    h1: "隐私政策",
    summary:
      "Vmail 尽可能减少数据收集，并自动从 Cloudflare D1 存储中删除过期的临时邮箱。",
  },
  "/terms": {
    title: "服务条款 — Vmail 临时邮箱",
    description:
      "查阅 Vmail 服务条款、可接受使用准则，以及临时邮箱与 API 访问的使用规则。",
    h1: "服务条款",
    summary:
      "规范负责任使用 Vmail 临时邮箱地址、发件与 REST API 的相关条款。",
  },
};

export const API_DOCS_META = {
  title: "临时邮箱 API 文档 — Vmail REST API v1",
  description:
    "Vmail REST API v1 官方文档：创建一次性邮箱、游标分页列出邮件、读取完整邮件正文，并自动化 QA 测试。",
  h1: "Vmail 临时邮箱 REST API 文档",
  summary:
    "通过 Vmail 免费 REST API v1 创建一次性邮箱、游标分页列出收件、读取完整 HTML/纯文本正文，并删除邮件。",
  faqs: [
    {
      question: "How do I get a free Vmail API key?",
      answer:
        "Sign in with GitHub or Google and open Dashboard > API Keys. Each account can create up to 3 free API keys sharing the account daily quota.",
    },
    {
      question: "What endpoints are available in Vmail API v1?",
      answer:
        "POST /api/v1/mailboxes creates a mailbox, GET /api/v1/mailboxes/:id returns mailbox metadata, GET /api/v1/mailboxes/:id/messages lists messages, and GET/DELETE /api/v1/mailboxes/:id/messages/:messageId reads or deletes a message.",
    },
  ],
} as const;

const LOCALE_BY_PATH = new Map<string, SeoLocaleConfig>(
  SEO_LOCALES.map((locale) => [locale.path, locale]),
);

const LOCALE_BY_I18N = new Map<string, SeoLocaleConfig>(
  SEO_LOCALES.map((locale) => [locale.i18nCode.toLowerCase(), locale]),
);

const FEATURE_BY_PATH = new Map<string, FeatureLandingConfig>(
  FEATURE_LANDINGS.map((feature) => [feature.path, feature]),
);

export function normalizePathname(pathname: string): string {
  if (!pathname || pathname === "/") return "/";
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed || "/";
}

export function getLocaleByPath(pathname: string): SeoLocaleConfig | undefined {
  return LOCALE_BY_PATH.get(normalizePathname(pathname).toLowerCase());
}

export function getLocaleByI18nCode(code: string | undefined): SeoLocaleConfig {
  if (!code) return SEO_LOCALES[0];
  const exact = LOCALE_BY_I18N.get(code.toLowerCase());
  if (exact) return exact;
  const base = code.split("-")[0]?.toLowerCase();
  return (base ? LOCALE_BY_I18N.get(base) : undefined) ?? SEO_LOCALES[0];
}

export function getFeatureByPath(pathname: string): FeatureLandingConfig | undefined {
  return FEATURE_BY_PATH.get(normalizePathname(pathname).toLowerCase());
}

export function isPrivateAppPath(pathname: string): boolean {
  const normalized = normalizePathname(pathname).toLowerCase();
  return (
    normalized === "/dashboard" ||
    normalized.startsWith("/dashboard/") ||
    normalized === "/admin" ||
    normalized.startsWith("/admin/")
  );
}

export function resolvePublicRoute(pathname: string): PublicPageMeta {
  const normalized = normalizePathname(pathname);
  const lower = normalized.toLowerCase();

  const locale = LOCALE_BY_PATH.get(lower);
  if (locale) {
    // 私有部署：默认根路径（英文 slug ""）替换为简体中文；其余语言路由保持原样
    const zhHome = SEO_LOCALES.find((l) => l.i18nCode === "zh") ?? locale;
    const eff = locale.path === "/" ? zhHome : locale;
    return {
      kind: "home",
      // 路径保持原路由（根路径仍指向 "/"），仅文案切换为简体中文
      path: locale.path,
      canonicalPath: locale.path,
      title: eff.title,
      description: eff.description,
      htmlLang: eff.htmlLang,
      i18nCode: eff.i18nCode,
      robots: "index, follow",
      h1: eff.h1,
      summary: eff.summary,
      includeHreflang: true,
      faqs: eff.faqs,
      locale: eff,
    };
  }

  const feature = FEATURE_BY_PATH.get(lower);
  if (feature) {
    return {
      kind: "feature",
      path: feature.path,
      canonicalPath: feature.path,
      title: feature.title,
      description: feature.description,
      htmlLang: "en",
      i18nCode: "en",
      robots: "index, follow",
      h1: feature.h1,
      summary: feature.lead,
      includeHreflang: false,
      faqs: feature.faqs,
      feature,
    };
  }

  if (lower === "/api-docs") {
    return {
      kind: "api-docs",
      path: "/api-docs",
      canonicalPath: "/api-docs",
      title: API_DOCS_META.title,
      description: API_DOCS_META.description,
      htmlLang: "en",
      i18nCode: "en",
      robots: "index, follow",
      h1: API_DOCS_META.h1,
      summary: API_DOCS_META.summary,
      includeHreflang: false,
      faqs: [...API_DOCS_META.faqs],
    };
  }

  if (lower === "/about" || lower === "/privacy" || lower === "/terms") {
    const page = STATIC_PAGES[lower];
    return {
      kind: "static",
      path: lower,
      canonicalPath: lower,
      title: page.title,
      description: page.description,
      htmlLang: "en",
      i18nCode: "en",
      robots: "index, follow",
      h1: page.h1,
      summary: page.summary,
      includeHreflang: false,
    };
  }

  if (isPrivateAppPath(lower)) {
    return {
      kind: "private",
      path: normalized,
      canonicalPath: normalized,
      title: "Dashboard — Vmail",
      description: "Manage your Vmail account, API keys, and mailboxes.",
      htmlLang: "en",
      i18nCode: "en",
      robots: "noindex, nofollow",
      h1: "Vmail Dashboard",
      summary: "Manage your Vmail account, API keys, and mailboxes.",
      includeHreflang: false,
    };
  }

  return {
    kind: "not-found",
    path: normalized,
    canonicalPath: normalized,
    title: "Page Not Found — Vmail",
    description: "The requested page could not be found on Vmail.",
    htmlLang: "en",
    i18nCode: "en",
    robots: "noindex, nofollow",
    h1: "Page not found",
    summary: "The page you requested does not exist on Vmail.",
    includeHreflang: false,
  };
}

export function getCanonicalOrigin(
  betterAuthUrl: string | undefined,
  requestUrl: string,
): string {
  if (betterAuthUrl) {
    try {
      const parsed = new URL(betterAuthUrl);
      if (parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // Fall back to request origin when BETTER_AUTH_URL is unset or invalid.
    }
  }
  return new URL(requestUrl).origin;
}

export function buildHreflangLinks(
  origin: string,
): Array<{ hreflang: string; href: string }> {
  const entries = SEO_LOCALES.map((locale) => ({
    hreflang: locale.hreflang,
    href: new URL(locale.path, origin).href,
  }));
  entries.push({
    hreflang: "x-default",
    href: new URL("/", origin).href,
  });
  return entries;
}

export function buildJsonLd(page: PublicPageMeta, origin: string): object[] {
  const canonicalUrl = new URL(page.canonicalPath, origin).href;
  const orgId = `${origin}/#organization`;
  const siteId = `${origin}/#website`;
  const appId = `${origin}/#software`;

  const graph: object[] = [];

  if (page.kind === "home") {
    graph.push(
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": siteId,
        name: "Vmail",
        alternateName: "Vmail.DEV",
        url: origin,
        inLanguage: page.htmlLang,
      },
      {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "@id": appId,
        name: "Vmail",
        applicationCategory: "CommunicationApplication",
        operatingSystem: "Web",
        url: canonicalUrl,
        description: page.description,
        isAccessibleForFree: true,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        publisher: {
          "@type": "Organization",
          "@id": orgId,
          name: "Vmail.DEV",
          url: origin,
          sameAs: ["https://github.com/oiov/vmail"],
        },
      },
    );
  } else if (page.kind === "feature" || page.kind === "api-docs") {
    graph.push(
      {
        "@context": "https://schema.org",
        "@type": "TechArticle",
        headline: page.h1,
        description: page.description,
        url: canonicalUrl,
        inLanguage: page.htmlLang,
        publisher: {
          "@type": "Organization",
          "@id": orgId,
          name: "Vmail.DEV",
          url: origin,
        },
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Vmail",
            item: `${origin}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: page.h1,
            item: canonicalUrl,
          },
        ],
      },
    );
  }

  if (page.faqs && page.faqs.length > 0) {
    graph.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: page.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    });
  }

  return graph;
}

export function buildRobotsTxt(
  origin: string,
  sitePasswordEnabled = false,
): string {
  if (sitePasswordEnabled) {
    return ["User-agent: *", "Disallow: /", ""].join("\n");
  }
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /dashboard",
    "Disallow: /dashboard/",
    "Disallow: /admin",
    "Disallow: /admin/",
    "Disallow: /api/",
    "Disallow: /auth/",
    "Disallow: /config",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildSitemapXml(origin: string): string {
  const hreflangs = buildHreflangLinks(origin);
  const alternateXml = hreflangs
    .map(
      (link) =>
        `    <xhtml:link rel="alternate" hreflang="${escapeXml(link.hreflang)}" href="${escapeXml(link.href)}" />`,
    )
    .join("\n");

  const homeUrls = SEO_LOCALES.map((locale) => {
    const loc = new URL(locale.path, origin).href;
    const priority = locale.slug === "" ? "1.0" : "0.9";
    return [
      "  <url>",
      `    <loc>${escapeXml(loc)}</loc>`,
      alternateXml,
      "    <changefreq>weekly</changefreq>",
      `    <priority>${priority}</priority>`,
      "  </url>",
    ].join("\n");
  });

  const featureUrls = FEATURE_LANDINGS.map((feature) => {
    const loc = new URL(feature.path, origin).href;
    return [
      "  <url>",
      `    <loc>${escapeXml(loc)}</loc>`,
      "    <changefreq>weekly</changefreq>",
      "    <priority>0.85</priority>",
      "  </url>",
    ].join("\n");
  });

  const extraPaths: Array<{ path: string; priority: string; changefreq: string }> =
    [
      { path: "/api-docs", priority: "0.9", changefreq: "weekly" },
      { path: "/about", priority: "0.5", changefreq: "monthly" },
      { path: "/privacy", priority: "0.4", changefreq: "monthly" },
      { path: "/terms", priority: "0.4", changefreq: "monthly" },
    ];

  const extraUrls = extraPaths.map((item) => {
    const loc = new URL(item.path, origin).href;
    return [
      "  <url>",
      `    <loc>${escapeXml(loc)}</loc>`,
      `    <changefreq>${item.changefreq}</changefreq>`,
      `    <priority>${item.priority}</priority>`,
      "  </url>",
    ].join("\n");
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...homeUrls,
    ...featureUrls,
    ...extraUrls,
    "</urlset>",
    "",
  ].join("\n");
}
