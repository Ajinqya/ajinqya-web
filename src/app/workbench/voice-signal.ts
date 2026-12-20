// Match Voice's Graphite bars and its travelling transcription envelope.
export const columns = 24;

export function voiceLevel(samples: number[], index: number, processingMs?: number) {
  if (processingMs !== undefined) {
    const x = index / (columns - 1);
    const phase = (processingMs % 1200) / 1200;
    const wave = (1 + Math.cos(2 * Math.PI * (x - phase - 0.5))) / 2;
    return 0.08 + 0.65 * wave ** 3 * Math.sin(Math.PI * x);
  }
  const level = samples[index];
  return 0.2 * (samples[index - 1] ?? level) + 0.6 * level + 0.2 * (samples[index + 1] ?? level);
}
