// A short, quiet bell struck only after the listener turns sound on.
// Schedule the partials in audio time so quick taps stay in rhythm offline.
export function chime(context: AudioContext, note: number, chord = false) {
  const scale = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  const notes = chord ? [0, 2, 4, 5] : [note % scale.length];
  notes.forEach((degree, i) => {
    const start = context.currentTime + i * .11;
    for (const [ratio, volume, duration] of [[1, .077, 1.6], [2, .025, .76], [3.01, .011, .35]]) {
      const wave = context.createOscillator();
      const gain = context.createGain();
      wave.frequency.value = scale[degree] * ratio;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume, start + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
      wave.connect(gain).connect(context.destination);
      wave.start(start);
      wave.stop(start + duration + .01);
    }
  });
}
