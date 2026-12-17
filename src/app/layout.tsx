import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/AppProviders";

const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  variable: "--font-arabic",
  weight: ["400", "500", "600", "700"],
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "TutorLink | منصة الدروس الخصوصية في الجزائر",
  description:
    "منصة تعليمية احترافية لربط أساتذة الدروس الخصوصية بالتلاميذ وأوليائهم في جميع ولايات الجزائر حسب المادة والمستوى والبلدية.",
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={`${arabic.variable} ${jakarta.variable}`} suppressHydrationWarning>
      <head>
        <script
          // Apply the saved theme before first paint to avoid a light flash.
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("tutorlink_dark")==="1"){document.documentElement.classList.add("dark")}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen antialiased role-guest">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
