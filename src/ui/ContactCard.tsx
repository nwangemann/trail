import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { PROFILE } from '../content/resume.ts';
import { SPACE_LABELS } from '../core/describe.ts';
import { panelInset } from '../core/layout.ts';
import { HOME, formatRoute } from '../core/route.ts';
import { lastInputWasKeyboard } from '../state/input.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';
import { focusDock, focusDockAfterMove } from './focus.ts';
import { KeyCap } from './KeyCap.tsx';
import { useWindowSize } from './useWindowSize.ts';

/**
 * The contact card, shown at `#/contact`: the name, the title, and the two links from
 * `PROFILE.links` (the public GitHub and LinkedIn profiles; ADR 4) as two large buttons.
 *
 * It is small on purpose. Everything on it is in view the moment it opens, at any window
 * size, with nothing to scroll: it is as tall as its content, not as tall as the room the
 * camera leaves for a panel. It sits in that room all the same (the right of a wide window,
 * the foot of a narrow one, from `panelInset`), so the office stays in view beside it.
 *
 * The links come first in the page's order, so Tab reaches them before Close; opened from the
 * keyboard, the first link takes focus. Closing hands focus to the dock.
 */
export function ContactCard() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  if (route.space !== 'contact') return null;
  return <Card />;
}

function Card() {
  const { width, height } = useWindowSize();
  const inset = panelInset(width, height);
  const side = inset.right > 0;
  const card = useRef<HTMLElement>(null);
  const first = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (lastInputWasKeyboard()) first.current?.focus();
  }, []);

  // Closing: if focus was on the card it would be lost with it, so the dock takes it.
  useLayoutEffect(() => {
    const el = card.current;
    return () => {
      if (el?.contains(document.activeElement)) focusDock(el);
    };
  }, []);

  return (
    <aside
      ref={card}
      className={side ? 'contact-card contact-side' : 'contact-card contact-sheet'}
      aria-label={SPACE_LABELS.contact}
      style={side ? { width: `${inset.right * 100}%` } : undefined}
    >
      <header className="contact-head">
        <h2>{PROFILE.name}</h2>
        <p>
          {PROFILE.title} · {PROFILE.location}
        </p>
      </header>
      <ul className="contact-links">
        {PROFILE.links.map((link, i) => (
          <li key={link.id}>
            <a
              ref={i === 0 ? first : undefined}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="contact-label">{link.label}</span>
              <span className="contact-address">{link.text}</span>
              <span className="visually-hidden"> (opens in a new tab)</span>
              <span className="contact-arrow" aria-hidden="true">
                ↗
              </span>
            </a>
          </li>
        ))}
      </ul>
      <a
        className="contact-close"
        href={formatRoute(HOME)}
        aria-keyshortcuts="Escape"
        onClick={focusDockAfterMove}
      >
        Close <KeyCap>Esc</KeyCap>
      </a>
    </aside>
  );
}
