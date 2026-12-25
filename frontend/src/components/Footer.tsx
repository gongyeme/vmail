import { Link } from "react-router-dom";
import Twitter from "./icons/Twitter.tsx";
import GitHub from "./icons/GitHub.tsx";
import MailIcon from "./icons/MailIcon.tsx";
import { FEATURE_LANDINGS, SEO_LOCALES } from "../../../shared/seo";

/**
 * 网站的页脚组件
 */
export function Footer() {
  return (
    <footer className="public-footer mx-auto mt-auto w-full max-w-[1440px] border-t border-[#eceaf3] px-5 pb-10 pt-10 text-[#475569] md:px-10">
      <div className="mb-8 flex flex-col gap-6 border-b border-[#eceaf3] pb-8 md:flex-row md:items-start md:justify-between">
        <nav
          aria-label="Product guides and legal"
          className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#8a86a3]"
        >
          {FEATURE_LANDINGS.map((feature) => (
            <Link
              key={feature.slug}
              to={feature.path}
              className="hover:text-[#1f1b3a]"
            >
              {feature.h1}
            </Link>
          ))}
          <Link to="/api-docs" className="hover:text-[#1f1b3a]">
            API Docs
          </Link>
          <Link to="/about" className="hover:text-[#1f1b3a]">
            About
          </Link>
          <Link to="/privacy" className="hover:text-[#1f1b3a]">
            Privacy
          </Link>
          <Link to="/terms" className="hover:text-[#1f1b3a]">
            Terms
          </Link>
        </nav>

        <nav
          aria-label="Languages"
          className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-[#8a86a3] md:max-w-md md:justify-end"
        >
          {SEO_LOCALES.map((locale) => (
            <Link
              key={locale.path}
              to={locale.path}
              hrefLang={locale.hreflang}
              className="hover:text-[#1f1b3a]"
            >
              {locale.nativeName}
            </Link>
          ))}
        </nav>
      </div>

      <div className="flex flex-col items-center justify-between sm:flex-row">
        <div className="flex flex-col items-center sm:flex-row">
          <Link
            to="/"
            className="text-xl font-black leading-none select-none logo"
          >
            VMAIL.DEV
          </Link>
          <p className="mt-4 text-sm text-[#8a86a3] sm:ml-4 sm:mt-0 sm:border-l sm:border-[#e2e8f0] sm:pl-4">
            © 2024-2026 Products of{" "}
            <a
              className="font-semibold underline hover:text-[#1f1b3a]"
              href="https://www.oiov.dev"
              target="_blank"
              rel="noopener noreferrer"
            >
              oiov
            </a>
            .
          </p>
        </div>
        <div className="mt-4 inline-flex justify-center space-x-5 sm:ml-auto sm:mt-0 sm:justify-start">
          {/* 社交媒体和联系方式链接 */}
          <a
            href="https://like.do"
            target="_blank"
            rel="noopener noreferrer"
            title="LikeDo"
            className="scale-[1.2] text-[#8a86a3] hover:text-[#1f1b3a]"
          >
            <img src="/likedo.svg" alt="LikeDo" className="h-6 w-6" />
          </a>
          <a
            href="https://attachready.com"
            target="_blank"
            rel="noopener noreferrer"
            title="AttachReady"
            className="scale-[1.1] text-[#8a86a3] hover:text-[#1f1b3a]"
          >
            <img
              src="/attachready.png"
              alt="AttachReady"
              className="h-6 w-6 rounded-full"
            />
          </a>
          <a
            href="mailto:hi@oiov.dev"
            title="Email"
            className="text-[#8a86a3] hover:text-[#1f1b3a]"
          >
            <MailIcon className="h-6 w-6" />
          </a>
          <a
            href="https://twitter.com/yesmoree"
            target="_blank"
            rel="noopener noreferrer"
            title="Twitter"
            className="text-[#8a86a3] hover:text-[#1f1b3a]"
          >
            <Twitter />
          </a>
          <a
            href="https://github.com/oiov/vmail"
            target="_blank"
            rel="noopener noreferrer"
            title="Github"
            className="text-[#8a86a3] hover:text-[#1f1b3a]"
          >
            <GitHub />
          </a>
        </div>
      </div>
    </footer>
  );
}
