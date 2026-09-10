import { getAmbientQuote, QuotePlacement } from "@/lib/quotes";

export function AmbientQuote({
  placement,
  offset = 0,
  className = "",
}: {
  placement: QuotePlacement;
  offset?: number;
  className?: string;
}) {
  const quote = getAmbientQuote(placement, offset);
  if (!quote) return null;

  return (
    <figure className={`ambient-quote ${className}`}>
      <blockquote>&ldquo;{quote.text}&rdquo;</blockquote>
      <figcaption>{quote.author}</figcaption>
    </figure>
  );
}
