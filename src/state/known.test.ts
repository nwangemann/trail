import { describe, expect, it } from 'vitest';
import { CAREER } from '../content/resume.ts';
import { parentRoute, stepRoute, type Route } from '../core/route.ts';
import { KNOWN, VISIT_ORDER, entryRoute, stopIndex, visitNumber } from './known.ts';

const current = CAREER.at(-1)!;
const oldest = CAREER[0]!;
const at = (id: string): Route => ({ space: 'career', stop: id });

describe('the order of the career visit', () => {
  it('starts at the current role and goes back in time', () => {
    expect(VISIT_ORDER[0]).toBe(current);
    expect(VISIT_ORDER.at(-1)).toBe(oldest);
    expect(current.end).toBeNull();
    expect(KNOWN.stops).toEqual(CAREER.map((s) => s.id).toReversed());
  });

  it('leaves the street as it is: positions are still counted oldest first', () => {
    expect(stopIndex(oldest.id)).toBe(0);
    expect(stopIndex(current.id)).toBe(CAREER.length - 1);
    expect(stopIndex(null)).toBe(-1);
    expect(stopIndex('nowhere')).toBe(-1);
  });

  it('numbers the stops by the visit: the current role is stop 1', () => {
    expect(visitNumber(current.id)).toBe(1);
    expect(visitNumber(oldest.id)).toBe(CAREER.length);
    expect(visitNumber(null)).toBe(0);
  });

  it('opens Career at the current role, and the other sections at their overview', () => {
    expect(entryRoute('career')).toEqual({ space: 'career', stop: current.id });
    expect(entryRoute('projects')).toEqual({ space: 'projects', project: null });
    expect(entryRoute('home')).toEqual({ space: 'home' });
    expect(entryRoute('contact')).toEqual({ space: 'contact' });
  });

  it('steps onward into the past, and stops at both ends', () => {
    expect(stepRoute(entryRoute('career'), 1, KNOWN)).toEqual(at(CAREER.at(-2)!.id));
    expect(stepRoute(entryRoute('career'), -1, KNOWN)).toEqual(at(current.id));
    expect(stepRoute(at(oldest.id), 1, KNOWN)).toEqual(at(oldest.id));
    expect(stepRoute(at(oldest.id), -1, KNOWN)).toEqual(at(CAREER[1]!.id));
    // From the overview, onward opens the current role too; one level up from a stop is the overview.
    expect(stepRoute({ space: 'career', stop: null }, 1, KNOWN)).toEqual(at(current.id));
    expect(parentRoute(entryRoute('career'))).toEqual({ space: 'career', stop: null });
  });
});
