import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SNN Digital Admin",
  description: "Private operations console for SNN Digital.",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="admin-app">{children}</div>;
}
