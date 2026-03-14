export function TypingIndicator() {
  return (
    <div className="max-w-[80%] rounded-2xl rounded-bl-md border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-3 shadow-[0_2px_8px_rgba(0,0,0,0.03)] sm:max-w-[80%]">
      <div className="flex items-center gap-2" aria-label="正在生成回复，请稍候…">
        <span className="h-2 w-2 animate-bounce rounded-full bg-[#f0c677] [animation-delay:-0.2s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-[#f0c677] [animation-delay:-0.1s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-[#f0c677]" />
        <span className="text-xs text-[var(--color-muted)]">正在生成回复，请稍候…</span>
      </div>
    </div>
  );
}
