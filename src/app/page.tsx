import { ChatContainer } from "@/components/chat/ChatContainer";
import { Header } from "@/components/chat/Header";

export default function HomePage() {
  return (
    <div className="flex min-h-svh flex-col">
      <Header />
      <ChatContainer />
    </div>
  );
}
