export function Placeholder({ title }: { title: string }) {
  return (
    <>
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-slate-500 dark:text-slate-400">Not built yet.</p>
    </>
  )
}
