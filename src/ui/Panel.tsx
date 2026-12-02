import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { panelInset } from '../core/layout.ts';
import { formatRoute, type Route } from '../core/route.ts';
import { lastInputWasKeyboard } from '../state/input.ts';
import { focusDock, focusDockAfterMove } from './focus.ts';
import { KeyCap } from './KeyCap.tsx';
import { useWindowSize } from './useWindowSize.ts';

/**
 * The panel for one stop or one project: a side panel on a wide window, a sheet above the dock
 * on a narrow one. It is laid out from `panelInset`, the same numbers the camera uses to keep
 * its subject clear of the panel. Previous, Next and Close are links to routes, so they work
 * like every other control. Opened from the keyboard, the panel takes focus on its heading;
 * closing it hands focus to the dock.
 *
 * The heading and the links stay put and only the body scrolls, so the arrow keys still step
 * between items while focus is on the heading. Each link shows its key (← → Esc), so nothing
 * here needs the mouse.
 */
export function Panel({
  label,
  itemKey,
  count,
  title,
  previous,
  next,
  close,
  children,
}: {
  /** Names the panel for assistive technology, for example "Career stop". */
  label: string;
  /** Changes when the panel shows a different item. */
  itemKey: string;
  /** For example "Stop 3 of 7"; left out for a panel that is not one of a series. */
  count?: string;
  title: string;
  /**
   * Where Previous and Next go; `null` at an end of the line. Leave both out for a panel that
   * is not one of a series: it then has only Close.
   */
  previous?: Route | null;
  next?: Route | null;
  close: Route;
  children: ReactNode;
}) {
  const { width, height } = useWindowSize();
  const inset = panelInset(width, height);
  const side = inset.right > 0;
  const series = previous !== undefined || next !== undefined;
  const aside = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLDivElement>(null);

  // A new item: start its text at the top, and take focus if the keyboard brought us here.
  const shown = useRef<string | null>(null);
  useEffect(() => {
    if (shown.current === itemKey) return;
    shown.current = itemKey;
    body.current?.scrollTo(0, 0);
    if (lastInputWasKeyboard()) heading.current?.focus();
  }, [itemKey]);

  // Closing: if focus was in the panel it would be lost with it, so the dock takes it.
  useLayoutEffect(() => {
    const el = aside.current;
    return () => {
      if (el?.contains(document.activeElement)) focusDock(el);
    };
  }, []);

  return (
    <aside
      ref={aside}
      className={side ? 'panel panel-side' : 'panel panel-sheet'}
      aria-label={label}
      style={
        side
          ? { width: `${inset.right * 100}%` }
          : { height: `calc(${inset.bottom * 100}% - var(--dock-clear))` }
      }
    >
      <header className="panel-head">
        {count && <p className="panel-count">{count}</p>}
        <h2 ref={heading} tabIndex={-1}>
          {title}
        </h2>
        <nav className="panel-nav" aria-label={`${label} navigation`}>
          {series && (
            <StepLink to={previous ?? null} keyName="ArrowLeft" cap="←">
              Previous
            </StepLink>
          )}
          {series && (
            <StepLink to={next ?? null} keyName="ArrowRight" cap="→">
              Next
            </StepLink>
          )}
          <a href={formatRoute(close)} aria-keyshortcuts="Escape" onClick={focusDockAfterMove}>
            Close <KeyCap>Esc</KeyCap>
          </a>
        </nav>
      </header>
      <div
        ref={body}
        className="panel-body"
        tabIndex={0}
        role="group"
        aria-label={`${title}: details`}
      >
        {children}
      </div>
    </aside>
  );
}

/**
 * A link to the next or previous item, with its key, or the same words greyed out at the end of
 * the line.
 */
function StepLink({
  to,
  keyName,
  cap,
  children,
}: {
  to: Route | null;
  /** The key as `aria-keyshortcuts` names it. */
  keyName: string;
  /** The key as the cap shows it. */
  cap: string;
  children: ReactNode;
}) {
  if (!to) {
    return (
      <span className="panel-nav-off" aria-disabled="true">
        {children} <KeyCap>{cap}</KeyCap>
      </span>
    );
  }
  return (
    <a href={formatRoute(to)} aria-keyshortcuts={keyName}>
      {children} <KeyCap>{cap}</KeyCap>
    </a>
  );
}
