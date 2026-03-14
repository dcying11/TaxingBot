import { useEffect, useRef } from "react";

type ChatInputProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
};

const MAX_ROWS = 6;

export function ChatInput({
  value,
  onChange,
  onSubmit,
  disabled = false,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;

    el.style.height = "auto";
    const lineHeight = 24;
    const maxHeight = MAX_ROWS * lineHeight;
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
  }, [value]);

  const canSend = value.trim().length > 0 && !disabled;

  return (
    <div className="border-t border-[var(--color-border)] bg-[var(--color-card)]/92 px-4 pb-[max(env(safe-area-inset-bottom),0.95rem)] pt-3 backdrop-blur sm:px-6 sm:pt-4">
      <div className="mx-auto w-full max-w-5xl rounded-2xl border border-[#eedfca] bg-[#fffdf8] p-2 shadow-[0_-6px_20px_rgba(72,53,23,0.05)]">
        <div className="flex items-end gap-2.5">
          <textarea
            ref={textareaRef}
            value={value}
            rows={1}
            maxLength={500}
            disabled={disabled}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                if (canSend) onSubmit();
              }
            }}
            placeholder="输入你的问题，例如：活动报名后下一步是什么？"
            className="max-h-36 min-h-11 flex-1 resize-none bg-transparent px-2.5 py-2 text-sm leading-6 text-[var(--color-text)] outline-none placeholder:text-[#baa889] sm:text-base"
          />
          <button
            type="button"
            disabled={!canSend}
            onClick={onSubmit}
            className="h-11 min-w-[78px] rounded-xl px-4 text-sm font-semibold text-[#4f3c1b] transition hover:brightness-[0.98] active:scale-[0.98] sm:min-w-[86px] sm:text-base disabled:cursor-not-allowed disabled:bg-[#f6e5c3] disabled:text-[#aa9368]"
            style={{ backgroundColor: canSend ? "#febd59" : undefined }}
          >
            发送
          </button>
        </div>
        <p className="px-1.5 pt-2 text-xs text-[var(--color-muted)]">按 Enter 发送，Shift + Enter 换行</p>
      </div>
    </div>
  );
}
