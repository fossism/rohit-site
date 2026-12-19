export type ProjectId = 'laptop-finder' | 'openqr' | 'openform' | 'foss-event-cli' | 'chaind-cli' | 'bodhya-cert-generator';

export interface Project {
  date: string;
  icon: string;
  slug: ProjectId;
  name: string;
  desc: string;
  stack?: string;
  live?: string;
  source: string;
}

export const PROJECTS: readonly Project[] = [
  {
    slug: "laptop-finder",
    date: "Aug 2026",
    icon: "M4 5h16v12H4zM2 20h20M10 11l2 2 4-5",
    name: "Laptop Finder",
    desc: "A guide to choosing a laptop based on your budget and what you’ll use it for.",
    stack: "HTML",
    live: "https://laptop-finder.pages.dev/",
    source: "https://github.com/fossism/laptop-finder",
  },
  {
    slug: "openqr",
    date: "Jul 2026",
    icon: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4v4M14 20h1M21 14h.1",
    name: "OpenQR",
    desc: "Client-side QR generator — zero tracking, real-time output, no paywalls.",
    stack: "TypeScript",
    live: "https://fossism.github.io/openqr/",
    source: "https://github.com/fossism/openqr",
  },
  {
    slug: "openform",
    date: "May 2026",
    icon: "M5 3h14v18H5zM9 8h6M9 12h6M9 16h3",
    name: "OpenForm",
    desc: "One question at a time — open-source form builder.",
    stack: "JavaScript",
    source: "https://github.com/fossism/openform",
  },
  {
    slug: "foss-event-cli",
    date: "Apr 2026",
    icon: "M3 5h18v16H3zM7 3v4M17 3v4M3 10h18M9 15l2 2 4-4",
    name: "fossmeet",
    desc: "Rust CLI for RSVPs, check-ins, feedback, and certificates.",
    stack: "Rust",
    source: "https://github.com/fossism/foss-event-cli",
  },
  {
    slug: "chaind-cli",
    date: "Mar 2026",
    icon: "M3 4h18v16H3zM7 9l3 3-3 3M13 15h4",
    name: "chaind-cli",
    desc: "A local daemon that lets scripts search messages across WhatsApp, Telegram and Matrix through a Unix socket.",
    stack: "Go · AGPL",
    source: "https://github.com/fossism/chaind-cli",
  },
  {
    slug: "bodhya-cert-generator",
    date: "Jan 2026",
    icon: "M4 3h16v14h-3M8 17H4V3M8 7h8M9 14a3 3 0 1 0 6 0 3 3 0 1 0-6 0M10 17v5l2-2 2 2v-5",
    name: "doc-gen",
    live: "https://docgen.bodhya.net/",
    desc: "A browser tool for generating certificates for event participants.",
    stack: "HTML",
    source: "https://github.com/fossism/bodhya-cert-generator",
  },
];
