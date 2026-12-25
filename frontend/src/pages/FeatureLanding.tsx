import { Link } from "react-router-dom";
import {
  FEATURE_LANDINGS,
  type FeatureLandingConfig,
} from "../../../shared/seo";
import { CopyButton } from "../components/CopyButton";
import { trackEvent } from "../lib/analytics";

export function FeatureLanding({ feature }: { feature: FeatureLandingConfig }) {
  const siblings = FEATURE_LANDINGS.filter((item) => item.slug !== feature.slug);
  const isExternalSecondary = feature.secondaryCtaHref?.startsWith("http");

  return (
    <main className="mx-auto w-full max-w-5xl px-5 pb-20 pt-28 text-[#1f1b3a] md:px-10">
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex items-center gap-2 text-xs text-gray-500"
      >
        <Link to="/" className="hover:text-[#1f1b3a]">
          Vmail
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-gray-600">{feature.h1}</span>
      </nav>

      <section className="rounded-2xl border border-cyan-100 bg-white/70 p-6 md:p-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-cyan-600">
          {feature.eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#1f1b3a] md:text-4xl">
          {feature.h1}
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-gray-600 md:text-base">
          {feature.lead}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            to={feature.ctaHref}
            onClick={() =>
              trackEvent("landing_cta_click", {
                slug: feature.slug,
                target: feature.ctaHref,
              })
            }
            className="rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-[#1f1b3a] transition-colors hover:bg-cyan-700"
          >
            {feature.ctaLabel}
          </Link>
          {feature.secondaryCtaLabel && feature.secondaryCtaHref && (
            isExternalSecondary ? (
              <a
                href={feature.secondaryCtaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-cyan-200 px-5 py-2.5 text-sm font-medium text-cyan-700 transition-colors hover:bg-slate-50"
              >
                {feature.secondaryCtaLabel} ↗
              </a>
            ) : (
              <Link
                to={feature.secondaryCtaHref}
                className="rounded-lg border border-cyan-200 px-5 py-2.5 text-sm font-medium text-cyan-700 transition-colors hover:bg-slate-50"
              >
                {feature.secondaryCtaLabel}
              </Link>
            )
          )}
        </div>
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-2">
        {feature.highlights.map((item) => (
          <div
            key={item.title}
            className="rounded-xl border border-cyan-100 bg-white/60 p-5"
          >
            <h2 className="text-base font-semibold text-[#1f1b3a]">{item.title}</h2>
            <p className="mt-2 text-sm leading-6 text-gray-500">
              {item.description}
            </p>
          </div>
        ))}
      </section>

      <section className="mt-10 rounded-xl border border-cyan-100 bg-white/60 p-6">
        <h2 className="text-xl font-semibold text-[#1f1b3a]">
          {feature.stepsTitle}
        </h2>
        <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-7 text-gray-600">
          {feature.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      {feature.codeBlock && (
        <section className="mt-10">
          <h2 className="mb-3 text-xl font-semibold text-[#1f1b3a]">
            {feature.codeBlock.title}
          </h2>
          <div className="relative rounded-xl border border-cyan-100 bg-slate-50 p-5">
            <div className="absolute right-3 top-3">
              <CopyButton
                text={feature.codeBlock.code}
                onCopy={() =>
                  trackEvent("api_docs_copy_code", {
                    source: feature.slug,
                  })
                }
              />
            </div>
            <pre className="overflow-x-auto pr-8 text-xs leading-6 text-gray-700">
              <code>{feature.codeBlock.code}</code>
            </pre>
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-semibold text-[#1f1b3a]">
          {feature.comparisonTitle}
        </h2>
        <div className="overflow-x-auto rounded-xl border border-cyan-100">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-gray-500">
              <tr>
                <th className="p-4">Capability</th>
                <th className="p-4 text-cyan-700">Vmail</th>
                <th className="p-4">Typical alternative</th>
              </tr>
            </thead>
            <tbody>
              {feature.comparisonRows.map((row) => (
                <tr
                  key={row.capability}
                  className="border-t border-cyan-100 bg-white/60"
                >
                  <td className="p-4 font-medium text-[#1f1b3a]">
                    {row.capability}
                  </td>
                  <td className="p-4 text-gray-700">{row.vmail}</td>
                  <td className="p-4 text-gray-500">{row.typical}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10 rounded-xl border border-cyan-100 bg-white/60 p-6">
        <h2 className="text-xl font-semibold text-[#1f1b3a]">
          Frequently asked questions
        </h2>
        <div className="mt-4 divide-y divide-[#eceaf3]">
          {feature.faqs.map((faq) => (
            <details key={faq.question} className="py-3" open>
              <summary className="cursor-pointer list-none text-sm font-medium text-[#1f1b3a]">
                {faq.question}
              </summary>
              <p className="mt-2 text-sm leading-6 text-gray-500">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="mb-4 text-lg font-semibold text-[#1f1b3a]">
          Related Vmail guides
        </h2>
        <div className="grid gap-3 md:grid-cols-3">
          {siblings.map((sibling) => (
            <Link
              key={sibling.slug}
              to={sibling.path}
              className="rounded-xl border border-cyan-100 bg-white/70 p-4 transition-colors hover:border-cyan-300"
            >
              <div className="text-sm font-semibold text-[#1f1b3a]">
                {sibling.h1}
              </div>
              <div className="mt-1 text-xs leading-5 text-gray-500">
                {sibling.eyebrow}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
