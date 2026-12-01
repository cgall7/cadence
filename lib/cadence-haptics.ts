type Feedback = 'selection' | 'success';

type CadenceWindow = Window & {
  webkit?: {
    messageHandlers?: {
      cadenceHaptic?: { postMessage: (feedback: Feedback) => void };
    };
  };
};

export function cadenceHaptic(feedback: Feedback) {
  if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Feedback is optional on both the installed and browser editions.
  try {
    const bridge = (window as CadenceWindow).webkit?.messageHandlers?.cadenceHaptic;
    if (bridge) {
      bridge.postMessage(feedback);
    } else {
      window.navigator.vibrate?.(feedback === 'success' ? [12, 35, 18] : 8);
    }
  } catch {
    // Some WebViews expose the API even when the host disables it.
  }
}
