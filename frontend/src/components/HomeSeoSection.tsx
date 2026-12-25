import { Link } from "react-router-dom";
import {
  FEATURE_LANDINGS,
  FEATURE_LANDING_ZH_LABELS,
  type SeoLocaleConfig,
} from "../../../shared/seo";

export function HomeSeoSection({ locale }: { locale: SeoLocaleConfig }) {
  return (
    <section
      aria-labelledby="vmail-overview-heading"
      className="home-seo-section mx-auto w-full max-w-[760px] px-4 pb-10 pt-6 text-gray-600 md:px-6"
    >
      <div className="rounded-2xl border border-cyan-100 bg-white/70 p-6 md:p-8 shadow-sm">
        <div className="max-w-3xl">
          <h2
            id="vmail-overview-heading"
            className="text-xl font-semibold text-[#1f1b3a] md:text-2xl"
          >
            {locale.h1}
          </h2>
          <p className="mt-3 text-sm leading-7 text-[#64748b]">
            {locale.summary}
          </p>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {locale.highlights.map((item) => {
            const content = (
              <>
                <h3 className="text-sm font-semibold text-[#1f1b3a]">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-6 text-[#8a86a3]">
                  {item.description}
                </p>
              </>
            );

            return item.href ? (
              <Link
                key={item.title}
                to={item.href}
                className="block rounded-lg border border-cyan-100 bg-white/60 p-4 transition-colors hover:border-cyan-300"
              >
                {content}
              </Link>
            ) : (
              <div
                key={item.title}
                className="rounded-lg border border-cyan-100 bg-white/60 p-4"
              >
                {content}
              </div>
            );
          })}
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="rounded-lg border border-cyan-100 bg-white/60 p-5">
            <h2 className="text-base font-semibold text-[#1f1b3a]">
              {locale.stepsTitle}
            </h2>
            <ol className="mt-3 list-decimal space-y-2.5 pl-5 text-sm leading-6 text-[#64748b]">
              {locale.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="rounded-lg border border-cyan-100 bg-white/60 p-5">
            <h2 className="text-base font-semibold text-[#1f1b3a]">
              {locale.faqTitle}
            </h2>
            <div className="mt-3 divide-y divide-[#eceaf3]">
              {locale.faqs.map((faq) => (
                <details key={faq.question} className="group py-2.5">
                  <summary className="cursor-pointer list-none text-sm font-medium text-[#1f1b3a] hover:text-cyan-600">
                    {faq.question}
                  </summary>
                  <p className="mt-2 text-xs leading-6 text-[#8a86a3]">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#eceaf3] pt-5 text-xs text-[#8a86a3]">
          {FEATURE_LANDINGS.map((feature) => (
            <Link
              key={feature.slug}
              to={feature.path}
              className="hover:text-cyan-600 hover:underline"
            >
              {FEATURE_LANDING_ZH_LABELS[feature.slug] ?? feature.h1}
            </Link>
          ))}
          <Link
            to="/api-docs"
            className="hover:text-cyan-600 hover:underline"
          >
            临时邮箱 REST API
          </Link>
        </div>
      </div>
    </section>
  );
}
