/**
 * What the rider and the street figure tell each other, and what the camera reads of the
 * rider's journey. One of the two is drawn at a time: the street figure in the career space
 * once the rider has reached the street, the rider everywhere else. A plain object, written
 * and read once a frame; nothing re-renders for it.
 */
export interface Traveler {
  /** The rider has reached the street, and the street figure has taken over from him. */
  onStreet: boolean;
  /** How he reached it: he rode in (the street figure starts where he arrived), or he was put there. */
  arrival: 'rode' | 'cut';
  /** The street figure is at the junction in the saddle: the rider can take over without a seam. */
  walkerAtJunction: boolean;
  /** The ride in progress, for the camera: where he is, how far through, and how long it takes. */
  riding: boolean;
  x: number;
  z: number;
  progress: number;
  duration: number;
}

export const TRAVELER: Traveler = {
  onStreet: false,
  arrival: 'cut',
  walkerAtJunction: false,
  riding: false,
  x: 0,
  z: 0,
  progress: 1,
  duration: 0,
};

export function reachStreet(arrival: Traveler['arrival']): void {
  TRAVELER.onStreet = true;
  TRAVELER.arrival = arrival;
  TRAVELER.riding = false;
}

export function leaveStreet(): void {
  TRAVELER.onStreet = false;
}

export function setWalkerAtJunction(there: boolean): void {
  TRAVELER.walkerAtJunction = there;
}

export function setRide(
  riding: boolean,
  x: number,
  z: number,
  progress: number,
  duration: number,
): void {
  TRAVELER.riding = riding;
  TRAVELER.x = x;
  TRAVELER.z = z;
  TRAVELER.progress = progress;
  TRAVELER.duration = duration;
}
