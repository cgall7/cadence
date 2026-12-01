import { animate, type AnimationPlaybackControls } from 'motion';
import { cadenceHaptic } from '@/lib/cadence-haptics';

const landings = new WeakMap<HTMLInputElement, AnimationPlaybackControls>();

export function savedCheckFeedback(input: HTMLInputElement, checked: boolean) {
  if (!input.isConnected) return;
  landings.get(input)?.cancel();
  landings.delete(input);
  delete input.dataset.landing;
  cadenceHaptic(checked ? 'success' : 'selection');
  if (!checked || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  input.dataset.landing = 'true';
  const landing = animate(input, { transform: ['scale(.78)', 'scale(1)'] }, {
    type: 'spring', stiffness: 520, damping: 15, mass: .55,
  });
  landings.set(input, landing);
}
