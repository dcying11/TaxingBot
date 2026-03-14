import type { SuggestedQuestion } from "@/lib/types";
import { SuggestedQuestions } from "@/components/chat/SuggestedQuestions";

type WelcomeStateProps = {
  items: SuggestedQuestion[];
  onPickQuestion: (text: string) => void;
};

export function WelcomeState({ items, onPickQuestion }: WelcomeStateProps) {
  return (
    <section className="mx-auto w-full max-w-5xl rounded-[1.6rem] border border-[#efe4d2] bg-[var(--color-card)] px-5 py-6 shadow-[0_10px_24px_rgba(85,66,34,0.06)] sm:px-8 sm:py-8">
      <span className="inline-flex rounded-full border border-[#f0d6a9] bg-[#fff2d8] px-3 py-1 text-xs font-medium text-[#7a5a2e]">
        她行答疑助手
      </span>
      <h2 className="mt-3 text-[1.35rem] font-semibold leading-9 text-[var(--color-text)] sm:text-[1.7rem] sm:leading-10">
        嗨，欢迎来问我关于她行项目的问题
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-7 text-[var(--color-muted)] sm:text-base">
        你可以问我活动规则、时间安排、参与流程等内容。我会结合手册与 FAQ 给你清晰回复。
      </p>
      <div className="mt-5 border-t border-[#f3eadb] pt-4 sm:mt-6 sm:pt-5">
        <p className="mb-2 text-xs font-medium tracking-wide text-[#9a886f]">你可以这样问</p>
        <SuggestedQuestions items={items} onSelect={onPickQuestion} />
      </div>
    </section>
  );
}
