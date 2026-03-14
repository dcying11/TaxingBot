import { cleanAssistantAnswer } from "@/lib/sanitize";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type MarkdownMessageProps = {
  content: string;
};

export function MarkdownMessage({ content }: MarkdownMessageProps) {
  return (
    <div className="markdown-message break-words text-sm leading-7 sm:text-[15px]">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{cleanAssistantAnswer(content)}</ReactMarkdown>
    </div>
  );
}
