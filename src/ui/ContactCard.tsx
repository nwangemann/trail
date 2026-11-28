import { useSyncExternalStore } from 'react';
import { PROFILE } from '../content/resume.ts';
import { SPACE_LABELS } from '../core/describe.ts';
import { HOME } from '../core/route.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';
import { Panel } from './Panel.tsx';

/**
 * The contact card, shown at `#/contact`: name, title and the links from `PROFILE.links`
 * (the public GitHub and LinkedIn profiles; ADR 4).
 */
export function ContactCard() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  if (route.space !== 'contact') return null;
  return (
    <Panel label={SPACE_LABELS.contact} itemKey="contact" title={PROFILE.name} close={HOME}>
      <p className="panel-meta">
        {PROFILE.title} · {PROFILE.location}
      </p>
      <ul className="contact-links">
        {PROFILE.links.map((link) => (
          <li key={link.id}>
            <span>{link.label}</span>
            <a href={link.href} target="_blank" rel="noopener noreferrer">
              {link.text}
            </a>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
