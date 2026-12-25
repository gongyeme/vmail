import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-5 pb-20 pt-32 text-center text-[#1f1b3a]">
      <p className="text-sm font-mono uppercase tracking-widest text-cyan-600">
        404
      </p>
      <h1 className="mt-2 text-3xl font-semibold">Page not found</h1>
      <p className="mt-3 text-sm leading-6 text-gray-500">
        The page you requested does not exist on Vmail.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700"
        >
          Open temporary inbox
        </Link>
        <Link
          to="/api-docs"
          className="rounded-xl border border-cyan-200 px-5 py-2.5 text-sm font-medium text-cyan-700 hover:bg-slate-50"
        >
          API documentation
        </Link>
      </div>
    </main>
  );
}
