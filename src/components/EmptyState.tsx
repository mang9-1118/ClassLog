export function EmptyState({ emoji, title }: { emoji: string; title: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card/50 px-6 py-12 text-center">
      <span className="text-5xl" aria-hidden>{emoji}</span>
      <p className="font-medium text-muted-foreground">{title}</p>
    </div>
  )
}
