import type { Metadata } from "next";
import { Manrope, Public_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { MockStoreProvider } from "@/lib/mock-store";

const manrope = Manrope({
  variable: "--font-manrope",
  weight: ["500", "700", "800"],
  subsets: ["latin"],
});

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  weight: ["500"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "De-Hoard",
  description: "Save videos now. Get the summary and one clear next step.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${publicSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-body">
        {/* Mock store: in-memory only, resets on refresh. Swap for real
            Supabase queries once Day 3's pipeline + Day 1's schema are live
            -- see docs/tasks.md. */}
        <MockStoreProvider>{children}</MockStoreProvider>
      </body>
    </html>
  );
}
