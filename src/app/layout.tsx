import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RepoDiff Auditor",
  description: "Local-first repository comparison, dependency analysis, and license auditing.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full dark">
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
