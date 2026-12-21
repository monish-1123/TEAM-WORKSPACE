import Link from "next/link";

export default function NotFound() {
  return (
    <div className="rounded-xl border border-zinc-200 p-8 text-center dark:border-zinc-800">
      <h1 className="text-lg font-semibold">Not found</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">That page doesn&apos;t exist, or you can&apos;t see it.</p>
      <Link href="/dashboard" className="mt-4 inline-block text-sm font-medium text-indigo-600">Back to dashboard</Link>
    </div>
  );
}
