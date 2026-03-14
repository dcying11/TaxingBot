import type { SuggestedQuestion } from "@/lib/types";

type SuggestedQuestionsProps = {
  items: SuggestedQuestion[];
  onSelect: (text: string) => void;
};

export function SuggestedQuestions({
  items,
  onSelect,
}: SuggestedQuestionsProps) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onSelect(item.text)}
          className="min-h-11 rounded-full border border-[#f0d5a3] bg-[#fff8ea] px-3.5 py-2 text-left text-sm text-[#7a5a2e] transition hover:-translate-y-px hover:border-[#ecba63] hover:bg-[#fff2db] active:translate-y-0 active:bg-[#fdecc8]"
        >
          {item.text}
        </button>
      ))}
    </div>
  );
}
