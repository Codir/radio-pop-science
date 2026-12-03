/** Numbers of the constructor cards: decimal comma, international units. */
export const num = (x: number, digits = 1): string => x.toFixed(digits).replace('.', ',');

/** A charge given in thirds of e: «+2/3 e», «−1 e», «0». */
export function charge(thirds: number): string {
  if (thirds === 0) return '0';
  const sign = thirds > 0 ? '+' : '−';
  const a = Math.abs(thirds);
  return a % 3 === 0 ? `${sign}${a / 3} e` : `${sign}${a}/3 e`;
}

const SUPER = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** Mean lifetime in seconds: «878 s», «2,6×10⁻¹⁰ s». */
export function seconds(s: number): string {
  if (s >= 1) return `${num(s, 0)} s`;
  const exp = Math.floor(Math.log10(s));
  const power = [...String(-exp)].map((c) => SUPER[Number(c)]).join('');
  return `${num(s / 10 ** exp)}×10⁻${power} s`;
}
