import './work.css';
import { PROJECTS } from './projects';

export function mountWorkSection(root: HTMLElement, home: () => void): void {
  root.innerHTML = `
    <header><h2 id="work-heading">Projects<span>.</span></h2>
      <a href="https://github.com/fossism?tab=repositories">All repositories ↗</a>
    </header>
    ${PROJECTS.map(p => `
      <article>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p.icon}"/></svg>
        <div>
          <h3><a href="${p.live ?? p.source}">${p.name} ↗</a></h3>
          <p>${p.desc}</p>
          <small>${p.stack} · <a href="${p.source}">Source</a></small>
        </div>
        <small>${p.date}</small>
      </article>`).join('')}
    <section class="sketches" aria-label="Project diagrams">
      <figure>
        <svg viewBox="0 0 300 140" role="img" aria-label="Three chat services connected to one local socket">
          <path d="M92 30H108Q124 30 124 46V94Q124 110 108 110H92M92 70H164M154 64l10 6-10 6"/>
          <rect x="174" y="49" width="108" height="42" rx="6"/>
          <text x="16" y="34">WhatsApp</text><text x="16" y="74">Telegram</text>
          <text x="16" y="114">Matrix</text><text x="188" y="74">Unix socket</text>
        </svg>
        <figcaption>01 / chaind-cli · One interface for three chat services</figcaption>
      </figure>
      <figure>
        <svg viewBox="0 0 300 140" role="img" aria-label="27 registered guests absent, 53 registered attendees and seven walk-ins">
          <circle cx="121" cy="70" r="56"/><circle cx="179" cy="70" r="56"/>
          <text x="88" y="74">27</text><text x="143" y="74">53</text><text x="201" y="74">7</text>
          <text x="13" y="32">RSVPs</text><text x="218" y="32">Check-ins</text>
        </svg>
        <figcaption>02 / fossmeet · An example guest list</figcaption>
      </figure>
    </section>
    <section id="blog" aria-labelledby="blog-title">
      <header><h2 id="blog-title">Blog<span>.</span></h2>
        <a href="https://imrohit.bearblog.dev/blog/">Bear Blog ↗</a>
      </header>
      <details>
        <summary>What goes inside a QR code?</summary>
        <p>Scan a QR code for a café menu and you’ll usually find a URL. The interesting bit is whose URL it is. A link to the café’s own site can keep working as long as the café maintains that address. A link to a QR service adds a second dependency to every printed menu.</p>
        <p>There’s a trade-off. A redirect lets you change the destination after printing. For a menu, I’d use a stable address like /menu on the café’s domain and change the page behind it. That keeps the useful part of a redirect under the café’s control.</p>
        <p>Try this with <a href="https://fossism.github.io/openqr/">OpenQR</a>: encode a short sentence, switch your phone to airplane mode and scan it. The words are right there in the squares.</p>
      </details>
      <details>
        <summary>A guest list has more than one count</summary>
        <p>Suppose 80 people sign up for a meetup. At the door, 53 check in and another seven walk in without registering. How many people came? Sixty. How many registrations went unused? Twenty-seven. Subtracting attendance from registrations gives you the wrong answer.</p>
        <p>This is why I like to keep the RSVP and the check-in as separate events. An RSVP helps you order lunch. A check-in tells you who was there. Keeping both makes it possible to answer a third question later: how much room should we leave for walk-ins next time?</p>
        <p>Related project: <a href="https://github.com/fossism/foss-event-cli">fossmeet</a>.</p>
      </details>
      <h3><a href="https://imrohit.bearblog.dev/why-bihar-needs-strong-technical-internship-opportunities/">Why Bihar Needs Strong Technical Internship Opportunities? ↗</a></h3>
      <small>09 Dec 2025 · Bear Blog</small>
    </section>
    <footer><a href="mailto:fossrohit@gmail.com">fossrohit@gmail.com</a>
      <button type="button">Back to top ↑</button>
    </footer>`;
  root.querySelector('button')!.addEventListener('click', home);
}
