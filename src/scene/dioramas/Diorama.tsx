import type { DioramaKind } from '../../content/types.ts';
import { BubbleBox } from './BubbleBox.tsx';
import { Elemental } from './Elemental.tsx';
import { Fore } from './Fore.tsx';
import { Generic } from './Generic.tsx';
import { Solar } from './Solar.tsx';
import { Soundscape } from './Soundscape.tsx';
import { Stellar } from './Stellar.tsx';
import { MODEL_SCALE } from './time.ts';

function Model({ kind, title }: { kind: DioramaKind; title: string }) {
  switch (kind) {
    case 'solar':
      return <Solar />;
    case 'elemental':
      return <Elemental />;
    case 'bubble-box':
      return <BubbleBox />;
    case 'soundscape':
      return <Soundscape />;
    case 'stellar':
      return <Stellar />;
    case 'fore':
      return <Fore />;
    case 'generic':
      return <Generic title={title} />;
  }
}

/** The small model a wagon carries for its project, standing on the bed. */
export function Diorama({ kind, title }: { kind: DioramaKind; title: string }) {
  return (
    <group scale={MODEL_SCALE}>
      <Model kind={kind} title={title} />
    </group>
  );
}
