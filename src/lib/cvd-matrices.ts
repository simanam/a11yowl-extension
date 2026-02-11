// Color Vision Deficiency filter matrices (Brettel et al. 1997)
// Each is a 4x5 matrix for SVG feColorMatrix (20 values)

const IDENTITY = [
  1, 0, 0, 0, 0,
  0, 1, 0, 0, 0,
  0, 0, 1, 0, 0,
  0, 0, 0, 1, 0,
];

export const CVD_MATRICES: Record<string, number[]> = {
  protanopia: [
    0.567, 0.433, 0, 0, 0,
    0.558, 0.442, 0, 0, 0,
    0, 0.242, 0.758, 0, 0,
    0, 0, 0, 1, 0,
  ],
  deuteranopia: [
    0.625, 0.375, 0, 0, 0,
    0.7, 0.3, 0, 0, 0,
    0, 0.3, 0.7, 0, 0,
    0, 0, 0, 1, 0,
  ],
  tritanopia: [
    0.95, 0.05, 0, 0, 0,
    0, 0.433, 0.567, 0, 0,
    0, 0.475, 0.525, 0, 0,
    0, 0, 0, 1, 0,
  ],
  achromatopsia: [
    0.299, 0.587, 0.114, 0, 0,
    0.299, 0.587, 0.114, 0, 0,
    0.299, 0.587, 0.114, 0, 0,
    0, 0, 0, 1, 0,
  ],
};

// Anomaly types: interpolate between identity and full deficiency
function interpolateMatrices(identity: number[], deficiency: number[], ratio: number): number[] {
  return identity.map((v, i) => v * (1 - ratio) + deficiency[i] * ratio);
}

CVD_MATRICES.protanomaly = interpolateMatrices(IDENTITY, CVD_MATRICES.protanopia, 0.3);
CVD_MATRICES.deuteranomaly = interpolateMatrices(IDENTITY, CVD_MATRICES.deuteranopia, 0.3);
CVD_MATRICES.tritanomaly = interpolateMatrices(IDENTITY, CVD_MATRICES.tritanopia, 0.3);
CVD_MATRICES.achromatomaly = interpolateMatrices(IDENTITY, CVD_MATRICES.achromatopsia, 0.5);

export const CVD_LABELS: Record<string, string> = {
  protanopia: 'Protanopia (red-blind)',
  deuteranopia: 'Deuteranopia (green-blind)',
  tritanopia: 'Tritanopia (blue-blind)',
  protanomaly: 'Protanomaly (red-weak)',
  deuteranomaly: 'Deuteranomaly (green-weak)',
  tritanomaly: 'Tritanomaly (blue-weak)',
  achromatopsia: 'Achromatopsia (no color)',
  achromatomaly: 'Achromatomaly (reduced color)',
};

export type SimulationType =
  | keyof typeof CVD_LABELS
  | 'blur'
  | 'dyslexia'
  | 'reduced-motion';
