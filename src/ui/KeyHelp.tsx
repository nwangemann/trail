import { useEffect, useRef } from 'react';
import { KEY_LIST, OTHER_WAYS } from './keys.ts';
import { KeyCap } from './KeyCap.tsx';

/** Whether a key press belongs to a field that takes typing. */
function typing(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  );
}

/**
 * The key list: a "Keys" button and the dialog it opens, which `?` opens too. A native modal
 * dialog, like About: it holds focus, Escape closes it, and focus returns to where it was.
 */
export function KeyHelp() {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '?' || event.ctrlKey || event.metaKey || event.altKey) return;
      if (typing(event.target) || document.querySelector('dialog[open]')) return;
      event.preventDefault();
      dialog.current?.showModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <>
      <button
        type="button"
        className="about-button keys-button"
        aria-keyshortcuts="?"
        onClick={() => dialog.current?.showModal()}
      >
        Keys <KeyCap>?</KeyCap>
      </button>
      <dialog ref={dialog} className="about" aria-labelledby="keys-title">
        <h2 id="keys-title">Keys</h2>
        <dl className="key-list">
          {KEY_LIST.map((row) => (
            <div key={row.does}>
              <dt>
                {row.keys.map((k) => (
                  <kbd key={k}>{k}</kbd>
                ))}
              </dt>
              <dd>{row.does}</dd>
            </div>
          ))}
        </dl>
        <h3>Without the keyboard</h3>
        <ul>
          {OTHER_WAYS.map((way) => (
            <li key={way}>{way}</li>
          ))}
        </ul>
        <form method="dialog">
          <button type="submit">Close</button>
        </form>
      </dialog>
    </>
  );
}
