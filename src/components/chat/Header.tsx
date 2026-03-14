import { BrandLogo } from "@/components/chat/BrandLogo";

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-[var(--color-border)] bg-[var(--color-card)]/96 backdrop-blur">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
          <BrandLogo />
          <div className="min-w-0">
            <h1 className="truncate text-[15px] font-semibold text-[var(--color-text)] sm:text-lg">
              她行答疑助手
            </h1>
            <p className="mt-0.5 truncate text-xs text-[var(--color-muted)] sm:text-sm">
              基于活动手册、FAQ 与时间线信息进行答疑
            </p>
          </div>
        </div>
        <span className="inline-flex h-7 items-center rounded-full border border-[#f2dfbf] bg-[#fff8eb] px-2.5 text-[11px] text-[#84673e] sm:h-8 sm:px-3 sm:text-xs">
          在线答疑
        </span>
      </div>
    </header>
  );
}
