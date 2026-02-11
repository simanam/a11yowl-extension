import { hexToRGB } from './color-utils.ts';
import { WCAG_THRESHOLDS } from './constants.ts';

function sRGBtoLinear(c: number): number {
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(r: number, g: number, b: number): number {
  return (
    0.2126 * sRGBtoLinear(r / 255) +
    0.7152 * sRGBtoLinear(g / 255) +
    0.0722 * sRGBtoLinear(b / 255)
  );
}

export function contrastRatio(
  rgb1: [number, number, number],
  rgb2: [number, number, number],
): number {
  const L1 = relativeLuminance(...rgb1);
  const L2 = relativeLuminance(...rgb2);
  return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
}

export function contrastRatioHex(hex1: string, hex2: string): number {
  return contrastRatio(hexToRGB(hex1), hexToRGB(hex2));
}

export interface ContrastResult {
  ratio: number;
  aa_normal: boolean;
  aa_large: boolean;
  aaa_normal: boolean;
  aaa_large: boolean;
}

export function checkContrast(hex1: string, hex2: string): ContrastResult {
  const ratio = contrastRatioHex(hex1, hex2);
  return {
    ratio: Math.round(ratio * 100) / 100,
    aa_normal: ratio >= WCAG_THRESHOLDS.AA_NORMAL,
    aa_large: ratio >= WCAG_THRESHOLDS.AA_LARGE,
    aaa_normal: ratio >= WCAG_THRESHOLDS.AAA_NORMAL,
    aaa_large: ratio >= WCAG_THRESHOLDS.AAA_LARGE,
  };
}
