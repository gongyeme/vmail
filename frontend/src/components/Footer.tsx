import { Link } from "react-router-dom";
import { FEATURE_LANDINGS, FEATURE_LANDING_ZH_LABELS } from "../../../shared/seo";

/**
 * 网站的页脚组件
 */
export function Footer() {
  return (
    <footer className="public-footer mx-auto mt-auto w-full max-w-[1440px] border-t border-[#eceaf3] px-5 pb-10 pt-10 text-[#475569] md:px-10">
      <div className="mb-8 flex flex-col gap-6 border-b border-[#eceaf3] pb-8 md:flex-row md:items-start md:justify-between">
        <nav
          aria-label="产品指南与法律信息"
          className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#8a86a3]"
        >
          {FEATURE_LANDINGS.map((feature) => (
            <Link
              key={feature.slug}
              to={feature.path}
              className="hover:text-[#1f1b3a]"
            >
              {FEATURE_LANDING_ZH_LABELS[feature.slug] ?? feature.h1}
            </Link>
          ))}
          <Link to="/api-docs" className="hover:text-[#1f1b3a]">
            临时邮箱 REST API
          </Link>
          <Link to="/about" className="hover:text-[#1f1b3a]">
            关于
          </Link>
          <Link to="/privacy" className="hover:text-[#1f1b3a]">
            隐私政策
          </Link>
          <Link to="/terms" className="hover:text-[#1f1b3a]">
            服务条款
          </Link>
        </nav>
      </div>

      <div className="flex flex-col items-center justify-between sm:flex-row">
        <div className="flex flex-col items-center sm:flex-row">
          <Link
            to="/"
            className="text-xl font-black leading-none select-none logo"
          >
            邮啊邮
          </Link>
          <p className="mt-4 text-sm text-[#8a86a3] sm:ml-4 sm:mt-0 sm:border-l sm:border-[#e2e8f0] sm:pl-4">
            © 2024-2026 邮啊邮 · 临时邮件服务
          </p>
        </div>
      </div>
    </footer>
  );
}
