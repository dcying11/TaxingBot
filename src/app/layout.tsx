import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "她行答疑助手",
  description: "基于活动手册、FAQ 与时间线信息进行答疑",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
