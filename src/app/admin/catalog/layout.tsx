import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SNN Digital Admin Catalog",
  description: "How to use every website screen and every Admin screen.",
  robots: { index: false, follow: false },
};

export default function AdminCatalogLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
