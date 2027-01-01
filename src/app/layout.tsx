import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import NotificationBell from "./notification-bell";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Stay Connect | Student housing search demo in France",
  metadataBase: new URL("https://stayconnecthousing.fr"),
  robots: { index: false, follow: false },
  description: "Explore Stay Connect, an independent student project demonstrating housing search in Paris and Île-de-France with fictional listings, filters and saved homes.",
  openGraph: {
    title: "Stay Connect | Student housing search demo in France",
    description: "An independent student project with fictional housing listings in Paris and Île-de-France.",
    siteName: "Stay Connect",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}<NotificationBell/></body>
    </html>
  );
}
