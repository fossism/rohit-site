import "./panels.css";
import "./terminal.css";
import { PROJECTS, type Project, type ProjectId } from "./projects";

/* ------------------------------------------------------------------ */
/*  Profile links                                                     */
/* ------------------------------------------------------------------ */

const LINKS = {
  github: "https://github.com/fossism",
  repos: "https://github.com/fossism?tab=repositories",
  bodhyaOrg: "https://github.com/Bodhya-Community",
  fossUnitedOrg: "https://github.com/fossunited",
  fossUnited: "https://fossunited.org/u/fossrohit",
  blog: "https://imrohit.bearblog.dev/",
  post: "https://imrohit.bearblog.dev/why-bihar-needs-strong-technical-internship-opportunities/",
  linkedin: "https://www.linkedin.com/in/rohitfoss",
  x: "https://x.com/rohitdotx",
  clubs: "https://github.com/fossism/clubsgecsheikhpura",
  biharfoss: "https://github.com/fossism/biharfoss",
  fossEventCli: "https://github.com/fossism/foss-event-cli",
} as const;

interface TimelineEntry {
  date: string;
  kind: "role" | "volunteer" | "talk" | "writing";
  kindLabel: string;
  title: string;
  meta: string;
  href?: string;
  linkLabel?: string;
}

const TIMELINE: readonly TimelineEntry[] = [
  {
    date: "Active",
    kind: "role",
    kindLabel: "Core Team",
    title: "FOSS Club, Government Engineering College, Sheikhpura",
    meta: "Building campus open-source culture with friends and fellow students.",
  },
  {
    date: "Active",
    kind: "role",
    kindLabel: "Core Team",
    title: "FOSS United Bihar",
    meta: "Helping run city community meetups and open-source gatherings across Bihar.",
  },
  {
    date: "26–27 Sep 2026",
    kind: "volunteer",
    kindLabel: "Volunteer",
    title: "IndiaFOSS 2026",
    meta: "NIMHANS Convention Centre, Bengaluru.",
  },
  {
    date: "03 Aug 2026",
    kind: "talk",
    kindLabel: "Lightning Talk",
    title: "Digital Commons and Open Model",
    meta: "FOSS Meetup Katihar · KEC Katihar.",
  },
  {
    date: "25 Jul 2026",
    kind: "talk",
    kindLabel: "Talk",
    title: "Digital Commons and Public AI",
    meta: "Government Engineering College, Sheikhpura.",
  },
  {
    date: "09 Dec 2025",
    kind: "writing",
    kindLabel: "Essay",
    title: "Why Bihar Needs Strong Technical Internship Opportunities?",
    meta: "Published on imrohit.bearblog.dev.",
    href: LINKS.post,
    linkLabel: "Read essay",
  },
];

/* ------------------------------------------------------------------ */
/*  Hand-crafted SVG pixel art renderer                                */
/* ------------------------------------------------------------------ */

const SVG_NS = "http://www.w3.org/2000/svg";

function createPixelSvg(
  doc: Document,
  rows: readonly string[],
  palette: Readonly<Record<string, string>>,
  className: string,
  ariaLabel?: string,
): SVGSVGElement {
  const height = rows.length;
  const width = rows[0]?.length ?? 1;
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("shape-rendering", "crispEdges");
  svg.setAttribute("class", className);
  if (ariaLabel) {
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", ariaLabel);
  } else {
    svg.setAttribute("aria-hidden", "true");
  }

  for (let y = 0; y < height; y += 1) {
    const row = rows[y] ?? "";
    let x = 0;
    while (x < row.length) {
      const ch = row[x] ?? ".";
      const color = palette[ch];
      if (!color) {
        x += 1;
        continue;
      }
      let end = x + 1;
      while (end < row.length && row[end] === ch) end += 1;
      const rect = doc.createElementNS(SVG_NS, "rect");
      rect.setAttribute("x", String(x));
      rect.setAttribute("y", String(y));
      rect.setAttribute("width", String(end - x));
      rect.setAttribute("height", "1");
      rect.setAttribute("fill", color);
      svg.appendChild(rect);
      x = end;
    }
  }

  return svg;
}

/* Pixel art matching the 3D CRT penguin (src/scene/crtScreen.ts) */
const CRT_PENGUIN_ROWS: readonly string[] = [
  "..........DDDDDD..........",
  "........DDKKKKKKDD........",
  ".......DKKKKKKKKKKD.......",
  "......DKKKWWKKWWKKKD......",
  "......DKKWEEWWEEWKKD......",
  "......DKKWEEWWEEWKKD......",
  "......DKKWWWWWWWWKKD......",
  "......DKKWBBBBBBWKKD......",
  ".......DKBBBBBBBBKD.......",
  "......DKKKBBBBBBKKKD......",
  ".....DMKKKKBBBBKKKKMD.....",
  "....DMMKKWWWHHWWWKKMMD....",
  "...DMMKKWWWHHHHWWWKKMMD...",
  "..DMMKKWWWHHHHHHWWWKKMMD..",
  "..DMKKKWWWHHHHHHWWWKKKMD..",
  "..DMKKKWWWHHHHHHWWWKKKMD..",
  "...DMKKWWWHHHHHHWWWKKMD...",
  "....DKKKWWWHHHHWWWKKKD....",
  ".....DKKKWWWWWWWWKKKD.....",
  "....FFFFFFDKKKKDFFFFFF....",
  "...FFFFFFFFDDDDFFFFFFFF...",
  "....FFFFFF......FFFFFF....",
];

const CRT_PENGUIN_PALETTE: Readonly<Record<string, string>> = {
  D: "#22694d",
  K: "#0c241b",
  M: "#2fa876",
  W: "#72f4b8",
  H: "#c9ffe5",
  B: "#f4ce72",
  F: "#e9b856",
  E: "#071a12",
};

/* 32x22 Work exhibition plates — near-black ground, cream / mint / orange */
const ART_PALETTE: Readonly<Record<string, string>> = {
  k: "#0c0d0b", // near-black ground
  w: "#f2ede1", // warm cream
  s: "#b9b2a4", // soft cream
  g: "#3b3a35", // charcoal silhouette / muted bracket
  m: "#8dffcc", // bright mint
  t: "#319970", // mid mint
  d: "#143d2e", // deep water mint
  o: "#ff5a1f", // signature orange
  a: "#ff9b54", // warm amber-orange
  r: "#8c2b0a", // ember horizon
  e: "#381408", // dusk wash
  n: "#1a0b06", // upper dusk tint
};

/* Chalo Chhath Ghat: Bihar sunset over the river with ghat diyas, boat & reflections */
const CHHATH_ART: readonly string[] = [
  "kkkkkkkkkkkkkskkkkkkkkkkkkkkkkkk",
  "kkkkkskkkkkkkkkkkkkkkkkkskkkkkkk",
  "kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk",
  "nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn",
  "nnnnnnnnnnnnnnoorrnnnnnnnnnnnnnn",
  "eeeeeeeeeeeerowwooreeeeeeeeeeeee",
  "eeeeeeeeeeerawwwwaareeeeeeeeeeee",
  "rrrrrrrrrroawwwwwwaorrrrrrrrrrrr",
  "gggggrrrrroawwwwwwaorrrrrrrrrrrr",
  "gggggggrrraoaawwaaoorrrrrrrrrrrr",
  "ggagggaggrrooooooooorrrrrrrrrggg",
  "ggogggoggrrrrrrrrrrrrrrrrrrrrggg",
  "ddddddtttttoaaaaaaottttddddddddd",
  "kkkkkkkkkkkawwwwwwakkkskkkkkkkkk",
  "kkkkttkkkkkkoaaaaoookkkkwkkkkkkk",
  "kkkkkkkkkkkkkwwwwkkkwsssssssswkk",
  "kttkkkkkkkkkkkaaakkkksssssssskkk",
  "kkkkkkkkkktttkwwkttkkkktttkkkkkk",
  "kkkkkkkkkkkkkaooakkkkkkkkkkkkkkk",
  "kddkkkkkkkkkktookkkkkkkdddkkkkkk",
  "kkkkkkkkkkkookkkookkkkkkkkkkkkkk",
  "kkkkkkkkkkkddkkkkddkkkkkkkkkddkk",
];

/* chaind-cli: tiny connected terminals bridged to a central Unix socket daemon */
const CHAIND_ART: readonly string[] = [
  "gkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkg",
  "kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk",
  "kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk",
  "kkmmmmmmmmmkkkkkkkkkkkkkkkkkkkkk",
  "kkmtttttttmkkkkkkkkkkkkkkkkkkkkk",
  "kkmkkkkkkkmkkkkkkmmmmmmmmmmmmmkk",
  "kkmkwswswkmttttttmkskokwkkkkkmkk",
  "kkmkkkkkkkmkktkkkmmmmmmmmmmmmmkk",
  "kkmmmmmmmmmkkskkkmkkkkkkkkkkkmkk",
  "kkkkkkkkkkkkktkkkmkwkswswswkkmkk",
  "kkkkkkkkkkkkkttttmkwkkkkkkkkkmkk",
  "kkkkkkkkkkkkkkkkkmkwkswkwosokmkk",
  "kkkkkkkkkkkkkaaaamkwkkkkkkkkkmkk",
  "kkoooooooookkakkkmkwkswswkkokmkk",
  "kkorrrrrrrokkskkkmkkkkkkkkkkkmkk",
  "kkokkkkkkkokkskkkmkkkkkwkkkkkmkk",
  "kkokwswswkoooookkmmmmmmmmmmmmmkk",
  "kkokkkkkkkokkkkkkkkkkkkkkkkkkkkk",
  "kkoooooooookkkkkkkkkkkkkkkkkkkkk",
  "kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk",
  "kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk",
  "gkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkg",
];

/* OpenQR: balanced QR-like pixel matrix with cream/mint/orange finder eyes */
const OPENQR_ART: readonly string[] = [
  "gkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkg",
  "kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk",
  "kkkkkkwwwwwwwkwkwkwwwwwwwkkkkkkk",
  "kkkkkkwkkkkkwkskmkwkkkkkwkkkkkkk",
  "kkkkkkwkmmmkwkwkskwkoookwkkkkkkk",
  "kkkkkkwkmmmkwkmkwkwkoookwkkkkkkk",
  "kkkkkkwkmmmkwkskskwkoookwkkkkkkk",
  "kkkkkkwkkkkkwkwkwkwkkkkkwkkkkkkk",
  "kkkkkkwwwwwwwkwkwkwwwwwwwkkkkkkk",
  "kkkkkkkkkkkkkskskskkkkkkkkkkkkkk",
  "kkkkkkwkmmkwokwkwkskwwkwwkkkkkkk",
  "kkkkkkskkwkwkkmmwkwkskokwkkkkkkk",
  "kkkkkkwkwowkwwwkskwwkskkwkkkkkkk",
  "kkkkkkskkskkmkwkwwkskwkskkkkkkkk",
  "kkkkkkwwwwwwwkskskwkoowwwkkkkkkk",
  "kkkkkkwkkkkkwkwkskskkskokkkkkkkk",
  "kkkkkkwkwwwkwkmkwkwwwkwwskkkkkkk",
  "kkkkkkwkwwwkwkskwwkskkmmwkkkkkkk",
  "kkkkkkwkwwwkwkwkskkwwkskwkkkkkkk",
  "kkkkkkwkkkkkwkskmkwwokwwskkkkkkk",
  "kkkkkkwwwwwwwkwkwkwkwwkwwkkkkkkk",
  "gkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkg",
];

function createProjectArt(doc: Document, slug: ProjectId, label: string): SVGSVGElement | null {
  if (slug === "chalo-chhathghat") {
    return createPixelSvg(doc, CHHATH_ART, ART_PALETTE, "ex-art", label);
  }
  if (slug === "chaind-cli") {
    return createPixelSvg(doc, CHAIND_ART, ART_PALETTE, "ex-art", label);
  }
  if (slug === "openqr") {
    return createPixelSvg(doc, OPENQR_ART, ART_PALETTE, "ex-art", label);
  }
  return null;
}

/* ------------------------------------------------------------------ */
/*  Entry point                                                        */
/* ------------------------------------------------------------------ */

export function renderPanel(
  el: HTMLElement,
  id: string,
  open: (id: string) => void,
): () => void {
  el.replaceChildren();
  if (id === "terminal") return renderTerminal(el, open);
  if (id === "work" || id === "community" || id === "about") {
    return renderInfoPanel(el, id, open);
  }
  return renderInfoPanel(el, "about", open);
}

/* ------------------------------------------------------------------ */
/*  DOM helpers for editorial exhibition panels                        */
/* ------------------------------------------------------------------ */

function el<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function extLink(
  doc: Document,
  href: string,
  label: string,
  className?: string,
): HTMLAnchorElement {
  const a = doc.createElement("a");
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  if (className) a.className = className;
  a.textContent = label;
  return a;
}

function internalLink(
  doc: Document,
  panelId: string,
  label: string,
  className?: string,
): HTMLAnchorElement {
  const a = doc.createElement("a");
  a.href = `#${panelId}`;
  a.setAttribute("data-open-panel", panelId);
  if (className) a.className = className;
  a.textContent = label;
  return a;
}

function actionLink(
  doc: Document,
  href: string,
  label: string,
  opts?: { primary?: boolean; internal?: boolean },
): HTMLAnchorElement {
  const cls = opts?.primary ? "ex-action-link ex-action-link--primary" : "ex-action-link";
  const a = opts?.internal ? internalLink(doc, href, "", cls) : extLink(doc, href, "", cls);
  const text = el(doc, "span", "", label);
  const arrow = el(doc, "span", "ex-action-arrow", opts?.internal ? "→" : "↗");
  arrow.setAttribute("aria-hidden", "true");
  a.append(text, arrow);
  return a;
}

function sectionHead(doc: Document, title: string, count?: string): HTMLDivElement {
  const head = el(doc, "div", "ex-section-head");
  head.append(el(doc, "h3", "ex-section-title", title));
  if (count) head.append(el(doc, "span", "ex-section-count", count));
  return head;
}

function readableUrl(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

/* ------------------------------------------------------------------ */
/*  Work exhibition panel                                              */
/* ------------------------------------------------------------------ */

function buildWork(doc: Document, root: HTMLElement): void {
  const intro = el(doc, "header", "ex-intro");
  intro.append(
    el(doc, "p", "ex-kicker", "Selected builds"),
    el(doc, "p", "ex-lead", "From a village courtyard to the Ganga, 600 metres fit inside a browser."),
    el(
      doc,
      "p",
      "ex-sub",
      "A mix of 3D scenes, local Unix-socket daemons, Rust CLIs, and small browser tools — all public under @fossism.",
    ),
  );
  root.append(intro);

  const leads = PROJECTS.filter((p) => p.lead);
  const rest = PROJECTS.filter((p) => !p.lead);

  const leadSection = el(doc, "section", "ex-section");
  const list = el(doc, "ol", "ex-features");

  leads.forEach((p, idx) => {
    const item = el(doc, "li", "ex-feature");
    const primaryHref = p.live ?? p.demo ?? p.source;

    const artLink = extLink(doc, primaryHref, "", "ex-art-link");
    artLink.setAttribute(
      "aria-label",
      `${p.name} — ${p.live ? "open live site" : p.demo ? "watch demo video" : "view source"}`,
    );
    const svg = createProjectArt(doc, p.slug, p.artLabel ?? p.name);
    if (svg) artLink.append(svg);

    const body = el(doc, "div", "ex-feature-body");
    const meta = el(doc, "div", "ex-feature-meta");
    meta.append(el(doc, "span", "ex-num", String(idx + 1).padStart(2, "0")));
    if (p.stack) {
      meta.append(el(doc, "span", "ex-sep", "/"), el(doc, "span", "", p.stack));
    }

    const title = el(doc, "h3", "ex-feature-title");
    title.append(extLink(doc, primaryHref, p.name));

    const desc = el(doc, "p", "ex-feature-desc", p.desc);

    const links = el(doc, "div", "ex-feature-links");
    if (p.live) {
      links.append(actionLink(doc, p.live, "Live site", { primary: true }));
      links.append(actionLink(doc, p.source, "Source"));
    } else if (p.demo) {
      links.append(actionLink(doc, p.demo, "Watch demo", { primary: true }));
      links.append(actionLink(doc, p.source, "Source"));
    } else {
      links.append(actionLink(doc, p.source, "Source", { primary: true }));
    }

    body.append(meta, title, desc, links);
    item.append(artLink, body);
    list.append(item);
  });

  leadSection.append(list);
  root.append(leadSection);

  const indexSection = el(doc, "section", "ex-section");
  indexSection.append(sectionHead(doc, "More tools & index", String(rest.length).padStart(2, "0")));
  const indexList = el(doc, "ul", "ex-index");

  for (const p of rest) {
    const row = el(doc, "li", "ex-index-row");
    const name = el(doc, "div", "ex-index-name");
    name.append(extLink(doc, p.live ?? p.source, p.name));
    const desc = el(doc, "div", "ex-index-desc", p.desc);
    const links = el(doc, "div", "ex-index-links");
    if (p.live) links.append(extLink(doc, p.live, "Live ↗", "ex-index-link"));
    links.append(extLink(doc, p.source, "Source ↗", "ex-index-link"));
    row.append(name, desc, links);
    indexList.append(row);
  }

  indexSection.append(indexList);
  root.append(indexSection);

  const foot = el(doc, "footer", "ex-foot");
  foot.append(el(doc, "p", "ex-foot-note", "Run github or projects in the terminal for clickable links."));
  const footLinks = el(doc, "div", "ex-foot-links");
  footLinks.append(
    actionLink(doc, LINKS.repos, "All repos"),
    actionLink(doc, "terminal", "Terminal", { internal: true }),
  );
  foot.append(footLinks);
  root.append(foot);
}

/* ------------------------------------------------------------------ */
/*  Community exhibition panel                                         */
/* ------------------------------------------------------------------ */

function buildCommunity(doc: Document, root: HTMLElement): void {
  const intro = el(doc, "header", "ex-intro");
  intro.append(
    el(doc, "p", "ex-kicker ex-kicker--mint", "FOSS in Bihar"),
    el(
      doc,
      "p",
      "ex-lead",
      "I volunteer in India's free and open source community — campus clubs, meetups, and talks.",
    ),
  );
  root.append(intro);

  const tlSection = el(doc, "section", "ex-section");
  const head = el(doc, "div", "ex-section-head");
  head.append(el(doc, "h3", "ex-section-title", "Roles & talks"));
  const legend = el(doc, "div", "ex-legend");
  for (const [cls, label] of [
    ["ex-legend-swatch--role", "Role"],
    ["ex-legend-swatch--talk", "Talk"],
    ["", "Writing"],
  ] as const) {
    const item = el(doc, "span", "ex-legend-item");
    item.append(el(doc, "span", cls ? `ex-legend-swatch ${cls}` : "ex-legend-swatch"), label);
    legend.append(item);
  }
  head.append(legend);
  tlSection.append(head);

  const timeline = el(doc, "ol", "ex-timeline");
  for (const entry of TIMELINE) {
    const li = el(doc, "li", `ex-tl-item ex-tl-item--${entry.kind}`);
    const date = el(doc, "time", "ex-tl-date", entry.date);
    const rail = el(doc, "div", "ex-tl-rail");
    rail.setAttribute("aria-hidden", "true");
    rail.append(el(doc, "span", "ex-tl-node"));

    const body = el(doc, "div", "ex-tl-body");
    body.append(
      el(doc, "span", "ex-tl-kind", entry.kindLabel),
      el(doc, "p", "ex-tl-title", entry.title),
      el(doc, "p", "ex-tl-meta", entry.meta),
    );
    if (entry.href && entry.linkLabel) {
      const link = actionLink(doc, entry.href, entry.linkLabel, { primary: true });
      link.classList.add("ex-tl-link");
      body.append(link);
    }

    li.append(date, rail, body);
    timeline.append(li);
  }
  tlSection.append(timeline);
  root.append(tlSection);

  const projSection = el(doc, "section", "ex-section");
  projSection.append(sectionHead(doc, "Community repos", "03"));
  const indexList = el(doc, "ul", "ex-index");
  for (const p of [
    {
      name: "fossmeet",
      desc: "Rust CLI for RSVPs, check-ins, feedback, and certificates.",
      source: LINKS.fossEventCli,
    },
    {
      name: "biharfoss",
      desc: "Promoting open source and innovation across Bihar.",
      source: LINKS.biharfoss,
    },
    {
      name: "clubsgecsheikhpura",
      desc: "Active clubs at Government Engineering College, Sheikhpura (BEU).",
      source: LINKS.clubs,
    },
  ]) {
    const row = el(doc, "li", "ex-index-row");
    const name = el(doc, "div", "ex-index-name");
    name.append(extLink(doc, p.source, p.name));
    const desc = el(doc, "div", "ex-index-desc", p.desc);
    const links = el(doc, "div", "ex-index-links");
    links.append(extLink(doc, p.source, "Source ↗", "ex-index-link"));
    row.append(name, desc, links);
    indexList.append(row);
  }
  projSection.append(indexList);
  root.append(projSection);

  const foot = el(doc, "footer", "ex-foot");
  foot.append(el(doc, "p", "ex-foot-note", "Short notes and essays live on my Bear Blog."));
  const footLinks = el(doc, "div", "ex-foot-links");
  footLinks.append(
    actionLink(doc, LINKS.blog, "Blog", { primary: true }),
    actionLink(doc, LINKS.fossUnited, "FOSS United"),
    actionLink(doc, "terminal", "Terminal", { internal: true }),
  );
  foot.append(footLinks);
  root.append(foot);
}

/* ------------------------------------------------------------------ */
/*  About exhibition panel                                             */
/* ------------------------------------------------------------------ */

function buildAbout(doc: Document, root: HTMLElement): void {
  const intro = el(doc, "header", "ex-intro");
  intro.append(
    el(doc, "p", "ex-kicker", "Rohit Kumar · Bihar, India"),
    el(
      doc,
      "p",
      "ex-lead ex-lead--prose",
      "I build open-source software in public and volunteer with FOSS communities across Bihar.",
    ),
  );
  root.append(intro);

  const prose = el(doc, "div", "ex-prose");
  const p1 = el(doc, "p");
  p1.append(
    "On GitHub I'm ",
    extLink(doc, LINKS.github, "@fossism", "ex-inline-link"),
    " (bio: ",
    extLink(doc, LINKS.bodhyaOrg, "@Bodhya-Community", "ex-inline-link"),
    " ",
    extLink(doc, LINKS.fossUnitedOrg, "@fossunited", "ex-inline-link"),
    "). On FOSS United I'm ",
    extLink(doc, LINKS.fossUnited, "@fossrohit", "ex-inline-link"),
    ", listed as “Absurdist”.",
  );

  const p2 = el(doc, "p");
  p2.append(
    "Recent public builds range from the five-zone 3D world in ",
    extLink(doc, "https://chalo-chhathghat.vercel.app", "Chalo Chhath Ghat", "ex-inline-link"),
    " and the Go Unix-socket daemon ",
    extLink(doc, "https://github.com/fossism/chaind-cli", "chaind-cli", "ex-inline-link"),
    " to the Rust event CLI ",
    extLink(doc, LINKS.fossEventCli, "fossmeet", "ex-inline-link"),
    ", plus web tools like ",
    extLink(doc, "https://fossism.github.io/openqr/", "OpenQR", "ex-inline-link"),
    ", and ",
    extLink(doc, "https://laptop-finder.pages.dev/", "Laptop Finder", "ex-inline-link"),
    ".",
  );

  const p3 = el(doc, "p");
  p3.append(
    "I'm on the core team of the FOSS Club at Government Engineering College, Sheikhpura and FOSS United Bihar, volunteered at IndiaFOSS 2026, and write at ",
    extLink(doc, LINKS.blog, "imrohit.bearblog.dev", "ex-inline-link"),
    ".",
  );

  prose.append(p1, p2, p3);
  root.append(prose);

  const facts = el(doc, "dl", "ex-facts");
  for (const [term, value] of [
    ["Based", "Bihar, India"],
    ["Community", "FOSS Club, GEC Sheikhpura · FOSS United Bihar"],
    ["GitHub bio", "@Bodhya-Community · @fossunited"],
    ["Writing", "imrohit.bearblog.dev"],
  ] as const) {
    const group = el(doc, "div", "ex-fact");
    group.append(el(doc, "dt", "", term), el(doc, "dd", "", value));
    facts.append(group);
  }
  root.append(facts);

  const linksSection = el(doc, "section", "ex-section");
  linksSection.append(sectionHead(doc, "Elsewhere", "07"));
  const socials = el(doc, "ul", "ex-socials");
  for (const [name, handle, href] of [
    ["GitHub", "@fossism", LINKS.github],
    ["Bodhya", "@Bodhya-Community", LINKS.bodhyaOrg],
    ["FOSS United Org", "@fossunited", LINKS.fossUnitedOrg],
    ["FOSS United", "@fossrohit", LINKS.fossUnited],
    ["Blog", "imrohit.bearblog.dev", LINKS.blog],
    ["LinkedIn", "in/rohitfoss", LINKS.linkedin],
    ["X", "@rohitdotx", LINKS.x],
  ] as const) {
    const row = el(doc, "li", "ex-social-row");
    const link = extLink(doc, href, "", "ex-social-link");
    const arrow = el(doc, "span", "ex-social-arrow", "↗");
    arrow.setAttribute("aria-hidden", "true");
    link.append(
      el(doc, "span", "ex-social-name", name),
      el(doc, "span", "ex-social-handle", handle),
      arrow,
    );
    row.append(link);
    socials.append(row);
  }
  linksSection.append(socials);
  root.append(linksSection);

  const foot = el(doc, "footer", "ex-foot");
  foot.append(el(doc, "p", "ex-foot-note", "Try whoami, projects, or easter inside the terminal."));
  const footLinks = el(doc, "div", "ex-foot-links");
  footLinks.append(actionLink(doc, "terminal", "Open terminal", { primary: true, internal: true }));
  foot.append(footLinks);
  root.append(foot);
}

function renderInfoPanel(
  host: HTMLElement,
  id: "work" | "community" | "about",
  open: (id: string) => void,
): () => void {
  const doc = host.ownerDocument;
  const ac = new AbortController();
  const root = el(doc, "div", `ex ex--${id}`);

  if (id === "work") buildWork(doc, root);
  else if (id === "community") buildCommunity(doc, root);
  else buildAbout(doc, root);

  host.appendChild(root);

  host.addEventListener(
    "click",
    (event) => {
      const target = event.target as Element | null;
      const trigger =
        target && typeof target.closest === "function"
          ? target.closest("a[data-open-panel]")
          : null;
      if (!trigger) return;
      const dest = trigger.getAttribute("data-open-panel");
      if (!dest) return;
      event.preventDefault();
      event.stopPropagation();
      if (typeof open === "function") open(dest);
    },
    { signal: ac.signal },
  );

  return () => {
    ac.abort();
    root.remove();
  };
}

/* ------------------------------------------------------------------ */
/*  RohitOS terminal                                                   */
/* ------------------------------------------------------------------ */

const INPUT_ID = "rt-input";
const HISTORY_KEY = "rohitos:terminal:history:v1";
const MAX_HISTORY = 100;
const MAX_OUTPUT_LINES = 360;
const PANEL_IDS = ["work", "community", "about", "terminal"] as const;
const LS_FLAGS = ["-a", "-la", "-al"];

interface HelpEntry {
  name: string;
  usage: string;
  summary: string;
  hidden?: boolean;
}

const HELP: HelpEntry[] = [
  { name: "help", usage: "help [command]", summary: "show this help" },
  { name: "ls", usage: "ls [-a] [path]", summary: "list virtual files" },
  { name: "cat", usage: "cat <file>", summary: "print a file" },
  { name: "whoami", usage: "whoami", summary: "who I am" },
  { name: "projects", usage: "projects", summary: "public projects with links" },
  { name: "github", usage: "github", summary: "GitHub profile and handpicked repos" },
  { name: "community", usage: "community", summary: "FOSS roles, talks, and links" },
  { name: "about", usage: "about", summary: "short intro" },
  { name: "date", usage: "date", summary: "current local and UTC time" },
  { name: "clear", usage: "clear", summary: "clear the screen (Ctrl+L)" },
  { name: "open", usage: "open <panel>", summary: "open work, community, or about" },
  { name: "links", usage: "links", summary: "social links" },
  { name: "blog", usage: "blog", summary: "latest writing" },
  { name: "history", usage: "history [-c]", summary: "show or clear command history" },
  { name: "echo", usage: "echo <text>", summary: "print text" },
  { name: "pwd", usage: "pwd", summary: "print the working directory" },
  { name: "easter", usage: "easter", summary: "???", hidden: true },
];

const COMPLETION_COMMANDS = HELP.map((entry) => entry.name).sort();

interface FsFile {
  kind: "file";
  name: string;
  hidden?: boolean;
  render: () => void;
}

interface FsDir {
  kind: "dir";
  name: string;
  hidden?: boolean;
  children: FsNode[];
}

type FsNode = FsFile | FsDir;

function fillPrompt(container: HTMLElement): void {
  const doc = container.ownerDocument;
  const user = doc.createElement("span");
  user.className = "rt-p-user";
  user.textContent = "rohit";
  const at = doc.createElement("span");
  at.className = "rt-p-dim";
  at.textContent = "@";
  const host = doc.createElement("span");
  host.className = "rt-p-host";
  host.textContent = "gec";
  const colon = doc.createElement("span");
  colon.className = "rt-p-dim";
  colon.textContent = ":";
  const path = doc.createElement("span");
  path.className = "rt-p-path";
  path.textContent = "~";
  const sigil = doc.createElement("span");
  sigil.className = "rt-p-sigil";
  sigil.textContent = "$";
  container.append(user, at, host, colon, path, sigil);
}

function renderTerminal(host: HTMLElement, open: (id: string) => void): () => void {
  const doc = host.ownerDocument;
  const win = doc.defaultView;
  const ac = new AbortController();

  /* ---------- clean structure (no nested fake window chrome) ---------- */

  const root = doc.createElement("div");
  root.className = "rt";
  root.setAttribute("role", "region");
  root.setAttribute("aria-label", "RohitOS interactive terminal");

  const bar = doc.createElement("div");
  bar.className = "rt-bar";
  const identity = doc.createElement("div");
  identity.className = "rt-identity";
  identity.append(
    createPixelSvg(doc, CRT_PENGUIN_ROWS, CRT_PENGUIN_PALETTE, "rt-penguin"),
    el(doc, "span", "rt-title", "RohitOS"),
  );
  const disclosure = el(doc, "span", "rt-disclosure", "Local simulation");
  bar.append(identity, disclosure);

  const screen = doc.createElement("div");
  screen.className = "rt-screen";

  const output = doc.createElement("div");
  output.className = "rt-output";
  output.setAttribute("role", "log");
  output.setAttribute("aria-live", "polite");
  output.setAttribute("aria-relevant", "additions");
  output.setAttribute("aria-label", "Terminal output");
  screen.append(output);

  const form = doc.createElement("form");
  form.className = "rt-form";
  form.setAttribute("autocomplete", "off");
  form.noValidate = true;

  const promptLabel = doc.createElement("label");
  promptLabel.className = "rt-prompt";
  promptLabel.htmlFor = INPUT_ID;
  fillPrompt(promptLabel);

  const input = doc.createElement("input");
  input.id = INPUT_ID;
  input.className = "rt-input";
  input.type = "text";
  input.name = "command";
  input.placeholder = "type a command";
  input.autocomplete = "off";
  input.setAttribute("autocapitalize", "off");
  input.setAttribute("autocorrect", "off");
  input.setAttribute("spellcheck", "false");
  input.setAttribute("enterkeyhint", "send");
  input.setAttribute("aria-label", "Terminal command input");
  form.append(promptLabel, input);

  const foot = doc.createElement("div");
  foot.className = "rt-foot";
  const chips = doc.createElement("div");
  chips.className = "rt-chips";
  for (const cmd of ["help", "ls", "projects", "community", "about", "date", "clear"]) {
    const chip = doc.createElement("button");
    chip.type = "button";
    chip.className = "rt-chip";
    chip.textContent = cmd;
    chip.setAttribute("aria-label", "Run " + cmd);
    chip.addEventListener("click", () => run(cmd), { signal: ac.signal });
    chips.appendChild(chip);
  }
  foot.append(chips);
  root.append(bar, screen, form, foot);

  /* ---------- state ---------- */

  let history = loadHistory();
  let histIdx = -1;
  let draft = "";
  let composing = false;

  /* ---------- output helpers ---------- */

  function loadHistory(): string[] {
    try {
      const raw = win?.localStorage.getItem(HISTORY_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((item): item is string => typeof item === "string").slice(-MAX_HISTORY);
    } catch {
      return [];
    }
  }

  function saveHistory(): void {
    try {
      win?.localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      /* storage can be unavailable in private modes; history stays in memory */
    }
  }

  function scrollDown(): void {
    screen.scrollTop = screen.scrollHeight;
  }

  function trimOutput(): void {
    while (output.childElementCount > MAX_OUTPUT_LINES) {
      output.firstElementChild?.remove();
    }
  }

  function line(cls = ""): HTMLDivElement {
    const node = doc.createElement("div");
    node.className = cls ? "rt-line " + cls : "rt-line";
    output.appendChild(node);
    return node;
  }

  function print(text = "", cls = ""): HTMLDivElement {
    const node = line(cls);
    node.textContent = text;
    trimOutput();
    return node;
  }

  function makeLink(href: string, label?: string): HTMLAnchorElement {
    const link = doc.createElement("a");
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = label ?? readableUrl(href);
    return link;
  }

  function printLinkRow(label: string, url: string): void {
    const node = line("rt-linkrow");
    const tag = doc.createElement("span");
    tag.className = "rt-label";
    tag.textContent = label;
    node.append(tag, makeLink(url, url));
  }

  function node(tag: string, cls: string, text?: string): HTMLElement {
    const elNode = doc.createElement(tag);
    elNode.className = cls;
    if (text !== undefined) elNode.textContent = text;
    return elNode;
  }

  /* ---------- virtual filesystem ---------- */

  function buildFs(): FsDir {
    const projects: FsDir = {
      kind: "dir",
      name: "projects",
      children: PROJECTS.map((p) => ({
        kind: "file" as const,
        name: p.slug + ".txt",
        render: () => renderProjectFile(p),
      })),
    };
    return {
      kind: "dir",
      name: "~",
      children: [
        { kind: "file", name: "about.txt", render: writeAbout },
        { kind: "file", name: "blog.txt", render: writeBlog },
        { kind: "file", name: "community.txt", render: writeCommunity },
        { kind: "file", name: "links.txt", render: writeLinks },
        projects,
        {
          kind: "file",
          name: ".absurd",
          hidden: true,
          render: () => {
            print("Found the quiet corner.", "rt-mint");
            print("Run 'easter' for the rest of it.", "rt-dim");
          },
        },
      ],
    };
  }

  const fsRoot = buildFs();

  function resolvePath(raw: string): FsNode | null {
    let path = raw.trim();
    if (!path || path === "." || path === "./" || path === "~" || path === "~/" || path === "/") {
      return fsRoot;
    }
    if (path.startsWith("~/")) path = path.slice(2);
    else if (path.startsWith("./")) path = path.slice(2);
    else if (path.startsWith("/")) path = path.slice(1);
    const parts = path.split("/").filter((part) => part !== "" && part !== ".");
    let current: FsNode = fsRoot;
    for (const part of parts) {
      if (current.kind !== "dir") return null;
      const next: FsNode | undefined = current.children.find((child) => child.name === part);
      if (!next) return null;
      current = next;
    }
    return current;
  }

  function pathCandidates(token: string): string[] {
    let prefix = "";
    let rest = token;
    if (rest.startsWith("~/")) {
      prefix = "~/";
      rest = rest.slice(2);
    } else if (rest.startsWith("./")) {
      prefix = "./";
      rest = rest.slice(2);
    }
    const slash = rest.lastIndexOf("/");
    const dirPart = slash >= 0 ? rest.slice(0, slash + 1) : "";
    const base = slash >= 0 ? rest.slice(slash + 1) : rest;
    const dir = resolvePath(dirPart ? prefix + dirPart : prefix || "~");
    if (!dir || dir.kind !== "dir") return [];
    const showHidden = base.startsWith(".");
    const candidates: string[] = [];
    for (const child of dir.children) {
      if (child.hidden && !showHidden) continue;
      if (!child.name.startsWith(base)) continue;
      candidates.push(prefix + dirPart + child.name + (child.kind === "dir" ? "/" : ""));
    }
    return candidates;
  }

  /* ---------- file contents (first person, natural voice) ---------- */

  function writeAbout(): void {
    print("Rohit Kumar — Bihar, India", "rt-strong rt-mint");
    print("I build open-source software in public and volunteer with FOSS communities across Bihar.");
    print("GitHub @fossism (@Bodhya-Community @fossunited) · FOSS United @fossrohit (“Absurdist”)");
    printLinkRow("GitHub", LINKS.github);
    printLinkRow("FOSS United", LINKS.fossUnited);
    printLinkRow("Blog", LINKS.blog);
  }

  function writeCommunity(): void {
    print("Community — @fossrohit", "rt-strong rt-mint");
    print("Core team · FOSS Club, GEC Sheikhpura (active)");
    print("Core team · FOSS United Bihar (active)");
    print("Volunteer · IndiaFOSS 2026 — 26–27 Sep 2026, Bengaluru");
    print("Talks", "rt-section");
    print("• Digital Commons and Open Model — FOSS Meetup Katihar · 03 Aug 2026");
    print("• Digital Commons and Public AI — GEC Sheikhpura · 25 Jul 2026");
    printLinkRow("FOSS United", LINKS.fossUnited);
    printLinkRow("Writing", LINKS.blog);
  }

  function writeLinks(): void {
    print("Find me online", "rt-strong rt-mint");
    printLinkRow("GitHub", LINKS.github);
    printLinkRow("FOSS United", LINKS.fossUnited);
    printLinkRow("Blog", LINKS.blog);
    printLinkRow("LinkedIn", LINKS.linkedin);
    printLinkRow("X", LINKS.x);
  }

  function writeBlog(): void {
    print("imrohit.bearblog.dev", "rt-strong rt-mint");
    print("09 Dec 2025 · “Why Bihar Needs Strong Technical Internship Opportunities?”");
    printLinkRow("Essay", LINKS.post);
    printLinkRow("Blog", LINKS.blog);
  }

  function renderProjectFile(p: Project): void {
    print(p.name, "rt-strong rt-mint");
    print(p.desc);
    if (p.stack) print("stack   " + p.stack, "rt-dim");
    if (p.live) printLinkRow("Live", p.live);
    if (p.demo) printLinkRow("Watch demo", p.demo);
    printLinkRow("Source", p.source);
    if (p.name !== p.slug) print("repo    " + p.slug, "rt-dim");
  }

  function printIntro(): void {
    output.appendChild(el(doc, "p", "rt-intro", "Type help or pick a command."));
  }

  /* ---------- command output ---------- */

  function echoCommand(raw: string): void {
    const row = line("rt-echo");
    const prompt = doc.createElement("span");
    prompt.className = "rt-prompt";
    fillPrompt(prompt);
    row.append(prompt, raw);
  }

  function renderProjectSummary(p: Project): void {
    const card = line("rt-proj");
    const head = node("div", "rt-proj-head");
    head.append(node("span", "rt-proj-name", p.name));
    const metaBits = [p.stack, p.live ? "live" : "source"].filter((bit): bit is string => Boolean(bit));
    head.append(node("span", "rt-proj-meta", metaBits.join(" · ")));
    card.append(head);
    card.append(node("div", "rt-proj-desc", p.desc));
    const links = node("div", "rt-proj-links");
    if (p.live) appendProjectLink(links, "live", p.live);
    if (p.demo) appendProjectLink(links, "demo", p.demo);
    appendProjectLink(links, "source", p.source);
    card.append(links);
  }

  function appendProjectLink(container: HTMLElement, tag: string, url: string): void {
    const item = node("span", "rt-proj-link");
    item.append(node("span", "rt-proj-tag", tag), makeLink(url, readableUrl(url)));
    container.append(item);
  }

  /* ---------- command implementations ---------- */

  function cmdHelp(args: string[]): void {
    const topic = (args[0] ?? "").toLowerCase();
    if (topic) {
      const entry = HELP.find((item) => item.name === topic);
      if (entry) {
        print(entry.usage + "  —  " + entry.summary, "rt-mint");
        return;
      }
      if (topic === "sudo" || topic === "rm") {
        print("help: no manual entry for '" + topic + "'.", "rt-dim");
        return;
      }
      print("help: no entry for '" + topic + "'. Type 'help' for the command list.", "rt-err");
      return;
    }
    print("Available commands", "rt-strong rt-mint");
    for (const entry of HELP) {
      if (entry.hidden) continue;
      const row = line("rt-help-row");
      row.append(
        node("span", "rt-help-usage", "  " + entry.usage.padEnd(20)),
        node("span", "rt-dim", entry.summary),
      );
    }
    print("Tips: ↑/↓ history · Tab completes · Ctrl+C cancels · Ctrl+U clears line · Ctrl+L clears screen", "rt-dim");
    print("Hidden files exist — try 'ls -a'.", "rt-dim");
  }

  function cmdLs(args: string[]): void {
    let showHidden = false;
    let target: string | undefined;
    for (const arg of args) {
      if (arg === "--") continue;
      if (arg.startsWith("-") && arg.length > 1) {
        const flags = arg.slice(1);
        const unknown = [...flags].filter((ch) => "al1h".indexOf(ch) === -1);
        if (unknown.length) {
          print("ls: invalid option -- '" + (unknown[0] ?? "") + "'", "rt-err");
          return;
        }
        if (flags.includes("a")) showHidden = true;
      } else if (target === undefined) {
        target = arg;
      } else {
        print("ls: one path at a time here.", "rt-dim");
        return;
      }
    }
    const resolved = resolvePath(target ?? "~");
    if (!resolved) {
      print("ls: cannot access '" + (target ?? "") + "': No such file or directory", "rt-err");
      return;
    }
    if (resolved.kind === "file") {
      print(resolved.name);
      return;
    }
    const entries = resolved.children.filter((child) => showHidden || !child.hidden);
    if (!entries.length) {
      print("(empty)", "rt-dim");
      return;
    }
    const row = line("rt-files");
    for (const child of entries) {
      const item = doc.createElement("span");
      let cls = "rt-file";
      if (child.kind === "dir") cls += " rt-dir";
      else if (child.hidden) cls += " rt-hidden";
      item.className = cls;
      item.textContent = child.name + (child.kind === "dir" ? "/" : "");
      row.append(item);
    }
  }

  function cmdCat(args: string[]): void {
    if (!args.length) {
      print("usage: cat <file>", "rt-dim");
      return;
    }
    for (const arg of args) {
      const resolved = resolvePath(arg);
      if (!resolved) {
        print("cat: " + arg + ": No such file or directory", "rt-err");
      } else if (resolved.kind === "dir") {
        print("cat: " + arg + ": Is a directory (try 'ls " + arg + "')", "rt-err");
      } else {
        resolved.render();
      }
    }
  }

  function cmdWhoami(): void {
    print("Rohit Kumar", "rt-strong rt-mint");
    print("Open-source builder & FOSS community volunteer from Bihar, India.");
    printLinkRow("GitHub", LINKS.github);
    printLinkRow("FOSS United", LINKS.fossUnited);
    print("Run 'about', 'projects', or 'community' for more.", "rt-dim");
  }

  function cmdProjects(): void {
    print("Selected projects — @fossism", "rt-strong rt-mint");
    for (const p of PROJECTS) {
      if (p.lead) renderProjectSummary(p);
    }
    const more = line("rt-dim");
    more.append("Also: fossmeet (Rust), Chhath Pooja Global, Laptop Finder, doc-gen, OpenForm, getfeedback, biharfoss · ");
    more.append(makeLink(LINKS.repos, "github.com/fossism"));
    print("Run 'github' for handpicked repos or 'cat projects/foss-event-cli.txt'.", "rt-dim");
  }

  function cmdGithub(): void {
    print("github.com/fossism", "rt-strong rt-mint");
    print("Bio mentions: @Bodhya-Community · @fossunited");
    printLinkRow("Profile", LINKS.github);
    printLinkRow("Bodhya", LINKS.bodhyaOrg);
    printLinkRow("FOSS United", LINKS.fossUnitedOrg);
    print("Handpicked repos", "rt-section");
    const picked: readonly ProjectId[] = [
      "chalo-chhathghat",
      "chaind-cli",
      "openqr",
      "foss-event-cli",
      "bodhya-cert-generator",
      "openform",
    ];
    for (const slug of picked) {
      const p = PROJECTS.find((item) => item.slug === slug);
      if (p) renderProjectSummary(p);
    }
    printLinkRow("All repos", LINKS.repos);
  }

  function cmdAbout(): void {
    writeAbout();
    print("Run 'open about' for the full panel.", "rt-dim");
  }

  function cmdCommunity(): void {
    writeCommunity();
    print("Run 'open community' for the timeline.", "rt-dim");
  }

  function cmdLinks(): void {
    writeLinks();
  }

  function cmdBlog(): void {
    writeBlog();
  }

  function cmdDate(args: string[]): void {
    const now = new Date();
    const utc = now.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, " UTC");
    if (args.includes("-u") || args.includes("--utc")) {
      print(utc);
      return;
    }
    const formatter = new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      timeZoneName: "short",
    });
    print("local  " + formatter.format(now));
    print("utc    " + utc, "rt-dim");
  }

  function cmdEaster(): void {
    const art = doc.createElement("pre");
    art.className = "rt-line rt-ascii";
    art.setAttribute("role", "img");
    art.setAttribute("aria-label", "ASCII art: the sun rising over the ghats");
    art.textContent = [
      "          \\   |   /",
      "        .  \\  |  /  .",
      "      ────────☀────────",
      "        .  /  |  \\  .",
      "          /   |   \\",
      "      ≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈",
      "         chhath · bihar · home",
    ].join("\n");
    output.appendChild(art);
    print("You found the easter egg.", "rt-strong rt-mint");
    print("My FOSS United profile lists me as “Absurdist”.");
    print("Also try 'cat .absurd' or 'open work'.", "rt-dim");
    trimOutput();
    scrollDown();
  }

  function cmdSudo(): void {
    print("No sudo needed — try 'projects' or 'open work'.", "rt-dim");
  }

  function cmdRm(args: string[]): void {
    const joined = args.join(" ");
    if (joined.includes("-rf") || joined.includes("-r")) {
      print("rm: nothing here is real, so nothing was deleted.", "rt-dim");
    } else {
      print("rm: no real filesystem here; use 'clear' to tidy the screen.", "rt-dim");
    }
  }

  function cmdHistory(args: string[]): void {
    if (args[0] === "-c") {
      history = [];
      histIdx = -1;
      draft = "";
      saveHistory();
      print("history cleared", "rt-dim");
      return;
    }
    if (args.length) {
      print("history: unsupported option (try 'history -c')", "rt-err");
      return;
    }
    if (!history.length) {
      print("No commands in history yet.", "rt-dim");
      return;
    }
    const start = Math.max(0, history.length - 50);
    const slice = history.slice(start);
    for (let i = 0; i < slice.length; i += 1) {
      print(String(start + i + 1).padStart(4, " ") + "  " + (slice[i] ?? ""));
    }
  }

  function cmdOpen(args: string[]): void {
    const target = (args[0] ?? "").toLowerCase();
    if (!target) {
      print("usage: open <work|community|about|terminal>", "rt-dim");
      return;
    }
    if (!(PANEL_IDS as readonly string[]).includes(target)) {
      print("open: unknown panel '" + target + "'. Try: work, community, about.", "rt-err");
      return;
    }
    if (target === "terminal") {
      print("You are already in the terminal.", "rt-dim");
      return;
    }
    print("Opening " + target + "…", "rt-dim");
    scrollDown();
    if (typeof open === "function") open(target);
  }

  function clearScreen(): void {
    output.replaceChildren();
    screen.scrollTop = 0;
  }

  /* ---------- parsing + dispatch ---------- */

  function tokenize(text: string): string[] {
    const tokens: string[] = [];
    const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let match: RegExpExecArray | null = re.exec(text);
    while (match !== null) {
      tokens.push(match[1] ?? match[2] ?? match[3] ?? "");
      match = re.exec(text);
    }
    return tokens;
  }

  function execute(raw: string): void {
    const tokens = tokenize(raw);
    if (!tokens.length) return;
    const cmd = (tokens[0] ?? "").toLowerCase();
    const args = tokens.slice(1);
    switch (cmd) {
      case "help":
        cmdHelp(args);
        break;
      case "ls":
      case "dir":
        cmdLs(args);
        break;
      case "cat":
      case "less":
      case "more":
        cmdCat(args);
        break;
      case "whoami":
        cmdWhoami();
        break;
      case "projects":
      case "work":
        cmdProjects();
        break;
      case "github":
      case "gh":
        cmdGithub();
        break;
      case "community":
        cmdCommunity();
        break;
      case "about":
        cmdAbout();
        break;
      case "clear":
      case "cls":
        clearScreen();
        break;
      case "date":
        cmdDate(args);
        break;
      case "easter":
      case "easteregg":
      case "easter-egg":
      case "absurd":
        cmdEaster();
        break;
      case "sudo":
        cmdSudo();
        break;
      case "rm":
        cmdRm(args);
        break;
      case "history":
        cmdHistory(args);
        break;
      case "open":
      case "goto":
        cmdOpen(args);
        break;
      case "links":
      case "socials":
        cmdLinks();
        break;
      case "blog":
        cmdBlog();
        break;
      case "echo":
        print(args.join(" "));
        break;
      case "pwd":
        print("/home/rohit");
        break;
      default: {
        const row = line("rt-err");
        row.textContent = (tokens[0] ?? "") + ": command not found. Type 'help' for available commands.";
      }
    }
    scrollDown();
    trimOutput();
  }

  function run(raw: string): void {
    const trimmed = raw.trim();
    if (!trimmed) {
      input.focus({ preventScroll: true });
      return;
    }
    echoCommand(trimmed);
    histIdx = -1;
    draft = "";
    if (history[history.length - 1] !== trimmed) {
      history.push(trimmed);
      if (history.length > MAX_HISTORY) history = history.slice(-MAX_HISTORY);
      saveHistory();
    }
    execute(trimmed);
    input.focus({ preventScroll: true });
  }

  /* ---------- history + keyboard ---------- */

  function setCaretToEnd(): void {
    const len = input.value.length;
    try {
      input.setSelectionRange(len, len);
    } catch {
      /* some input types do not support selection ranges */
    }
  }

  function setInput(value: string): void {
    input.value = value;
    histIdx = -1;
    draft = value;
    setCaretToEnd();
  }

  function navigateHistory(direction: -1 | 1): void {
    if (!history.length) return;
    if (direction === -1) {
      if (histIdx === -1) {
        draft = input.value;
        histIdx = history.length - 1;
      } else if (histIdx > 0) {
        histIdx -= 1;
      }
      input.value = history[histIdx] ?? "";
      setCaretToEnd();
      return;
    }
    if (histIdx === -1) return;
    if (histIdx < history.length - 1) {
      histIdx += 1;
      input.value = history[histIdx] ?? "";
    } else {
      histIdx = -1;
      input.value = draft;
    }
    setCaretToEnd();
  }

  function ctrlC(): void {
    const row = line("rt-echo");
    const prompt = doc.createElement("span");
    prompt.className = "rt-prompt";
    fillPrompt(prompt);
    row.append(prompt, input.value, node("span", "rt-dim", " ^C"));
    input.value = "";
    histIdx = -1;
    draft = "";
    scrollDown();
    trimOutput();
    input.focus({ preventScroll: true });
  }

  /* ---------- tab completion ---------- */

  function longestCommonPrefix(items: string[]): string {
    if (!items.length) return "";
    let prefix = items[0] ?? "";
    for (const item of items) {
      while (prefix.length > 0 && !item.startsWith(prefix)) {
        prefix = prefix.slice(0, -1);
      }
    }
    return prefix;
  }

  function showSuggestions(items: string[]): void {
    if (!items.length) return;
    const row = line("rt-suggest");
    for (const item of items) row.append(node("span", "rt-suggest-item", item));
    scrollDown();
  }

  function complete(): void {
    const value = input.value;
    if (!value) return;
    const match = /(\S*)$/.exec(value);
    if (!match) return;
    const token = match[1] ?? "";
    const before = value.slice(0, value.length - token.length);
    const trimmedBefore = before.trim();
    let candidates: string[] = [];

    if (trimmedBefore === "") {
      candidates = COMPLETION_COMMANDS.filter((name) => name.startsWith(token.toLowerCase()));
    } else {
      const parts = tokenize(trimmedBefore);
      const cmd = (parts[0] ?? "").toLowerCase();
      if (cmd === "cat" || cmd === "less" || cmd === "more") {
        candidates = pathCandidates(token);
      } else if (cmd === "ls" || cmd === "dir") {
        candidates = token.startsWith("-")
          ? LS_FLAGS.filter((flag) => flag.startsWith(token))
          : pathCandidates(token);
      } else if (cmd === "open" || cmd === "goto") {
        const prefix = token.toLowerCase();
        candidates = PANEL_IDS.filter((id) => id.startsWith(prefix));
      } else if (cmd === "help") {
        candidates = COMPLETION_COMMANDS.filter((name) => name.startsWith(token.toLowerCase()));
      } else if (cmd === "history" && token.startsWith("-")) {
        candidates = ["-c"].filter((flag) => flag.startsWith(token));
      }
    }

    if (!candidates.length) return;
    candidates = Array.from(new Set(candidates)).sort();

    if (candidates.length === 1) {
      const only = candidates[0] ?? "";
      if (!only) return;
      const isDir = only.endsWith("/");
      const nextValue = before + only + (isDir ? "" : " ");
      if (nextValue === value) {
        showSuggestions(pathCandidates(token).filter((item) => item !== token));
        return;
      }
      setInput(nextValue);
      return;
    }

    const common = longestCommonPrefix(candidates);
    if (common.length > token.length) setInput(before + common);
    showSuggestions(candidates);
  }

  /* ---------- events ---------- */

  input.addEventListener(
    "compositionstart",
    () => {
      composing = true;
    },
    { signal: ac.signal },
  );
  input.addEventListener(
    "compositionend",
    () => {
      composing = false;
    },
    { signal: ac.signal },
  );
  input.addEventListener(
    "input",
    () => {
      histIdx = -1;
      draft = input.value;
    },
    { signal: ac.signal },
  );

  input.addEventListener(
    "keydown",
    (event) => {
      if (composing || event.isComposing) {
        if (event.key === "Enter") event.preventDefault();
        return;
      }
      const key = event.key;
      if (event.ctrlKey && !event.metaKey && !event.altKey) {
        const lower = key.toLowerCase();
        if (lower === "l") {
          event.preventDefault();
          clearScreen();
          return;
        }
        if (lower === "c") {
          event.preventDefault();
          ctrlC();
          return;
        }
        if (lower === "u") {
          event.preventDefault();
          setInput("");
          return;
        }
      }
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (key === "ArrowUp") {
        event.preventDefault();
        navigateHistory(-1);
      } else if (key === "ArrowDown") {
        event.preventDefault();
        navigateHistory(1);
      } else if (key === "Tab") {
        event.preventDefault();
        complete();
      }
    },
    { signal: ac.signal },
  );

  form.addEventListener(
    "submit",
    (event) => {
      event.preventDefault();
      if (composing) return;
      const raw = input.value;
      input.value = "";
      histIdx = -1;
      draft = "";
      run(raw);
    },
    { signal: ac.signal },
  );

  screen.addEventListener(
    "click",
    (event) => {
      if (win?.getSelection()?.toString()) return;
      const target = event.target as Element | null;
      if (target && typeof target.closest === "function" && target.closest("a")) return;
      input.focus({ preventScroll: true });
    },
    { signal: ac.signal },
  );

  /* ---------- mount ---------- */

  printIntro();
  host.appendChild(root);

  let focusRaf = 0;
  const finePointer = win?.matchMedia?.("(hover: hover) and (pointer: fine)").matches ?? false;
  if (finePointer && win && typeof win.requestAnimationFrame === "function") {
    focusRaf = win.requestAnimationFrame(() => {
      input.focus({ preventScroll: true });
    });
  }

  return () => {
    ac.abort();
    if (focusRaf && win && typeof win.cancelAnimationFrame === "function") {
      win.cancelAnimationFrame(focusRaf);
    }
    root.remove();
  };
}
