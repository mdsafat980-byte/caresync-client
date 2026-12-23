import Link from "next/link";
import { Mail, MapPin, PhoneCall } from "lucide-react";
import { Logo } from "@/components/logo";

const QUICK_LINKS = [
  { href: "/specialists", label: "Find Specialists" },
  { href: "/clinics", label: "Clinics & Departments" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact & Support" },
];

const CARE_LINKS = [
  { href: "/ai-assistant", label: "AI Health Assistant" },
  { href: "/register?role=operator", label: "Join as a Specialist" },
  { href: "/login", label: "Patient Login" },
  { href: "/dashboard/patient", label: "My Appointments" },
  { href: "/how-it-works#faq", label: "FAQs" },
];

const SOCIALS = [
  {
    label: "CareSync on X",
    href: "https://x.com/caresync",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
        <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
      </svg>
    ),
  },
  {
    label: "CareSync on Facebook",
    href: "https://facebook.com/caresync",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    ),
  },
  {
    label: "CareSync on Instagram",
    href: "https://instagram.com/caresync",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    ),
  },
];

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-card">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
            CareSync connects patients across Bangladesh with BMDC-verified specialists, private clinics and diagnostic centres — with instant slot booking, secure payments and AI-guided health triage.
          </p>
          <div className="mt-5 flex items-center gap-2">
            {SOCIALS.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.label}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary"
              >
                {social.icon}
              </a>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2">
          <h3 className="text-sm font-bold text-foreground">Quick Links</h3>
          <ul className="mt-4 space-y-2.5">
            {QUICK_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-sm text-muted-foreground transition-colors hover:text-primary dark:hover:text-accent">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="text-sm font-bold text-foreground">Care & Support</h3>
          <ul className="mt-4 space-y-2.5">
            {CARE_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-sm text-muted-foreground transition-colors hover:text-primary dark:hover:text-accent">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="text-sm font-bold text-foreground">Get in Touch</h3>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>
                CareSync Health Hub, House 12, Road 5
                <br />
                Gulshan 2, Dhaka 1212, Bangladesh
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>
                +880 9612-000-911
                <br />
                <span className="text-xs">Emergency: 999</span>
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <a href="mailto:support@caresync.com" className="hover:text-primary dark:hover:text-accent">
                support@caresync.com
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border/80 bg-background">
        <div className="container-page flex flex-col gap-4 py-6 lg:flex-row lg:items-start lg:justify-between">
          <p className="max-w-3xl text-xs leading-relaxed text-muted-foreground">
            <span className="font-semibold text-foreground">Health disclaimer:</span> CareSync is a telehealth booking platform and does not provide emergency medical services. The AI Health Assistant offers general guidance only and is not a substitute for professional medical advice, diagnosis or treatment. In a medical emergency, call 999 or visit the nearest emergency department immediately.
          </p>
          <p className="shrink-0 text-xs text-muted-foreground">© {new Date().getFullYear()} CareSync. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
