// Pack T (v87): Scientific, Mathematical, Geometry & Chemical Formula Formatter + Canvas Fraction Renderer

const SUPERSCRIPT_MAP: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  "+": "⁺",
  "-": "⁻",
  "=": "⁼",
  "(": "⁽",
  ")": "⁾",
  n: "ⁿ",
  i: "ⁱ",
  x: "ˣ",
};

const SUBSCRIPT_MAP: Record<string, string> = {
  "0": "₀",
  "1": "₁",
  "2": "₂",
  "3": "₃",
  "4": "₄",
  "5": "₅",
  "6": "₆",
  "7": "₇",
  "8": "₈",
  "9": "₉",
  "+": "₊",
  "-": "₋",
  "=": "₌",
  "(": "₍",
  ")": "₎",
  a: "ₐ",
  e: "ₑ",
  n: "ₙ",
  x: "ₓ",
};

function toSuperscript(str: string): string {
  return str
    .split("")
    .map((ch) => SUPERSCRIPT_MAP[ch] ?? ch)
    .join("");
}

function toSubscript(str: string): string {
  return str
    .split("")
    .map((ch) => SUBSCRIPT_MAP[ch] ?? ch)
    .join("");
}

export const QUICK_FORMULA_SYMBOLS: Array<{ label: string; insert: string }> = [
  { label: "H₂O", insert: "H₂O" },
  { label: "CO₂", insert: "CO₂" },
  { label: "x²", insert: "x²" },
  { label: "√", insert: "√(" },
  { label: "كسر", insert: "\\frac{البسط}{المقام}" },
  { label: "×", insert: " × " },
  { label: "÷", insert: " ÷ " },
  { label: "≈", insert: " ≈ " },
  { label: "→", insert: " → " },
  { label: "⇌", insert: " ⇌ " },
  { label: "∠", insert: "∠" },
  { label: "△", insert: "△" },
  { label: "⊥", insert: " ⊥ " },
  { label: "∥", insert: " ∥ " },
  { label: "Δ", insert: "Δ" },
  { label: "Ω", insert: "Ω" },
  { label: "π", insert: "π" },
  { label: "°", insert: "°" },
];

/**
 * Formats plain math/physics/geometry/chemistry strings into crisp Unicode typography:
 * - Supports ^2, ^{n+1}, _2, _{1}, \sqrt{x}, \times, \div, \approx, \angle, \triangle, \perp, \parallel, \Omega, \mu, \lambda
 * - Supports ->, <->, =>, <=>, <=, >=, !=, +-, ~=
 * - Auto-subscripts common chemical formulas like H2O, CO2, H2SO4, Na2CO3, O2, Fe2O3 (while preserving A4, MP3, MP4)
 */
export function formatScientificText(input: string): string {
  if (!input) return "";
  let out = input;

  // Common LaTeX-style operators & Greek/Geometry symbols
  out = out
    .replace(/\\times/g, "×")
    .replace(/\\div/g, "÷")
    .replace(/\\pm/g, "±")
    .replace(/\\approx/g, "≈")
    .replace(/\\pi\b/g, "π")
    .replace(/\\theta\b/g, "θ")
    .replace(/\\Delta\b/g, "Δ")
    .replace(/\\Omega\b/g, "Ω")
    .replace(/\\mu\b/g, "μ")
    .replace(/\\lambda\b/g, "λ")
    .replace(/\\alpha\b/g, "α")
    .replace(/\\beta\b/g, "β")
    .replace(/\\infty\b/g, "∞")
    .replace(/\\angle\b/g, "∠")
    .replace(/\\triangle\b/g, "△")
    .replace(/\\perp\b/g, "⊥")
    .replace(/\\parallel\b/g, "∥")
    .replace(/\\degree\b|\\deg\b/g, "°")
    .replace(/\\leq/g, "≤")
    .replace(/\\geq/g, "≥")
    .replace(/\\neq/g, "≠")
    .replace(/\\sqrt\{([^}]+)\}/g, "√($1)")
    .replace(/sqrt\(([^)]+)\)/gi, "√($1)")
    .replace(/<=>/g, "⇔")
    .replace(/=>/g, "⇒")
    .replace(/<->/g, "⇌")
    .replace(/->/g, "→")
    .replace(/~=/g, "≈")
    .replace(/<=/g, "≤")
    .replace(/>=/g, "≥")
    .replace(/!=/g, "≠")
    .replace(/\+-/g, "±");

  // Explicit superscripts ^{...} and ^x
  out = out.replace(/\^\{([^}]+)\}/g, (_, g1: string) => toSuperscript(g1));
  out = out.replace(/\^([0-9+\-nix])/g, (_, g1: string) => toSuperscript(g1));

  // Explicit subscripts _{...} and _x
  out = out.replace(/_\{([^}]+)\}/g, (_, g1: string) => toSubscript(g1));
  out = out.replace(/_([0-9+\-aenx])/g, (_, g1: string) => toSubscript(g1));

  // Auto chemical subscripts: e.g. H2O, CO2, H2SO4, O2, Na2CO3, Ca(OH)2
  // Preserve non-chemical tokens like A4, MP3, MP4
  out = out.replace(
    /\b(A4|MP3|MP4)\b|([A-Z][a-z]?|\))(\d+)/g,
    (full: string, keep: string, el: string, digits: string) => {
      if (keep) return keep;
      return `${el}${toSubscript(digits)}`;
    }
  );

  return out;
}

export interface ParsedFraction {
  prefix: string;
  numerator: string;
  denominator: string;
  suffix: string;
}

/**
 * Extracts a single \frac{num}{den} block if present so Canvas & A4 Handout
 * can render a true stacked vertical fraction bar.
 */
export function extractStackedFraction(input: string): ParsedFraction | null {
  const match = input.match(/^(.*?)\\frac\{([^}]+)\}\{([^}]+)\}(.*)$/);
  if (!match) return null;
  return {
    prefix: formatScientificText(match[1].trim()),
    numerator: formatScientificText(match[2].trim()),
    denominator: formatScientificText(match[3].trim()),
    suffix: formatScientificText(match[4].trim()),
  };
}
