import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "لوحة القادة",
  robots: { index: false, follow: false },
};

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh flex-col bg-parchment/60">{children}</div>;
}
