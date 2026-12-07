export type ClassValue = string | number | bigint | false | null | undefined;

export const cn = (...values: ClassValue[]) => values.filter(Boolean).join(" ");
