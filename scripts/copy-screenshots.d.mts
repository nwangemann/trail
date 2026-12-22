export interface PictureSize {
  width: number;
  height: number;
}
/** Repository → [path in the repository, name here], in the order of its README. */
export type Sources = Readonly<Record<string, readonly (readonly [string, string])[]>>;
export declare const SOURCES: Sources;
export declare const MAX_WIDTH: number;
export declare const MAX_HEIGHT: number;
export declare function pictureSize(bytes: Uint8Array): PictureSize;
export declare function fitted(size: PictureSize): PictureSize;
export declare function encoder(
  platform?: string,
): (source: string, out: string, size: PictureSize) => void;
export declare function copyScreenshots(options: {
  sources?: Sources;
  from: string;
  root?: string;
  encode: (source: string, out: string, size: PictureSize) => void;
  log?: (line: string) => void;
}): string[];
