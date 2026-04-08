import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "本地大模型聊天",
  description: "基于 Ollama 的本地化大语言模型前端",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh" className="dark">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
