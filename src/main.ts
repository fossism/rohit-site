import './style.css';
import { mountScene } from './scene';
import { renderPanel } from './panels';
import { mountWorkSection } from './work';
import { createWorldUI } from './world/ui';
import sceneSource from './scene.ts?raw';
import buildRigSource from './scene/buildRig.ts?raw';
import crtScreenSource from './scene/crtScreen.ts?raw';
import geometrySource from './scene/geometry.ts?raw';
import texturesSource from './scene/textures.ts?raw';

type SectionId = 'work' | 'community' | 'about' | 'terminal';

interface SceneHandle {
  setSource(v: boolean): void;
  dispose(): void;
}

interface SourceFileEntry {
  id: string;
  label: string;
  path: string;
  defaultExcerpt?: string;
  raw: string;
  lineCount: number;
  kb: string;
}

const FULL_GATE_LINES = 260;
const PREVIEW_LINES = 220;
const EXPAND_STEP_LINES = 320;

function countLines(text: string): number {
  const trimmed = text.replace(/\r\n/g, '\n').trimEnd();
  if (!trimmed) return 0;
  let count = 1;
  for (let i = 0; i < trimmed.length; i += 1) {
    if (trimmed.charCodeAt(i) === 10) count += 1;
  }
  return count;
}

function formatKb(text: string): string {
  return (text.length / 1024).toFixed(1);
}

const SCENE_FILES: SourceFileEntry[] = [
  {
    id: 'scene',
    label: 'scene.ts',
    path: 'src/scene.ts',
    defaultExcerpt: 'mountScene',
    raw: sceneSource,
    lineCount: countLines(sceneSource),
    kb: formatKb(sceneSource),
  },
  {
    id: 'crtScreen',
    label: 'crtScreen.ts',
    path: 'src/scene/crtScreen.ts',
    defaultExcerpt: 'createCrtScreen',
    raw: crtScreenSource,
    lineCount: countLines(crtScreenSource),
    kb: formatKb(crtScreenSource),
  },
  {
    id: 'geometry',
    label: 'geometry.ts',
    path: 'src/scene/geometry.ts',
    raw: geometrySource,
    lineCount: countLines(geometrySource),
    kb: formatKb(geometrySource),
  },
  {
    id: 'textures',
    label: 'textures.ts',
    path: 'src/scene/textures.ts',
    raw: texturesSource,
    lineCount: countLines(texturesSource),
    kb: formatKb(texturesSource),
  },
  {
    id: 'buildRig',
    label: 'buildRig.ts',
    path: 'src/scene/buildRig.ts',
    defaultExcerpt: 'buildWorkstationRig',
    raw: buildRigSource,
    lineCount: countLines(buildRigSource),
    kb: formatKb(buildRigSource),
  },
];

const CAPTION_INDEX: Record<string, string> = {
  'open terminal': 'FIG. 01A',
  'browse work': 'FIG. 01B',
  'explore community': 'FIG. 01C',
  'about rohit': 'FIG. 01D',
};

interface SourceExcerpt {
  id: string;
  label: string;
  kind: 'full' | 'fn' | 'class' | 'type';
  startLine: number;
  endLine: number;
  code: string;
}

interface SectionMeta {
  index: string;
  title: string;
}

const SECTION_META: Record<SectionId, SectionMeta> = {
  work: { index: '01', title: 'Work' },
  community: { index: '02', title: 'Community' },
  about: { index: '03', title: 'About' },
  terminal: { index: '04', title: 'Terminal' },
};

const PART_CAPTIONS: Record<string, { index: string; text: string }> = {
  crt: { index: 'FIG. 01A', text: 'CRT display — click to open my terminal' },
  screen: { index: 'FIG. 01A', text: 'CRT screen — click to open my terminal' },
  monitor: { index: 'FIG. 01A', text: 'CRT monitor — click to open my terminal' },
  terminal: { index: 'FIG. 01A', text: 'CRT screen — click to open my terminal' },
  keyboard: { index: 'FIG. 01B', text: 'Mechanical keyboard — sculpted ivory keycaps' },
  keycap: { index: 'FIG. 01B', text: 'Mechanical keyboard — sculpted ivory keycaps' },
  keys: { index: 'FIG. 01B', text: 'Mechanical keyboard — sculpted ivory keycaps' },
  penguin: { index: 'FIG. 01C', text: 'Penguin — open-source companion' },
  tux: { index: 'FIG. 01C', text: 'Tux — open-source companion' },
  chassis: { index: 'FIG. 01D', text: 'Ivory enclosure — molded retro CRT shell' },
  case: { index: 'FIG. 01D', text: 'Ivory enclosure — molded retro CRT shell' },
  bezel: { index: 'FIG. 01D', text: 'Front bezel — matte industrial framing' },
};

const JS_KEYWORDS = new Set([
  'as',
  'async',
  'await',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'default',
  'delete',
  'do',
  'else',
  'enum',
  'export',
  'extends',
  'false',
  'finally',
  'for',
  'from',
  'function',
  'if',
  'implements',
  'import',
  'in',
  'instanceof',
  'interface',
  'let',
  'new',
  'null',
  'of',
  'private',
  'protected',
  'public',
  'readonly',
  'return',
  'static',
  'super',
  'switch',
  'this',
  'throw',
  'true',
  'try',
  'type',
  'typeof',
  'undefined',
  'var',
  'void',
  'while',
  'with',
]);

/* -------------------------------------------------------------------------- */
/* Subtle synthesized hardware foley (opt-in only)                            */
/* -------------------------------------------------------------------------- */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private lastTickAt = 0;

  isEnabled(): boolean {
    return this.enabled;
  }

  toggle(): boolean {
    this.enabled = !this.enabled;
    if (this.enabled) {
      const ctx = this.ensureContext();
      if (ctx) {
        this.playNoiseClick(ctx, 2100, 0.032, 0.022);
        this.playTone(ctx, 620, 740, 0.055, 0.018, 'triangle');
      }
    }
    return this.enabled;
  }

  playClick(): void {
    const ctx = this.readyContext();
    if (!ctx) return;
    this.playNoiseClick(ctx, 1800, 0.028, 0.018);
    this.playTone(ctx, 420, 260, 0.036, 0.016, 'sine');
  }

  playTick(): void {
    const ctx = this.readyContext();
    if (!ctx) return;
    const now = performance.now();
    if (now - this.lastTickAt < 65) return;
    this.lastTickAt = now;
    this.playNoiseClick(ctx, 2600, 0.014, 0.008);
  }

  playToggle(active: boolean): void {
    const ctx = this.readyContext();
    if (!ctx) return;
    this.playNoiseClick(ctx, active ? 2200 : 1400, 0.028, 0.02);
    this.playTone(ctx, active ? 360 : 540, active ? 620 : 320, 0.075, 0.02, 'triangle');
  }

  playOpen(isTerminal: boolean): void {
    const ctx = this.readyContext();
    if (!ctx) return;
    if (isTerminal) {
      this.playTone(ctx, 520, 520, 0.04, 0.018, 'triangle');
      this.playTone(ctx, 780, 780, 0.055, 0.014, 'sine', 0.042);
    } else {
      this.playNoiseClick(ctx, 1500, 0.022, 0.016);
      this.playTone(ctx, 240, 180, 0.06, 0.02, 'sine');
    }
  }

  playClose(): void {
    const ctx = this.readyContext();
    if (!ctx) return;
    this.playTone(ctx, 220, 140, 0.048, 0.018, 'sine');
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtor();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private readyContext(): AudioContext | null {
    if (!this.enabled || document.hidden) return null;
    return this.ensureContext();
  }

  private playTone(
    ctx: AudioContext,
    startFreq: number,
    endFreq: number,
    duration: number,
    peakGain: number,
    type: OscillatorType,
    offset = 0,
  ): void {
    const t0 = ctx.currentTime + offset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, t0);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peakGain, t0 + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.01);
  }

  private playNoiseClick(
    ctx: AudioContext,
    filterFreq: number,
    peakGain: number,
    duration: number,
  ): void {
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.28));
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.value = peakGain;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(ctx.currentTime);
  }
}

/* -------------------------------------------------------------------------- */
/* Source excerpt extraction & safe syntax highlighting                       */
/* -------------------------------------------------------------------------- */

function findMatchingBrace(source: string, openIndex: number): number {
  let depth = 0;
  let i = openIndex;
  const len = source.length;

  while (i < len) {
    const ch = source[i];
    const next = source[i + 1];

    // Single-line comment
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < len && source[i] !== '\n') i += 1;
      continue;
    }

    // Multi-line comment
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < len && !(source[i] === '*' && source[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }

    // Quoted strings
    if (ch === "'" || ch === '"') {
      const quote = ch;
      i += 1;
      while (i < len) {
        if (source[i] === '\\') {
          i += 2;
          continue;
        }
        if (source[i] === quote) {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }

    // Template literals (track nested ${ ... } blocks)
    if (ch === '`') {
      i += 1;
      while (i < len) {
        if (source[i] === '\\') {
          i += 2;
          continue;
        }
        if (source[i] === '$' && source[i + 1] === '{') {
          const exprEnd = findMatchingBrace(source, i + 1);
          i = exprEnd >= 0 ? exprEnd + 1 : len;
          continue;
        }
        if (source[i] === '`') {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }

    if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }

    i += 1;
  }

  return -1;
}

function lineNumberAt(source: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < source.length; i += 1) {
    if (source.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function extractExcerpts(file: SourceFileEntry): SourceExcerpt[] {
  const source = file.raw.replace(/\r\n/g, '\n').trimEnd();
  const lines = source.length > 0 ? source.split('\n') : [];
  const totalLines = lines.length;
  const fullExcerpt: SourceExcerpt = {
    id: 'full',
    label: 'Full file',
    kind: 'full',
    startLine: 1,
    endLine: Math.max(1, totalLines),
    code: source || `// ${file.path} is empty.`,
  };

  if (!source) return [fullExcerpt];

  const found: SourceExcerpt[] = [];
  const seenIds = new Set<string>();
  const pattern =
    /^(?:export\s+)?(?:default\s+)?(?:(?:async\s+)?function\s+([A-Za-z_$][\w$]*)|class\s+([A-Za-z_$][\w$]*)|interface\s+([A-Za-z_$][\w$]*)|const\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*(?::[^=]+)?=>|const\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?function)/gm;

  let match: RegExpExecArray | null = pattern.exec(source);
  while (match !== null) {
    const startIdx = match.index;
    const fnName = match[1];
    const className = match[2];
    const ifaceName = match[3];
    const arrowName = match[4] ?? match[5];
    const name = fnName ?? className ?? ifaceName ?? arrowName;

    if (name && !seenIds.has(name)) {
      const kind: SourceExcerpt['kind'] = className
        ? 'class'
        : ifaceName
          ? 'type'
          : 'fn';

      // Locate opening brace of the declaration body
      let searchFrom = startIdx + match[0].length;
      if (fnName) {
        // Skip parameter list / return type until `{` at top level
        let parenDepth = 0;
        let i = startIdx + match[0].length;
        while (i < source.length) {
          const ch = source[i];
          if (ch === '(') parenDepth += 1;
          else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
          else if (ch === '{' && parenDepth === 0) {
            searchFrom = i;
            break;
          } else if (ch === ';' && parenDepth === 0) {
            searchFrom = -1;
            break;
          }
          i += 1;
        }
      } else {
        const nextBrace = source.indexOf('{', searchFrom);
        const nextSemi = source.indexOf('\n', searchFrom);
        if (nextBrace >= 0 && (nextSemi < 0 || nextBrace <= nextSemi + 40)) {
          searchFrom = nextBrace;
        } else {
          searchFrom = -1;
        }
      }

      if (searchFrom >= 0 && source[searchFrom] === '{') {
        const endBrace = findMatchingBrace(source, searchFrom);
        if (endBrace > searchFrom) {
          const startLine = lineNumberAt(source, startIdx);
          const endLine = lineNumberAt(source, endBrace);
          const lineCount = endLine - startLine + 1;
          if (lineCount >= 3 || name === 'mountScene') {
            const sliceLines = lines.slice(startLine - 1, endLine);
            seenIds.add(name);
            found.push({
              id: name,
              label: kind === 'fn' ? `${name}()` : name,
              kind,
              startLine,
              endLine,
              code: sliceLines.join('\n'),
            });
          }
        }
      }
    }

    match = pattern.exec(source);
  }

  // Prioritize the file's primary export first, then functions, classes, and types
  found.sort((a, b) => {
    if (file.defaultExcerpt) {
      if (a.id === file.defaultExcerpt) return -1;
      if (b.id === file.defaultExcerpt) return 1;
    }
    const rank = (k: SourceExcerpt['kind']): number => (k === 'fn' ? 0 : k === 'class' ? 1 : 2);
    const diff = rank(a.kind) - rank(b.kind);
    return diff !== 0 ? diff : a.startLine - b.startLine;
  });

  // Keep tab rail concise and readable while always offering the entire file
  const curated = found.slice(0, 14);
  return [...curated, fullExcerpt];
}

function appendToken(parent: HTMLElement, text: string, cls: string | null): void {
  if (!text) return;
  if (!cls) {
    parent.appendChild(document.createTextNode(text));
    return;
  }
  const span = document.createElement('span');
  span.className = cls;
  span.textContent = text;
  parent.appendChild(span);
}

function tokenizeLine(parent: HTMLElement, line: string, inBlockComment: boolean): boolean {
  let i = 0;
  const len = line.length;
  let block = inBlockComment;

  while (i < len) {
    if (block) {
      const end = line.indexOf('*/', i);
      if (end === -1) {
        appendToken(parent, line.slice(i), 'tok-com');
        return true;
      }
      appendToken(parent, line.slice(i, end + 2), 'tok-com');
      i = end + 2;
      block = false;
      continue;
    }

    const ch = line[i] ?? '';
    const next = line[i + 1] ?? '';

    if (ch === '/' && next === '/') {
      appendToken(parent, line.slice(i), 'tok-com');
      return false;
    }

    if (ch === '/' && next === '*') {
      const end = line.indexOf('*/', i + 2);
      if (end === -1) {
        appendToken(parent, line.slice(i), 'tok-com');
        return true;
      }
      appendToken(parent, line.slice(i, end + 2), 'tok-com');
      i = end + 2;
      continue;
    }

    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      let j = i + 1;
      while (j < len) {
        if (line[j] === '\\') {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      appendToken(parent, line.slice(i, j), 'tok-str');
      i = j;
      continue;
    }

    if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z_$]/.test(line[i - 1] ?? ''))) {
      let j = i;
      if (ch === '0' && (next === 'x' || next === 'X')) {
        j += 2;
        while (j < len && /[0-9a-fA-F_]/.test(line[j] ?? '')) j += 1;
      } else {
        while (j < len && /[0-9._eE+-]/.test(line[j] ?? '')) {
          const cur = line[j];
          if ((cur === '+' || cur === '-') && line[j - 1] !== 'e' && line[j - 1] !== 'E') break;
          j += 1;
        }
      }
      appendToken(parent, line.slice(i, j), 'tok-num');
      i = j;
      continue;
    }

    if (/[A-Za-z_$]/.test(ch)) {
      let j = i + 1;
      while (j < len && /[A-Za-z0-9_$]/.test(line[j] ?? '')) j += 1;
      const word = line.slice(i, j);
      if (JS_KEYWORDS.has(word)) {
        appendToken(parent, word, 'tok-kw');
      } else if (/^[A-Z][A-Za-z0-9_]*$/.test(word) && word.length > 1) {
        appendToken(parent, word, 'tok-type');
      } else {
        appendToken(parent, word, null);
      }
      i = j;
      continue;
    }

    if (/[{}()[\];:,.=<>!+\-*/&|?]/.test(ch)) {
      appendToken(parent, ch, 'tok-punc');
      i += 1;
      continue;
    }

    appendToken(parent, ch, null);
    i += 1;
  }

  return block;
}

function renderHighlightedSlice(
  target: HTMLElement,
  lines: string[],
  startLine: number,
  fromIdx: number,
  toIdx: number,
  initialBlockComment: boolean,
  append: boolean,
): boolean {
  const fragment = document.createDocumentFragment();
  let inBlockComment = initialBlockComment;
  const end = Math.min(toIdx, lines.length);

  for (let i = fromIdx; i < end; i += 1) {
    const lineText = lines[i] ?? '';
    const row = document.createElement('span');
    row.className = 'code-line';

    const ln = document.createElement('span');
    ln.className = 'code-ln';
    ln.setAttribute('aria-hidden', 'true');
    ln.textContent = String(startLine + i);

    const tx = document.createElement('span');
    tx.className = 'code-tx';
    inBlockComment = tokenizeLine(tx, lineText, inBlockComment);

    row.appendChild(ln);
    row.appendChild(tx);
    fragment.appendChild(row);
  }

  if (append) {
    target.appendChild(fragment);
  } else {
    target.replaceChildren(fragment);
  }

  return inBlockComment;
}

/* -------------------------------------------------------------------------- */
/* WebGL probe & editorial SVG schematic fallback                             */
/* -------------------------------------------------------------------------- */

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_lose_context');
    if (ext) ext.loseContext();
    return true;
  } catch {
    return false;
  }
}

function createSvgElement<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string>,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
  return el;
}

function mountFallbackSchematic(
  stage: HTMLElement,
  onOpenTerminal: () => void,
  onToggleSource: () => void,
): void {
  const wrapper = document.createElement('div');
  wrapper.className = 'scene-fallback';

  const svg = createSvgElement('svg', {
    class: 'scene-fallback__svg',
    viewBox: '0 0 560 360',
    fill: 'none',
    role: 'img',
    'aria-label': 'Technical elevation diagram of a retro CRT computer, keyboard, and penguin',
  });

  // Projection baseline & registration ticks
  svg.appendChild(
    createSvgElement('line', {
      x1: '36',
      y1: '306',
      x2: '524',
      y2: '306',
      stroke: 'currentColor',
      'stroke-opacity': '0.28',
      'stroke-dasharray': '4 4',
    }),
  );

  // CRT chassis
  svg.appendChild(
    createSvgElement('rect', {
      x: '116',
      y: '54',
      width: '214',
      height: '188',
      rx: '10',
      stroke: 'currentColor',
      'stroke-width': '1.6',
    }),
  );
  // Rear casing projection
  svg.appendChild(
    createSvgElement('path', {
      d: 'M330 78L374 98V204L330 222',
      stroke: 'currentColor',
      'stroke-opacity': '0.45',
      'stroke-width': '1.2',
    }),
  );
  // CRT bezel & screen
  svg.appendChild(
    createSvgElement('rect', {
      x: '138',
      y: '74',
      width: '170',
      height: '122',
      rx: '6',
      stroke: 'currentColor',
      'stroke-width': '1.2',
      'stroke-opacity': '0.78',
    }),
  );
  // Screen scanline hints
  for (const y of [96, 114, 132, 150, 168]) {
    svg.appendChild(
      createSvgElement('line', {
        x1: '156',
        y1: String(y),
        x2: y === 150 ? '234' : '286',
        y2: String(y),
        stroke: 'currentColor',
        'stroke-opacity': '0.16',
        'stroke-width': '1',
      }),
    );
  }
  // Safety-orange phosphor prompt cursor
  svg.appendChild(
    createSvgElement('rect', {
      x: '156',
      y: '110',
      width: '9',
      height: '14',
      class: 'fb-accent',
    }),
  );
  // Drive slot & power indicator
  svg.appendChild(
    createSvgElement('line', {
      x1: '144',
      y1: '218',
      x2: '226',
      y2: '218',
      stroke: 'currentColor',
      'stroke-width': '1.4',
      'stroke-opacity': '0.6',
    }),
  );
  svg.appendChild(
    createSvgElement('circle', {
      cx: '296',
      cy: '218',
      r: '3.2',
      class: 'fb-accent',
    }),
  );
  // Swivel neck & base
  svg.appendChild(
    createSvgElement('path', {
      d: 'M184 242H262L252 256H194L184 242Z',
      stroke: 'currentColor',
      'stroke-opacity': '0.55',
      'stroke-width': '1.2',
    }),
  );
  // Mechanical keyboard profile
  svg.appendChild(
    createSvgElement('path', {
      d: 'M98 272H352L372 302H78L98 272Z',
      stroke: 'currentColor',
      'stroke-width': '1.4',
    }),
  );
  // Keycaps rows
  for (let row = 0; row < 2; row += 1) {
    const y = 279 + row * 10;
    for (let col = 0; col < 12; col += 1) {
      svg.appendChild(
        createSvgElement('line', {
          x1: String(108 + col * 19 + row * 4),
          y1: String(y),
          x2: String(121 + col * 19 + row * 4),
          y2: String(y),
          stroke: 'currentColor',
          'stroke-opacity': col === 11 && row === 1 ? '1' : '0.45',
          'stroke-width': '2',
          class: col === 11 && row === 1 ? 'fb-stroke-accent' : '',
        }),
      );
    }
  }

  // Stylized geometric penguin silhouette perched on top right
  svg.appendChild(
    createSvgElement('path', {
      d: 'M424 306C424 274 434 252 452 246C446 238 448 220 462 220C476 220 478 238 472 246C490 252 500 274 500 306',
      stroke: 'currentColor',
      'stroke-width': '1.5',
    }),
  );
  svg.appendChild(
    createSvgElement('path', {
      d: 'M442 306C442 280 448 262 462 262C476 262 482 280 482 306',
      stroke: 'currentColor',
      'stroke-opacity': '0.35',
      'stroke-width': '1.1',
    }),
  );
  svg.appendChild(
    createSvgElement('polygon', {
      points: '462,235 473,239 462,243',
      class: 'fb-accent',
    }),
  );

  // Dimension ticks
  svg.appendChild(
    createSvgElement('line', {
      x1: '86',
      y1: '54',
      x2: '86',
      y2: '242',
      stroke: 'currentColor',
      'stroke-opacity': '0.2',
      'stroke-width': '1',
    }),
  );
  svg.appendChild(
    createSvgElement('circle', {
      cx: '86',
      cy: '54',
      r: '2',
      stroke: 'currentColor',
      'stroke-opacity': '0.4',
    }),
  );
  svg.appendChild(
    createSvgElement('circle', {
      cx: '86',
      cy: '242',
      r: '2',
      stroke: 'currentColor',
      'stroke-opacity': '0.4',
    }),
  );

  const note = document.createElement('p');
  note.className = 'scene-fallback__note';
  note.textContent = 'WebGL unavailable — technical elevation shown';

  const actions = document.createElement('div');
  actions.className = 'scene-fallback__actions';

  const termBtn = document.createElement('button');
  termBtn.type = 'button';
  termBtn.className = 'scene-fallback__btn';
  termBtn.textContent = 'Open terminal';
  termBtn.addEventListener('click', onOpenTerminal);

  const srcBtn = document.createElement('button');
  srcBtn.type = 'button';
  srcBtn.className = 'scene-fallback__btn';
  srcBtn.textContent = 'View source';
  srcBtn.addEventListener('click', onToggleSource);

  actions.appendChild(termBtn);
  actions.appendChild(srcBtn);

  wrapper.appendChild(svg);
  wrapper.appendChild(note);
  wrapper.appendChild(actions);

  const reticles = Array.from(stage.querySelectorAll('.stage-reticle'));
  stage.replaceChildren(...reticles, wrapper);
}

/* -------------------------------------------------------------------------- */
/* Application wiring                                                         */
/* -------------------------------------------------------------------------- */

function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing required element #${id}`);
  return el as T;
}

function normalizeSectionId(raw: string): SectionId | null {
  const key = raw.trim().toLowerCase();
  if (key === 'work' || key === 'community' || key === 'about' || key === 'terminal') {
    return key;
  }
  return null;
}

interface HoverInfo {
  label: string;
  authoritative: boolean;
}

function formatHoverCaption(info: HoverInfo): { index: string; text: string } {
  const trimmed = info.label.trim();
  if (!trimmed) return defaultCaptionState();
  const normalized = trimmed.toLowerCase();

  // Preserve scene.ts el.dataset.caption verbatim with a matching index code
  if (info.authoritative) {
    const mappedIndex = CAPTION_INDEX[normalized];
    if (mappedIndex) {
      return { index: mappedIndex, text: trimmed };
    }
    for (const [token, mapped] of Object.entries(PART_CAPTIONS)) {
      if (normalized === token || normalized.includes(token)) {
        return { index: mapped.index, text: trimmed };
      }
    }
    return { index: 'FIG. 01', text: trimmed };
  }

  for (const [token, mapped] of Object.entries(PART_CAPTIONS)) {
    if (normalized === token || normalized.includes(token)) {
      if (trimmed.includes(' ') && trimmed.length >= 16) {
        return { index: mapped.index, text: trimmed };
      }
      return mapped;
    }
  }

  return { index: 'FIG. 01', text: trimmed };
}

const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
const defaultHeroPrompt = isCoarsePointer
  ? 'Tap the screen to open my terminal'
  : 'Click the screen to open my terminal';
const defaultSourcePrompt = isCoarsePointer
  ? 'Exploded view — swipe horizontally to rotate'
  : 'Exploded view — drag horizontally to rotate';

const appShell = getEl<HTMLDivElement>('app');
const sceneStage = getEl<HTMLDivElement>('scene-stage');
const heroIntro = getEl<HTMLDivElement>('hero-intro');
const sourceInspector = getEl<HTMLDivElement>('source-inspector');
const sourceToggleBtn = getEl<HTMLButtonElement>('source-toggle');
const sourceExitBtn = getEl<HTMLButtonElement>('source-exit');
const sourceFilesEl = getEl<HTMLDivElement>('source-files');
const sourceFileSelectEl = getEl<HTMLSelectElement>('source-file-select');
const sourceTabsEl = getEl<HTMLDivElement>('source-tabs');
const sourcePreEl = getEl<HTMLPreElement>('source-pre');
const sourceCodeEl = getEl<HTMLElement>('source-code');
const sourceGateEl = getEl<HTMLDivElement>('source-gate');
const sourceMoreEl = getEl<HTMLDivElement>('source-more');
const sourcePanelEl = getEl<HTMLDivElement>('source-tabpanel');
const sourceMetaEl = getEl<HTMLSpanElement>('source-meta');
const sourceCopyBtn = getEl<HTMLButtonElement>('source-copy');
const sourceCopyLabel = getEl<HTMLSpanElement>('source-copy-label');
const clockEl = getEl<HTMLTimeElement>('ist-clock');
const soundToggleBtn = getEl<HTMLButtonElement>('sound-toggle');
const soundLabelEl = getEl<HTMLSpanElement>('sound-label');
const figureCaptionEl = document.querySelector<HTMLElement>('.figure-caption');
const figureIndexEl = getEl<HTMLSpanElement>('figure-index');
const figureTextEl = getEl<HTMLSpanElement>('figure-text');
const dialogEl = getEl<HTMLDialogElement>('panel-dialog');
const dialogIndexEl = getEl<HTMLSpanElement>('dialog-index');
const dialogTitleEl = getEl<HTMLHeadingElement>('dialog-title');
const dialogCloseBtn = getEl<HTMLButtonElement>('dialog-close');
const dialogBodyEl = getEl<HTMLDivElement>('dialog-body');
const workSectionEl = getEl<HTMLElement>('work');
const worldOverlayEl = getEl<HTMLDivElement>('world');
const worldEnterLink = document.querySelector<HTMLAnchorElement>('[data-open-world]');
const navButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-open]'));
const workScrollLinks = Array.from(
  document.querySelectorAll<HTMLAnchorElement>('[data-scroll-work]'),
);
const headerWorkLink = document.querySelector<HTMLAnchorElement>('header [data-scroll-work]');

const sound = new SoundEngine();

let sceneHandle: SceneHandle | null = null;
let sceneFailed = false;
let sourceMode = false;
let sourceInitialized = false;
let activeSection: SectionId | null = null;
let panelCleanup: (() => void) | null = null;
let lastFocusedBeforeDialog: HTMLElement | null = null;
let closeTimer: number | null = null;
let copyTimer: number | null = null;
let activeFile: SourceFileEntry = SCENE_FILES[0]!;
let activeExcerpts: SourceExcerpt[] = [];
let activeExcerpt: SourceExcerpt | null = null;
let activeLines: string[] = [];
let renderedLineCount = 0;
let blockCommentCarry = false;
let hoveredSceneInfo: HoverInfo | null = null;

function defaultCaptionState(): { index: string; text: string } {
  if (sceneFailed) {
    return { index: 'FIG. 01', text: 'Schematic fallback — WebGL unavailable' };
  }
  if (sourceMode) {
    return { index: 'FIG. 02', text: defaultSourcePrompt };
  }
  return { index: 'FIG. 01', text: defaultHeroPrompt };
}

function updateFigureCaption(): void {
  const next = hoveredSceneInfo
    ? formatHoverCaption(hoveredSceneInfo)
    : defaultCaptionState();
  figureIndexEl.textContent = next.index;
  figureTextEl.textContent = next.text;
  figureCaptionEl?.classList.toggle('is-highlight', Boolean(hoveredSceneInfo));
}

updateFigureCaption();

/* -------------------------------------------------------------------------- */
/* Live IST Clock                                                             */
/* -------------------------------------------------------------------------- */

const istFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

function updateClock(): void {
  const now = new Date();
  const formatted = istFormatter.format(now);
  clockEl.textContent = `${formatted} IST`;
  clockEl.dateTime = now.toISOString();
}

updateClock();
window.setInterval(updateClock, 1000);

/* -------------------------------------------------------------------------- */
/* Multi-file Source Inspector (lazy parse + on-demand large file rendering)  */
/* -------------------------------------------------------------------------- */

const excerptCache = new Map<string, SourceExcerpt[]>();

function getExcerptsForFile(file: SourceFileEntry): SourceExcerpt[] {
  const cached = excerptCache.get(file.id);
  if (cached) return cached;
  const parsed = extractExcerpts(file);
  excerptCache.set(file.id, parsed);
  return parsed;
}

function updateSourceMeta(): void {
  if (!activeExcerpt) return;
  const total = activeLines.length;
  if (renderedLineCount === 0 && total > 0) {
    sourceMetaEl.textContent = `${activeFile.label} · ${total} lines (${activeFile.kb} KB) · deferred`;
    return;
  }
  const shownEnd = activeExcerpt.startLine + Math.max(0, renderedLineCount - 1);
  if (renderedLineCount < total) {
    sourceMetaEl.textContent = `${activeFile.label} · L${activeExcerpt.startLine}–L${shownEnd} (${renderedLineCount}/${total}L)`;
  } else {
    sourceMetaEl.textContent = `${activeFile.label} · L${activeExcerpt.startLine}–L${activeExcerpt.endLine} · ${total} line${total === 1 ? '' : 's'}`;
  }
}

function renderExpansionControls(): void {
  const remaining = activeLines.length - renderedLineCount;
  if (remaining <= 0) {
    sourceMoreEl.hidden = true;
    sourceMoreEl.replaceChildren();
    return;
  }

  const label = document.createElement('span');
  label.textContent = `Showing ${renderedLineCount} of ${activeLines.length} lines`;

  const actions = document.createElement('div');
  actions.className = 'source-more__actions';

  if (remaining > EXPAND_STEP_LINES) {
    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'source-action-btn source-action-btn--accent';
    nextBtn.textContent = `Show next ${EXPAND_STEP_LINES}`;
    nextBtn.addEventListener('click', () => {
      sound.playTick();
      expandRenderedLines(renderedLineCount + EXPAND_STEP_LINES);
    });
    actions.appendChild(nextBtn);
  }

  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className =
    remaining > EXPAND_STEP_LINES
      ? 'source-action-btn'
      : 'source-action-btn source-action-btn--accent';
  allBtn.textContent = `Show remaining ${remaining}`;
  allBtn.addEventListener('click', () => {
    sound.playClick();
    expandRenderedLines(activeLines.length);
  });
  actions.appendChild(allBtn);

  sourceMoreEl.replaceChildren(label, actions);
  sourceMoreEl.hidden = false;
}

function expandRenderedLines(targetCount: number): void {
  if (!activeExcerpt) return;
  const clamped = Math.min(targetCount, activeLines.length);
  if (clamped <= renderedLineCount) return;

  const isFresh = renderedLineCount === 0;
  sourceGateEl.hidden = true;
  sourcePreEl.hidden = false;

  blockCommentCarry = renderHighlightedSlice(
    sourceCodeEl,
    activeLines,
    activeExcerpt.startLine,
    renderedLineCount,
    clamped,
    blockCommentCarry,
    !isFresh,
  );
  renderedLineCount = clamped;
  renderExpansionControls();
  updateSourceMeta();
}

function renderDeferredGate(excerpt: SourceExcerpt): void {
  const fnCount = Math.max(0, activeExcerpts.filter((e) => e.kind === 'fn').length);
  const eyebrow = document.createElement('p');
  eyebrow.className = 'source-gate__eyebrow';
  eyebrow.textContent = `${activeFile.path} · ${activeFile.kb} KB`;

  const title = document.createElement('p');
  title.className = 'source-gate__title';
  title.textContent = `Full file (${activeLines.length} lines)`;

  const desc = document.createElement('p');
  desc.className = 'source-gate__desc';
  desc.textContent =
    fnCount > 0
      ? `Deferred so scrolling stays crisp. Pick one of the ${fnCount} extracted functions above, preview the top lines, or render the entire file.`
      : 'Deferred so scrolling stays crisp. Preview the top lines or render the entire file on demand.';

  const actions = document.createElement('div');
  actions.className = 'source-gate__actions';

  const previewBtn = document.createElement('button');
  previewBtn.type = 'button';
  previewBtn.className = 'source-action-btn source-action-btn--accent';
  previewBtn.textContent = `Preview first ${PREVIEW_LINES} lines`;
  previewBtn.addEventListener('click', () => {
    sound.playClick();
    expandRenderedLines(PREVIEW_LINES);
    sourcePanelEl.scrollTop = 0;
  });

  const renderAllBtn = document.createElement('button');
  renderAllBtn.type = 'button';
  renderAllBtn.className = 'source-action-btn';
  renderAllBtn.textContent = `Render all ${excerpt.endLine} lines`;
  renderAllBtn.addEventListener('click', () => {
    sound.playClick();
    expandRenderedLines(activeLines.length);
    sourcePanelEl.scrollTop = 0;
  });

  actions.appendChild(previewBtn);
  actions.appendChild(renderAllBtn);

  sourcePreEl.hidden = true;
  sourceCodeEl.replaceChildren();
  sourceMoreEl.hidden = true;
  sourceMoreEl.replaceChildren();
  sourceGateEl.replaceChildren(eyebrow, title, desc, actions);
  sourceGateEl.hidden = false;
  updateSourceMeta();
}

function selectExcerpt(excerpt: SourceExcerpt, playFeedback = false): void {
  activeExcerpt = excerpt;
  activeLines = excerpt.code.split('\n');
  renderedLineCount = 0;
  blockCommentCarry = false;
  if (playFeedback) sound.playTick();

  const tabButtons = Array.from(sourceTabsEl.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  for (const btn of tabButtons) {
    const selected = btn.dataset.excerptId === excerpt.id;
    btn.setAttribute('aria-selected', String(selected));
    btn.tabIndex = selected ? 0 : -1;
    if (selected) {
      btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  sourcePanelEl.scrollTop = 0;
  sourcePanelEl.scrollLeft = 0;
  sourceCopyLabel.textContent = 'Copy';
  sourceCopyBtn.classList.remove('is-copied');

  // Defer large full-file DOM tokenization until explicitly requested
  if (excerpt.kind === 'full' && activeLines.length > FULL_GATE_LINES) {
    renderDeferredGate(excerpt);
    return;
  }

  // Cap initial render for very large single functions with inline expand controls
  const initialCount =
    activeLines.length > FULL_GATE_LINES ? PREVIEW_LINES : activeLines.length;
  expandRenderedLines(initialCount);
}

function buildSourceTabs(excerpts: SourceExcerpt[]): void {
  const fragment = document.createDocumentFragment();
  for (const excerpt of excerpts) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('role', 'tab');
    btn.className = 'source-tab';
    btn.dataset.excerptId = excerpt.id;
    btn.setAttribute('aria-selected', 'false');
    btn.setAttribute('aria-controls', 'source-tabpanel');

    const label = document.createElement('span');
    label.textContent = excerpt.label;
    btn.appendChild(label);

    const badge = document.createElement('span');
    badge.className = 'source-tab__badge';
    badge.textContent = `${excerpt.endLine - excerpt.startLine + 1}L`;
    btn.appendChild(badge);

    btn.addEventListener('click', () => selectExcerpt(excerpt, true));
    fragment.appendChild(btn);
  }

  sourceTabsEl.replaceChildren(fragment);
}

function selectSourceFile(fileId: string, playFeedback = false): void {
  const file = SCENE_FILES.find((f) => f.id === fileId) ?? SCENE_FILES[0];
  if (!file) return;
  activeFile = file;
  if (playFeedback) sound.playTick();

  sourceFileSelectEl.value = file.id;
  const fileButtons = Array.from(
    sourceFilesEl.querySelectorAll<HTMLButtonElement>('.source-file-btn'),
  );
  for (const btn of fileButtons) {
    const selected = btn.dataset.fileId === file.id;
    btn.setAttribute('aria-pressed', String(selected));
    if (selected) {
      btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  activeExcerpts = getExcerptsForFile(file);
  buildSourceTabs(activeExcerpts);

  const defaultExcerpt =
    (file.defaultExcerpt
      ? activeExcerpts.find((e) => e.id === file.defaultExcerpt)
      : undefined) ??
    activeExcerpts.find((e) => e.kind === 'fn') ??
    activeExcerpts[0];

  if (defaultExcerpt) {
    selectExcerpt(defaultExcerpt, false);
  }
}

function initSourceFileChooser(): void {
  if (sourceInitialized) return;
  sourceInitialized = true;

  const chipFragment = document.createDocumentFragment();
  const selectFragment = document.createDocumentFragment();

  for (const file of SCENE_FILES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'source-file-btn';
    btn.dataset.fileId = file.id;
    btn.setAttribute('aria-pressed', 'false');

    const name = document.createElement('span');
    name.textContent = file.label;
    const count = document.createElement('span');
    count.className = 'source-file-btn__lines';
    count.textContent = `${file.lineCount}`;
    btn.appendChild(name);
    btn.appendChild(count);

    btn.addEventListener('click', () => {
      if (activeFile.id !== file.id) {
        selectSourceFile(file.id, true);
      }
    });
    chipFragment.appendChild(btn);

    const opt = document.createElement('option');
    opt.value = file.id;
    opt.textContent = `${file.label} (${file.lineCount}L)`;
    selectFragment.appendChild(opt);
  }

  sourceFilesEl.replaceChildren(chipFragment);
  sourceFileSelectEl.replaceChildren(selectFragment);
  sourceFileSelectEl.addEventListener('change', () => {
    selectSourceFile(sourceFileSelectEl.value, true);
  });

  selectSourceFile(SCENE_FILES[0]!.id, false);
}

sourceTabsEl.addEventListener('keydown', (event) => {
  const tabs = Array.from(sourceTabsEl.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  if (tabs.length === 0) return;
  const currentIdx = tabs.findIndex((t) => t === document.activeElement);
  if (currentIdx < 0) return;

  let nextIdx = -1;
  if (event.key === 'ArrowRight') nextIdx = (currentIdx + 1) % tabs.length;
  else if (event.key === 'ArrowLeft') nextIdx = (currentIdx - 1 + tabs.length) % tabs.length;
  else if (event.key === 'Home') nextIdx = 0;
  else if (event.key === 'End') nextIdx = tabs.length - 1;

  if (nextIdx >= 0) {
    event.preventDefault();
    const targetTab = tabs[nextIdx];
    const targetExcerpt = activeExcerpts.find((e) => e.id === targetTab?.dataset.excerptId);
    if (targetTab && targetExcerpt) {
      targetTab.focus();
      selectExcerpt(targetExcerpt, true);
    }
  }
});

async function copyActiveExcerpt(): Promise<void> {
  if (!activeExcerpt) return;
  const text = activeExcerpt.code;
  let copied = false;

  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    area.remove();
  }

  sound.playClick();
  sourceCopyLabel.textContent = copied ? 'Copied' : 'Unavailable';
  sourceCopyBtn.classList.toggle('is-copied', copied);

  if (copyTimer !== null) window.clearTimeout(copyTimer);
  copyTimer = window.setTimeout(() => {
    sourceCopyLabel.textContent = 'Copy';
    sourceCopyBtn.classList.remove('is-copied');
  }, 1600);
}

sourceCopyBtn.addEventListener('click', () => {
  void copyActiveExcerpt();
});

function setSourceMode(enabled: boolean, options: { focusToggle?: boolean } = {}): void {
  if (sourceMode === enabled) return;
  sourceMode = enabled;
  sound.playToggle(enabled);

  appShell.classList.toggle('is-source', enabled);
  sourceToggleBtn.setAttribute('aria-pressed', String(enabled));

  if (enabled) {
    initSourceFileChooser();
    heroIntro.classList.add('is-leaving');
    heroIntro.hidden = true;
    sourceInspector.hidden = false;
    sourceInspector.classList.add('is-entering');
    window.requestAnimationFrame(() => {
      sourceInspector.classList.remove('is-entering');
      sourceExitBtn.focus({ preventScroll: true });
    });
  } else {
    sourceInspector.hidden = true;
    heroIntro.hidden = false;
    heroIntro.classList.remove('is-leaving');
    if (options.focusToggle) {
      sourceToggleBtn.focus({ preventScroll: true });
    }
  }

  try {
    sceneHandle?.setSource(enabled);
  } catch {
    // Keep UI responsive if scene bridge rejects
  }

  updateFigureCaption();
}

sourceToggleBtn.addEventListener('click', () => {
  setSourceMode(!sourceMode);
});

sourceExitBtn.addEventListener('click', () => {
  setSourceMode(false, { focusToggle: true });
});

/* -------------------------------------------------------------------------- */
/* Accessible Dialog System                                                   */
/* -------------------------------------------------------------------------- */

let isWorkInView = false;

function syncHeaderWorkCurrent(): void {
  if (!headerWorkLink) return;
  if (activeSection === 'work' || (activeSection === null && isWorkInView)) {
    headerWorkLink.setAttribute('aria-current', 'true');
  } else {
    headerWorkLink.removeAttribute('aria-current');
  }
}

function updateNavCurrent(id: SectionId | null): void {
  for (const btn of navButtons) {
    const target = btn.dataset.open;
    if (target === id) {
      btn.setAttribute('aria-current', 'true');
    } else {
      btn.removeAttribute('aria-current');
    }
  }
  syncHeaderWorkCurrent();
}

function teardownPanel(): void {
  if (panelCleanup) {
    try {
      panelCleanup();
    } catch {
      // Never block dialog transitions on cleanup errors
    }
    panelCleanup = null;
  }
  dialogBodyEl.replaceChildren();
}

function finalizeDialogClose(): void {
  if (closeTimer !== null) {
    window.clearTimeout(closeTimer);
    closeTimer = null;
  }
  dialogEl.classList.remove('dialog--closing');
  if (dialogEl.open) {
    dialogEl.close();
  }
  teardownPanel();
  const prevSection = activeSection;
  activeSection = null;
  updateNavCurrent(null);

  if (worldUI.isOpen()) {
    lastFocusedBeforeDialog = null;
    worldUI.focusReturn();
    return;
  }

  const returnTarget =
    lastFocusedBeforeDialog && lastFocusedBeforeDialog.isConnected
      ? lastFocusedBeforeDialog
      : prevSection
        ? document.querySelector<HTMLElement>(`[data-open="${prevSection}"]`) ?? headerWorkLink
        : null;
  lastFocusedBeforeDialog = null;
  returnTarget?.focus({ preventScroll: true });
}

function closeDialog(): void {
  if (!dialogEl.open || closeTimer !== null) return;
  sound.playClose();
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    finalizeDialogClose();
    return;
  }
  dialogEl.classList.add('dialog--closing');
  closeTimer = window.setTimeout(finalizeDialogClose, 155);
}

function openSection(rawId: string): void {
  const key = rawId.trim().toLowerCase();
  if (key === 'source') {
    if (dialogEl.open) finalizeDialogClose();
    setSourceMode(!sourceMode, { focusToggle: sourceMode });
    return;
  }

  const id = normalizeSectionId(key);
  if (!id) return;

  if (closeTimer !== null) {
    window.clearTimeout(closeTimer);
    closeTimer = null;
    dialogEl.classList.remove('dialog--closing');
  }

  if (!dialogEl.open) {
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body) {
      lastFocusedBeforeDialog = active;
    } else {
      lastFocusedBeforeDialog = document.querySelector<HTMLElement>(`[data-open="${id}"]`);
    }
  }

  teardownPanel();
  activeSection = id;
  updateNavCurrent(id);

  const meta = SECTION_META[id];
  dialogIndexEl.textContent = meta.index;
  dialogTitleEl.textContent = meta.title;
  dialogEl.classList.toggle('dialog--terminal', id === 'terminal');

  // Terminal gets a clean unstyled host; editorial panels get .panel-content
  const host = document.createElement('div');
  host.className = id === 'terminal' ? 'terminal-host' : 'panel-content';
  dialogBodyEl.appendChild(host);
  dialogBodyEl.scrollTop = 0;

  try {
    const cleanup = renderPanel(host, id, openSection);
    if (typeof cleanup === 'function') {
      panelCleanup = cleanup;
    }
  } catch {
    const fallback = document.createElement('p');
    fallback.className = 'dialog-error';
    fallback.textContent = `Could not render ${meta.title.toLowerCase()} right now.`;
    dialogBodyEl.replaceChildren(fallback);
  }

  if (!dialogEl.open) {
    dialogEl.showModal();
  }

  sound.playOpen(id === 'terminal');

  // Respect terminal auto-focus; otherwise focus close button cleanly
  window.requestAnimationFrame(() => {
    const focused = document.activeElement;
    if (!focused || !dialogEl.contains(focused)) {
      dialogCloseBtn.focus({ preventScroll: true });
    }
  });
}

for (const btn of navButtons) {
  btn.addEventListener('click', () => {
    const id = btn.dataset.open;
    if (id) openSection(id);
  });
}

dialogCloseBtn.addEventListener('click', () => closeDialog());

dialogEl.addEventListener('cancel', (event) => {
  event.preventDefault();
  closeDialog();
});

dialogEl.addEventListener('click', (event) => {
  if (event.target === dialogEl) {
    closeDialog();
  }
});

// Brand mark & work section deep-link navigation (Back/Forward + reduced motion)
function preferredScrollBehavior(): ScrollBehavior {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

function navigateToWork(pushHash: boolean): void {
  if (dialogEl.open) finalizeDialogClose();
  if (pushHash && window.location.hash !== '#work') {
    history.pushState(null, '', '#work');
  }
  workSectionEl.scrollIntoView({ behavior: preferredScrollBehavior(), block: 'start' });
  workSectionEl.focus({ preventScroll: true });
}

function navigateToTop(options: { pushHash: boolean; resetSource: boolean; focusHome: boolean }): void {
  if (dialogEl.open) closeDialog();
  if (options.resetSource && sourceMode) setSourceMode(false);
  if (options.pushHash && window.location.hash && window.location.hash !== '#top') {
    history.pushState(null, '', `${window.location.pathname}${window.location.search}`);
  }
  window.scrollTo({ top: 0, behavior: preferredScrollBehavior() });
  if (options.focusHome) {
    homeLink?.focus({ preventScroll: true });
  }
}

const homeLink = document.querySelector<HTMLAnchorElement>('[data-action="home"]');
homeLink?.addEventListener('click', (event) => {
  event.preventDefault();
  sound.playClick();
  navigateToTop({ pushHash: true, resetSource: true, focusHome: false });
});

for (const link of workScrollLinks) {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    sound.playClick();
    navigateToWork(true);
  });
}

mountWorkSection(workSectionEl, () => {
  sound.playClick();
  navigateToTop({ pushHash: true, resetSource: false, focusHome: true });
});

const workObserver = new IntersectionObserver(
  (entries) => {
    const entry = entries[0];
    if (!entry) return;
    isWorkInView = entry.isIntersecting;
    syncHeaderWorkCurrent();
  },
  { threshold: 0.15 },
);
workObserver.observe(workSectionEl);

function syncAllSoundButtons(enabled: boolean): void {
  soundToggleBtn.setAttribute('aria-pressed', String(enabled));
  soundLabelEl.textContent = enabled ? 'Sound on' : 'Sound off';
  worldUI.syncSound(enabled);
}

let worldOpenedViaPush = false;

const worldUI = createWorldUI(worldOverlayEl, {
  openSection: (id: string) => openSection(id),
  onClose: () => closeWorld({ fromUI: true }),
  isSoundEnabled: () => sound.isEnabled(),
  onToggleSound: () => {
    const on = sound.toggle();
    syncAllSoundButtons(on);
    return on;
  },
  onClickSound: () => sound.playClick(),
  onTickSound: () => sound.playTick(),
});

function openWorld(pushHash: boolean): void {
  if (dialogEl.open) finalizeDialogClose();
  if (worldUI.isOpen()) return;
  if (pushHash && window.location.hash !== '#world') {
    history.pushState(null, '', '#world');
    worldOpenedViaPush = true;
  }
  document.documentElement.classList.add('is-world-open');
  worldUI.open();
}

function closeWorld(options: { fromUI: boolean }): void {
  if (!worldUI.isOpen()) return;
  worldUI.close();
  document.documentElement.classList.remove('is-world-open');

  if (options.fromUI) {
    if (worldOpenedViaPush) {
      worldOpenedViaPush = false;
      history.back();
    } else if (window.location.hash === '#world') {
      history.pushState(null, '', `${window.location.pathname}${window.location.search}`);
    }
  } else {
    worldOpenedViaPush = false;
  }

  window.requestAnimationFrame(() => {
    if (!worldUI.isOpen() && !dialogEl.open) {
      worldEnterLink?.focus({ preventScroll: true });
    }
  });
}

worldEnterLink?.addEventListener('click', (event) => {
  event.preventDefault();
  sound.playToggle(true);
  openWorld(true);
});

window.addEventListener('hashchange', () => {
  const hash = window.location.hash;
  if (hash === '#world') {
    openWorld(false);
    return;
  }
  if (worldUI.isOpen()) {
    closeWorld({ fromUI: false });
  }
  if (hash === '#work') {
    navigateToWork(false);
  } else if (hash === '' || hash === '#top') {
    navigateToTop({ pushHash: false, resetSource: false, focusHome: false });
  }
});

// Handle initial deep-links (#work or #world)
if (window.location.hash === '#world') {
  openWorld(false);
} else if (window.location.hash === '#work') {
  isWorkInView = true;
  syncHeaderWorkCurrent();
}

// Escape exits campus tour -> world overlay -> source mode (when no dialog sits above)
window.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || dialogEl.open) return;
  if (worldUI.isInCampus()) {
    event.preventDefault();
    worldUI.exitCampus();
    return;
  }
  if (worldUI.isOpen()) {
    event.preventDefault();
    sound.playClose();
    closeWorld({ fromUI: true });
    return;
  }
  if (sourceMode) {
    event.preventDefault();
    setSourceMode(false, { focusToggle: true });
  }
});

/* -------------------------------------------------------------------------- */
/* Sound Toggle                                                               */
/* -------------------------------------------------------------------------- */

soundToggleBtn.addEventListener('click', () => {
  const on = sound.toggle();
  syncAllSoundButtons(on);
});

/* -------------------------------------------------------------------------- */
/* Interactive Scene Hover Discovery (delegation + attribute observer)        */
/* -------------------------------------------------------------------------- */

function readHoverLabelFromElement(el: Element): HoverInfo | null {
  const captionAttr = el.getAttribute('data-caption');
  if (captionAttr) {
    const clean = captionAttr.trim();
    const low = clean.toLowerCase();
    if (clean && low !== 'none' && low !== 'false' && low !== 'null' && low !== 'idle') {
      return { label: clean, authoritative: true };
    }
  }

  const raw =
    el.getAttribute('data-hover') ??
    el.getAttribute('data-part') ??
    el.getAttribute('data-label') ??
    el.getAttribute('data-hovered');
  if (raw) {
    const clean = raw.trim();
    const low = clean.toLowerCase();
    if (clean && low !== 'none' && low !== 'false' && low !== 'null' && low !== 'idle') {
      return { label: clean, authoritative: false };
    }
  }

  if (el !== sceneStage) {
    const title = el.getAttribute('title');
    if (title && title.trim()) return { label: title.trim(), authoritative: false };
    if (el.tagName !== 'CANVAS') {
      const aria = el.getAttribute('aria-label');
      if (aria && aria.trim()) return { label: aria.trim(), authoritative: false };
    }
  }
  return null;
}

function resolveHoverLabel(target: EventTarget | null): HoverInfo | null {
  if (target instanceof Element && sceneStage.contains(target)) {
    let cursor: Element | null = target;
    while (cursor && cursor !== sceneStage) {
      const info = readHoverLabelFromElement(cursor);
      if (info) return info;
      cursor = cursor.parentElement;
    }
  }
  return readHoverLabelFromElement(sceneStage);
}

function setHoveredLabel(next: HoverInfo | null): void {
  if (
    hoveredSceneInfo?.label === next?.label &&
    hoveredSceneInfo?.authoritative === next?.authoritative
  ) {
    return;
  }
  hoveredSceneInfo = next;
  updateFigureCaption();
}

sceneStage.addEventListener('pointerover', (event) => {
  setHoveredLabel(resolveHoverLabel(event.target));
});

sceneStage.addEventListener('pointermove', (event) => {
  setHoveredLabel(resolveHoverLabel(event.target));
});

sceneStage.addEventListener('pointerleave', () => {
  setHoveredLabel(null);
});

const sceneAttrObserver = new MutationObserver((mutations) => {
  const last = mutations[mutations.length - 1];
  const target = last?.target instanceof Element ? last.target : sceneStage;
  const label = readHoverLabelFromElement(target) ?? readHoverLabelFromElement(sceneStage);
  setHoveredLabel(label);
});
sceneAttrObserver.observe(sceneStage, {
  attributes: true,
  subtree: true,
  attributeFilter: ['data-caption', 'data-hover', 'data-part', 'data-label', 'data-hovered', 'title'],
});

/* -------------------------------------------------------------------------- */
/* Mount 3D Scene (with WebGL & context-loss fallback)                        */
/* -------------------------------------------------------------------------- */

function activateFallback(): void {
  if (sceneFailed) return;
  sceneFailed = true;
  if (sceneHandle) {
    try {
      sceneHandle.dispose();
    } catch {
      // Ignore disposal errors on failed WebGL context
    }
    sceneHandle = null;
  }
  mountFallbackSchematic(
    sceneStage,
    () => openSection('terminal'),
    () => setSourceMode(!sourceMode),
  );
  updateFigureCaption();
}

if (!isWebGLAvailable()) {
  activateFallback();
} else {
  try {
    const mounted: SceneHandle = mountScene(sceneStage, openSection);
    sceneHandle = mounted;
    if (sourceMode) {
      mounted.setSource(true);
    }
    sceneStage.addEventListener(
      'webglcontextlost',
      (event) => {
        event.preventDefault();
        activateFallback();
      },
      true,
    );
  } catch {
    activateFallback();
  }
}

window.addEventListener('beforeunload', () => {
  sceneAttrObserver.disconnect();
  workObserver.disconnect();
  teardownPanel();
  worldUI.dispose();
  try {
    sceneHandle?.dispose();
  } catch {
    // Ignore errors during teardown
  }
});
