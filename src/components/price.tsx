import { formatAmount } from "@/lib/catalogue";

/** A cedi price with a small currency sign, so the number stands out. Set the size with a text class. */
export function Price({ amount, className = "text-xl" }: { amount: number; className?: string }) {
  return (
    <span className={`whitespace-nowrap font-bold leading-none tracking-tight text-palm ${className}`}>
      <span className="text-[0.650em]">GH₵</span>
      {formatAmount(amount)}
    </span>
  );
}
