import { CAREER, PROFILE, SKILLS, formatRange } from '../content/resume.ts';

/** The name's words: the build draws one set of letters for each (`scripts/name-art.ts`). */
const WORDS = PROFILE.name.split(' ');

/**
 * The resume as a plain, accessible page. It is what paints first, what screen readers and
 * search engines read, and what is shown when the 3D scene cannot run. It reads the same
 * content modules as the scene, so the two never disagree. It lists the career, skills and
 * contact; the projects are shown only in the scene. Section ids match the routes
 * (`#/career` ↔ `id="career"`).
 *
 * Its first screen is the overlook, the view the scene comes to rest on: a window-high band with
 * the dusk sky, the name in the scene's slab face standing on the horizon as the monument does,
 * and the title and summary on the dark ground at the foot, where the scene has its own title
 * block. The letters are drawn by the build and placed in the page outside React
 * (`scripts/name-art.ts`); the heading shows them by reference and keeps the name as text for
 * assistive technology, for print, and wherever the letters are not in the page. The navigation
 * lies over the top of the band, so the print button arriving later moves nothing. The rest of
 * the resume follows below, set as a page.
 *
 * `sceneLink` offers the way back to the 3D view; it is off when the scene could not run.
 * `printButton` offers "Print or save as PDF"; it is off until the page's script runs, since
 * it needs one. Printing gives the resume in black on white (`@media print` in `styles/page.css`).
 */
export function Resume({
  sceneLink = true,
  printButton = false,
}: {
  sceneLink?: boolean;
  printButton?: boolean;
}) {
  // Latest first: the usual order for a written resume. The scene walks oldest to latest.
  const stops = CAREER.toReversed();
  return (
    <main className="resume">
      <div className="band">
        <nav className="resume-nav" aria-label="On this page">
          <a href="#career">Career</a>
          <a href="#skills">Skills</a>
          <a href="#contact">Contact</a>
          {printButton && (
            <button type="button" className="print-button" onClick={() => window.print()}>
              Print or save as PDF
            </button>
          )}
          {sceneLink && (
            <a className="scene-link" href="./">
              3D view
            </a>
          )}
        </nav>
        <div className="band-sky">
          <h1 className="first-name">
            <span>{PROFILE.name}</span>
            {WORDS.map((word, i) => (
              <svg key={word} aria-hidden="true" focusable="false">
                <use href={`#name-word-${i}`} />
              </svg>
            ))}
          </h1>
        </div>
        <header className="band-ground">
          <div className="band-words">
            <p className="title">
              {PROFILE.title} · {PROFILE.location}
            </p>
            <p className="summary">{PROFILE.summary}</p>
            <a className="more" href="#career">
              The resume
            </a>
          </div>
        </header>
      </div>
      <ul className="facts">
        {PROFILE.facts.map((f) => (
          <li key={f.label}>
            <strong>{f.value}</strong> {f.label}
          </li>
        ))}
      </ul>

      <section id="career" aria-labelledby="career-heading">
        <h2 id="career-heading">Career</h2>
        <ol className="stops">
          {stops.map((s) => (
            <li key={s.id} id={`career-${s.id}`}>
              <h3>{s.role}</h3>
              <p className="meta">
                {s.organization} · {s.location} · {formatRange(s)}
              </p>
              <p className="growth">{s.growth}</p>
              <ul>
                {s.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      <section id="skills" aria-labelledby="skills-heading">
        <h2 id="skills-heading">Skills</h2>
        <dl className="skills">
          {SKILLS.map((g) => (
            <div key={g.name}>
              <dt>{g.name}</dt>
              <dd>{g.skills.join(', ')}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="contact" aria-labelledby="contact-heading">
        <h2 id="contact-heading">Contact</h2>
        <ul className="contact">
          {PROFILE.links.map((l) => (
            <li key={l.id}>
              {l.label}: <a href={l.href}>{l.text}</a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
