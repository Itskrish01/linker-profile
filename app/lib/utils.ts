import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const formatter = Intl.NumberFormat("en", { notation: "compact" });

export const formattedNumber = (number: number) => {
  return formatter.format(number);
};
