import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export function StaticPageShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-4xl px-5 pb-20 pt-28 text-gray-600 md:px-10">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold text-[#1f1b3a]">{title}</h1>
        <Link
          to="/"
          className="text-sm text-cyan-600 hover:underline"
        >
          ← Back to inbox
        </Link>
      </div>
      <div className="rounded-2xl border border-cyan-100 bg-white/70 p-6 text-sm leading-7 text-gray-600 md:p-8">
        {children}
      </div>
    </main>
  );
}
