import type { Metadata } from "next";
import { Cormorant_Garamond, Outfit } from "next/font/google";
import { HomeButton } from "@/components/HomeButton";
import { Providers } from "@/components/Providers";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
});

export const metadata: Metadata = {
  title: "SNN Digital | Shop. Refer. Earn. Grow.",
  description:
    "Premium e-commerce demo for SNN Digital with Referral Earning Program, partner progress and admin preview.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${outfit.variable} ${cormorant.variable} ${outfit.className} antialiased`}
      >
        <Providers>
          <div className="pb-[4.75rem]">{children}</div>
        </Providers>
        <HomeButton />
      </body>
    </html>
  );
}
