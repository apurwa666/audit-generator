/** The reading size chosen in the workspace (सामान्य / ठूलो / XL). */
export type FontSize = 'normal' | 'large' | 'xlarge';

export interface UiScale {
  /** Field labels. */
  labelSize: string;
  /**
   * Text size and vertical padding of inputs. Horizontal padding is left to each input,
   * because fields with a "रु." prefix need extra room on the left.
   */
  inputSize: string;
}

const FORM: Record<FontSize, UiScale> = {
  normal: { labelSize: 'text-sm font-bold', inputSize: 'text-sm sm:text-base py-2' },
  large: { labelSize: 'text-base font-bold', inputSize: 'text-base py-2.5' },
  xlarge: { labelSize: 'text-lg font-bold', inputSize: 'text-lg py-3' },
};

/** Inputs inside tables (VAT Rec, fixed assets, expenses) stay compact so rows line up. */
const TABLE: Record<FontSize, UiScale> = {
  normal: { labelSize: 'text-xs font-semibold', inputSize: 'text-xs py-1' },
  large: { labelSize: 'text-sm font-semibold', inputSize: 'text-sm py-1' },
  xlarge: { labelSize: 'text-base font-bold', inputSize: 'text-base py-1.5' },
};

/** One set of sizes for every section, so a field looks the same on every tab. */
export function uiScale(fontSize: FontSize, variant: 'form' | 'table' = 'form'): UiScale {
  return (variant === 'table' ? TABLE : FORM)[fontSize] ?? FORM.large;
}
