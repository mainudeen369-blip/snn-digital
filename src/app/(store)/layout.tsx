import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

export default function StoreLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <div className="noise" aria-hidden />
      <Header />
      <main className="relative z-10 min-h-[70vh]">{children}</main>
      <Footer />
    </>
  );
}
