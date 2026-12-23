import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CareSync — Next-Gen Telehealth & Specialist Care Booking",
    template: "%s · CareSync",
  },
  description:
    "CareSync connects patients across Bangladesh with BMDC-verified specialists, private clinics and diagnostic centres — instant slot booking, secure SSLCommerz payments, digital prescriptions and AI-guided health triage.",
  keywords: [
    "telehealth Bangladesh",
    "online doctor consultation",
    "book specialist appointment",
    "BMDC verified doctors",
    "CareSync",
  ],
  applicationName: "CareSync",
  authors: [{ name: "CareSync" }],
  openGraph: {
    title: "CareSync — Next-Gen Telehealth & Specialist Care Booking",
    description:
      "Find verified specialists, pick a convenient slot, pay securely and receive a digital prescription — all in one place.",
    type: "website",
    siteName: "CareSync",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "CareSync — Next-Gen Telehealth & Specialist Care Booking",
    description: "Verified specialists, instant slot booking, secure payments and AI-guided triage.",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f9f8" },
    { media: "(prefers-color-scheme: dark)", color: "#06110f" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${jakarta.variable} h-full scroll-smooth antialiased`}>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <Providers>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-200 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
          >
            Skip to main content
          </a>
          <Navbar />
          <main id="main-content" className="flex flex-1 flex-col">
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
