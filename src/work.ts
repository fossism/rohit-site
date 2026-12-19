import './work.css';
import { PROJECTS } from './projects';

type ProjectItem = (typeof PROJECTS)[number];

interface FeaturedMeta {
  index: string;
  artSrc: string;
  ratio: '3 / 1' | '16 / 9';
  alt: string;
  leadStory?: string;
}

const FEATURED_ORDER = [
  {
    slug: 'chalo-chhathghat',
    index: '01',
    artSrc: '/art/ghat.svg',
    ratio: '3 / 1',
    alt: 'Pixel-art panorama of a Bihar sunset over the Ganga with ghat steps, glowing diyas, and a wooden boat',
    leadStory:
      'From a village courtyard to the Ganga, 600 metres fit inside a browser — a five-zone 3D walk celebrating Chhath Puja Mahaparv.',
  },
  {
    slug: 'chaind-cli',
    index: '02',
    artSrc: '/art/chaind.svg',
    ratio: '16 / 9',
    alt: 'Pixel-art retro command center routing live messages from chat apps through a local daemon',
    leadStory:
      'A local API that lets scripts and AI agents search chats and follow live messages across WhatsApp, Telegram and Matrix.',
  },
  {
    slug: 'openqr',
    index: '03',
    artSrc: '/art/openqr.svg',
    ratio: '16 / 9',
    alt: 'Pixel-art thermal printer outputting a freshly generated QR code receipt',
  },
] as const;

function createSvgIcon(pathD: string, size = 11): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 12 12');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'work-link__arrow');

  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', pathD);
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.35');
  path.setAttribute('stroke-linecap', 'square');
  svg.appendChild(path);
  return svg;
}

const ARROW_OUT_PATH = 'M3.25 8.75L8.75 3.25M8.75 3.25H4.25M8.75 3.25V7.75';
const ARROW_UP_PATH = 'M6 10V2.5M6 2.5L2.75 5.75M6 2.5L9.25 5.75';

function createExternalLink(
  href: string,
  label: string,
  ariaLabel: string,
  className: string,
): HTMLAnchorElement {
  const link = document.createElement('a');
  link.className = className;
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', ariaLabel);

  const text = document.createElement('span');
  text.textContent = label;
  link.appendChild(text);
  link.appendChild(createSvgIcon(ARROW_OUT_PATH, 10));
  return link;
}

function createCrosshair(): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 14 14');
  svg.setAttribute('width', '12');
  svg.setAttribute('height', '12');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'work-crosshair');

  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  circle.setAttribute('cx', '7');
  circle.setAttribute('cy', '7');
  circle.setAttribute('r', '4.2');
  circle.setAttribute('stroke', 'currentColor');
  circle.setAttribute('stroke-width', '0.9');
  circle.setAttribute('stroke-opacity', '0.55');

  const lines = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  lines.setAttribute('d', 'M7 0.5V4M7 10V13.5M0.5 7H4M10 7H13.5');
  lines.setAttribute('stroke', 'currentColor');
  lines.setAttribute('stroke-width', '1');

  const dot = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  dot.setAttribute('x', '6.3');
  dot.setAttribute('y', '6.3');
  dot.setAttribute('width', '1.4');
  dot.setAttribute('height', '1.4');
  dot.setAttribute('fill', 'var(--accent)');

  svg.appendChild(circle);
  svg.appendChild(lines);
  svg.appendChild(dot);
  return svg;
}

function formatIndex(n: number): string {
  return String(n).padStart(2, '0');
}

function buildPlateFrame(
  project: ProjectItem,
  meta: FeaturedMeta,
  eager: boolean,
): HTMLElement {
  const targetUrl = project.live ?? project.demo ?? project.source;
  const targetDesc = project.live
    ? `Open live site for ${project.name}`
    : project.demo
      ? `Watch demo for ${project.name}`
      : `View source for ${project.name} on GitHub`;

  const anchor = document.createElement('a');
  anchor.className = 'work-plate';
  anchor.href = targetUrl;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.setAttribute('aria-label', `${targetDesc} (opens in a new tab)`);
  anchor.style.aspectRatio = meta.ratio;

  const img = document.createElement('img');
  img.className = 'work-plate__img';
  img.src = meta.artSrc;
  img.alt = meta.alt;
  img.decoding = 'async';
  img.loading = eager ? 'eager' : 'lazy';

  const tl = document.createElement('span');
  tl.className = 'work-plate__tick work-plate__tick--tl';
  tl.setAttribute('aria-hidden', 'true');

  const br = document.createElement('span');
  br.className = 'work-plate__tick work-plate__tick--br';
  br.setAttribute('aria-hidden', 'true');

  anchor.appendChild(img);
  anchor.appendChild(tl);
  anchor.appendChild(br);
  return anchor;
}

function buildMetaLine(index: string, stack?: string): HTMLElement {
  const row = document.createElement('div');
  row.className = 'work-item-meta';

  const num = document.createElement('span');
  num.className = 'work-item-meta__index';
  num.textContent = index;
  row.appendChild(num);

  if (stack) {
    const sep = document.createElement('span');
    sep.className = 'work-item-meta__sep';
    sep.setAttribute('aria-hidden', 'true');
    sep.textContent = '/';
    row.appendChild(sep);

    const lang = document.createElement('span');
    lang.className = 'work-item-meta__stack';
    lang.textContent = stack;
    row.appendChild(lang);
  }

  return row;
}

function buildProjectLinks(project: ProjectItem, compact: boolean): HTMLElement {
  const group = document.createElement('div');
  group.className = compact ? 'work-links work-links--compact' : 'work-links';

  if (project.live) {
    group.appendChild(
      createExternalLink(
        project.live,
        compact ? 'Live' : 'Live site',
        `Live site for ${project.name} (opens in a new tab)`,
        compact ? 'work-link work-link--accent' : 'work-link work-link--primary',
      ),
    );
  } else if (project.demo) {
    group.appendChild(
      createExternalLink(
        project.demo,
        compact ? 'Demo' : 'Watch demo',
        `Demo video for ${project.name} (opens in a new tab)`,
        compact ? 'work-link work-link--accent' : 'work-link work-link--primary',
      ),
    );
  }

  group.appendChild(
    createExternalLink(
      project.source,
      compact ? 'Source' : 'GitHub',
      `Source code for ${project.name} on GitHub (opens in a new tab)`,
      compact ? 'work-link work-link--quiet' : 'work-link work-link--secondary',
    ),
  );

  return group;
}

function buildLeadFeature(project: ProjectItem, meta: FeaturedMeta): HTMLElement {
  const article = document.createElement('article');
  article.className = 'work-lead';

  article.appendChild(buildPlateFrame(project, meta, true));

  const body = document.createElement('div');
  body.className = 'work-lead__body';

  const headingCol = document.createElement('div');
  headingCol.className = 'work-lead__heading';
  headingCol.appendChild(buildMetaLine(meta.index, project.stack));

  const title = document.createElement('h3');
  title.className = 'work-lead__title';
  title.textContent = project.name;
  headingCol.appendChild(title);

  const storyCol = document.createElement('div');
  storyCol.className = 'work-lead__copy';

  const desc = document.createElement('p');
  desc.className = 'work-lead__desc';
  desc.textContent = meta.leadStory ?? project.desc;
  storyCol.appendChild(desc);

  const actionsCol = document.createElement('div');
  actionsCol.className = 'work-lead__actions';
  actionsCol.appendChild(buildProjectLinks(project, false));

  body.appendChild(headingCol);
  body.appendChild(storyCol);
  body.appendChild(actionsCol);
  article.appendChild(body);
  return article;
}

function buildPairFeature(project: ProjectItem, meta: FeaturedMeta): HTMLElement {
  const article = document.createElement('article');
  article.className = 'work-pair-item';

  article.appendChild(buildPlateFrame(project, meta, false));

  const body = document.createElement('div');
  body.className = 'work-pair-item__body';
  body.appendChild(buildMetaLine(meta.index, project.stack));

  const title = document.createElement('h3');
  title.className = 'work-pair-item__title';
  title.textContent = project.name;
  body.appendChild(title);

  const desc = document.createElement('p');
  desc.className = 'work-pair-item__desc';
  desc.textContent = meta.leadStory ?? project.desc;
  body.appendChild(desc);

  body.appendChild(buildProjectLinks(project, false));
  article.appendChild(body);
  return article;
}

function buildArchiveRow(project: ProjectItem, index: number): HTMLLIElement {
  const li = document.createElement('li');
  li.className = 'work-archive__row';

  const num = document.createElement('span');
  num.className = 'work-archive__num';
  num.textContent = formatIndex(index);

  const name = document.createElement('h4');
  name.className = 'work-archive__name';
  name.textContent = project.name;

  const stack = document.createElement('span');
  stack.className = 'work-archive__stack';
  stack.textContent = project.stack ?? '—';

  const desc = document.createElement('p');
  desc.className = 'work-archive__desc';
  desc.textContent = project.desc;

  const links = buildProjectLinks(project, true);

  li.appendChild(num);
  li.appendChild(name);
  li.appendChild(desc);
  li.appendChild(stack);
  li.appendChild(links);
  return li;
}

export function mountWorkSection(
  container: HTMLElement,
  onBackToTop: () => void,
): void {
  const bySlug = new Map<string, ProjectItem>();
  for (const project of PROJECTS) {
    bySlug.set(project.slug, project);
  }

  const featuredSlugs = new Set<string>();
  const leadProject = bySlug.get(FEATURED_ORDER[0].slug);
  if (leadProject) featuredSlugs.add(leadProject.slug);

  const pairEntries: Array<{ project: ProjectItem; meta: FeaturedMeta }> = [];
  for (const spec of FEATURED_ORDER.slice(1)) {
    const project = bySlug.get(spec.slug);
    if (project) {
      featuredSlugs.add(project.slug);
      pairEntries.push({ project, meta: spec });
    }
  }

  const archiveProjects = PROJECTS.filter((p) => !featuredSlugs.has(p.slug));
  const totalCount = PROJECTS.length;

  const inner = document.createElement('div');
  inner.className = 'work-inner';

  // Top drafting rule separating hero and work showcase
  const topRule = document.createElement('div');
  topRule.className = 'work-rule';
  topRule.setAttribute('aria-hidden', 'true');
  inner.appendChild(topRule);

  // Editorial header
  const header = document.createElement('header');
  header.className = 'work-header';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'work-header__left';

  const eyebrow = document.createElement('div');
  eyebrow.className = 'work-eyebrow';
  const sq = document.createElement('span');
  sq.className = 'work-eyebrow__sq';
  sq.setAttribute('aria-hidden', 'true');
  const eyebrowText = document.createElement('span');
  eyebrowText.textContent = 'INDEX';
  const eyebrowSep = document.createElement('span');
  eyebrowSep.className = 'work-eyebrow__sep';
  eyebrowSep.setAttribute('aria-hidden', 'true');
  eyebrowSep.textContent = '/';
  const eyebrowRange = document.createElement('span');
  eyebrowRange.textContent = `01—${formatIndex(totalCount)}`;
  eyebrow.append(sq, eyebrowText, eyebrowSep, eyebrowRange);

  const heading = document.createElement('h2');
  heading.id = 'work-heading';
  heading.className = 'work-title';
  heading.append('Selected work');
  const dot = document.createElement('span');
  dot.className = 'work-title__dot';
  dot.setAttribute('aria-hidden', 'true');
  dot.textContent = '.';
  heading.appendChild(dot);

  titleWrap.append(eyebrow, heading);

  const count = document.createElement('p');
  count.className = 'work-count';
  const countNum = document.createElement('span');
  countNum.className = 'work-count__num';
  countNum.textContent = formatIndex(totalCount);
  const countLabel = document.createElement('span');
  countLabel.className = 'work-count__label';
  countLabel.textContent = 'projects';
  count.append(countNum, countLabel);

  header.append(titleWrap, count);
  inner.appendChild(header);

  // Panoramic lead feature: Chalo Chhath Ghat (3:1)
  if (leadProject) {
    inner.appendChild(buildLeadFeature(leadProject, FEATURED_ORDER[0]));
  }

  // Two equal-width landscape features: chaind-cli & OpenQR (16:9)
  if (pairEntries.length > 0) {
    const pairGrid = document.createElement('div');
    pairGrid.className = 'work-pair';
    for (const entry of pairEntries) {
      pairGrid.appendChild(buildPairFeature(entry.project, entry.meta));
    }
    inner.appendChild(pairGrid);
  }

  // Compact responsive lined archive for remaining projects
  if (archiveProjects.length > 0) {
    const archiveWrap = document.createElement('div');
    archiveWrap.className = 'work-archive-wrap';

    const archiveHead = document.createElement('div');
    archiveHead.className = 'work-archive-head';

    const archiveLabel = document.createElement('h3');
    archiveLabel.className = 'work-archive-head__label';
    const aSq = document.createElement('span');
    aSq.className = 'work-eyebrow__sq';
    aSq.setAttribute('aria-hidden', 'true');
    const aTxt = document.createElement('span');
    aTxt.textContent = 'More work';
    archiveLabel.append(aSq, aTxt);

    const archiveCount = document.createElement('span');
    archiveCount.className = 'work-archive-head__count';
    archiveCount.textContent = `${formatIndex(archiveProjects.length)} projects`;

    archiveHead.append(archiveLabel, archiveCount);
    archiveWrap.appendChild(archiveHead);

    const list = document.createElement('ol');
    list.className = 'work-archive';
    const startIdx = featuredSlugs.size + 1;
    archiveProjects.forEach((project, idx) => {
      list.appendChild(buildArchiveRow(project, startIdx + idx));
    });
    archiveWrap.appendChild(list);
    inner.appendChild(archiveWrap);
  }

  // Closing colophon
  const colophon = document.createElement('footer');
  colophon.className = 'work-colophon';

  const endRule = document.createElement('div');
  endRule.className = 'work-rule';
  endRule.setAttribute('aria-hidden', 'true');
  colophon.appendChild(endRule);

  const colInner = document.createElement('div');
  colInner.className = 'work-colophon__inner';

  const gh = createExternalLink(
    'https://github.com/fossism',
    '@fossism',
    'GitHub profile @fossism (opens in a new tab)',
    'work-colophon__gh',
  );

  const endMark = document.createElement('span');
  endMark.className = 'work-colophon__mark';
  endMark.append(createCrosshair(), document.createTextNode('END OF INDEX'));

  const backTop = document.createElement('a');
  backTop.className = 'work-colophon__top';
  backTop.href = '#top';
  backTop.setAttribute('aria-label', 'Back to top');
  const topText = document.createElement('span');
  topText.textContent = 'Back to top';
  backTop.append(topText, createSvgIcon(ARROW_UP_PATH, 10));
  backTop.addEventListener('click', (event) => {
    event.preventDefault();
    onBackToTop();
  });

  colInner.append(gh, endMark, backTop);
  colophon.appendChild(colInner);
  inner.appendChild(colophon);

  container.replaceChildren(inner);
}
