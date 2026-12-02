# 9. Career stops counted in time, opening at the last

- Status: accepted
- Date: 2026-12-01

## Context

The career is seven stops along main street, built oldest on the left. The rule for the site is that whatever is shown first is the most recent, most relevant experience, so Career opens at the current role. Until now that rule also set the numbering: the current role was "Stop 1 of 7", Next went back in time, and stepping onward walked the figure leftwards, against the way the street reads and the way the career happened.

## Options

- **Stop 1 is the current role.** The first thing shown is stop 1, but the count runs against time and against the street.
- **Stop 1 is the first role, and Career opens at stop 1.** The numbers run with time, but the reader starts at the oldest, least relevant role.
- **Stop 1 is the first role, and Career opens at the last stop.** The numbers run with time and with the street, and the current role is both the last stop and the first thing shown.

## Decision

- Stops are counted in the order they happened: stop 1 is the first role and stop 7 the current one, the same order as `src/content` and the street (`KNOWN.stops` in `src/state/known.ts`). The panel, the status line and the stepping all follow it.
- Career still opens at the current role: the dock, the `2` key and the signpost open "Stop 7 of 7". Previous (`←`, a scroll up, a swipe to the right) goes back in time, one building to the left; Next is off at the current role and Previous at the first.
- The lists a reader scans keep the current role at the top: the career legend and the plain resume.

## Consequences

- One order for the content, the street and the count: nothing reverses the content for the scene except the two lists.
- Stepping back walks the figure left along the street, the way the buildings shrink into the past.
