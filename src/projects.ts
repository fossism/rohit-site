/* ------------------------------------------------------------------ */
/*  Verified profile + project data                                    */
/* ------------------------------------------------------------------ */

export type ProjectId =
  | "chalo-chhathghat"
  | "chaind-cli"
  | "openqr"
  | "foss-event-cli"
  | "chhathpooja-global"
  | "laptop-finder"
  | "bodhya-cert-generator"
  | "openform"
  | "getfeedback"
  | "biharfoss";

export interface Project {
  slug: ProjectId;
  name: string;
  desc: string;
  stack?: string;
  live?: string;
  demo?: string;
  source: string;
  lead?: boolean;
  artLabel?: string;
}

export const PROJECTS: readonly Project[] = [
  {
    slug: "chalo-chhathghat",
    name: "Chalo Chhath Ghat",
    desc: "चलो छठ घाट — a five-zone 3D walk celebrating Chhath Puja Mahaparv.",
    stack: "TypeScript",
    live: "https://chalo-chhathghat.vercel.app",
    source: "https://github.com/fossism/chalo-chhathghat",
    lead: true,
    artLabel: "Pixel illustration of a Bihar sunset over the river with a wooden boat and sun reflections",
  },
  {
    slug: "chaind-cli",
    name: "chaind-cli",
    desc: "Go (AGPL) local API over a Unix socket for scripts and AI agents to search chat history and stream events from WhatsApp, Telegram, and Matrix.",
    stack: "Go · AGPL",
    demo: "https://youtu.be/zMO8yXD-v0Q",
    source: "https://github.com/fossism/chaind-cli",
    lead: true,
    artLabel: "Pixel illustration of tiny connected terminal windows bridged to a central daemon",
  },
  {
    slug: "openqr",
    name: "OpenQR",
    desc: "Client-side QR generator — zero tracking, real-time output, no paywalls.",
    stack: "TypeScript",
    live: "https://fossism.github.io/openqr/",
    source: "https://github.com/fossism/openqr",
    lead: true,
    artLabel: "Pixel illustration of a geometric QR code in warm cream, mint, and orange",
  },
  {
    slug: "foss-event-cli",
    name: "fossmeet",
    desc: "Rust CLI for RSVPs, check-ins, feedback, and certificates.",
    stack: "Rust",
    source: "https://github.com/fossism/foss-event-cli",
  },
  {
    slug: "chhathpooja-global",
    name: "Chhath Pooja Global",
    desc: "Keeping Chhath alive, everywhere.",
    stack: "TypeScript",
    live: "https://chhathpooja-global.vercel.app",
    source: "https://github.com/fossism/chhathpooja-global",
  },
  {
    slug: "laptop-finder",
    name: "Laptop Finder",
    desc: "Your laptop shouldn't be a regret anymore.",
    stack: "HTML",
    live: "https://laptop-finder.pages.dev/",
    source: "https://github.com/fossism/laptop-finder",
  },
  {
    slug: "bodhya-cert-generator",
    name: "doc-gen",
    desc: "Lightweight web tool for automating document generation.",
    stack: "HTML",
    source: "https://github.com/fossism/bodhya-cert-generator",
  },
  {
    slug: "openform",
    name: "OpenForm",
    desc: "One question at a time — open-source form builder.",
    stack: "JavaScript",
    source: "https://github.com/fossism/openform",
  },
  {
    slug: "getfeedback",
    name: "getfeedback",
    desc: "Dedicated feedback system for FOSS United events.",
    source: "https://github.com/fossism/getfeedback",
  },
  {
    slug: "biharfoss",
    name: "biharfoss",
    desc: "Promoting open source and innovation across Bihar.",
    stack: "HTML",
    source: "https://github.com/fossism/biharfoss",
  },
];
