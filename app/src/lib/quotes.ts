export type QuotePlacement = "landing" | "onboarding" | "digest" | "detail";

export type AmbientQuote = {
  text: string;
  author: string;
  mood: "agency" | "action" | "reset" | "presence";
  placements: QuotePlacement[];
  sourceUrl: string;
};

export const AMBIENT_QUOTES: AmbientQuote[] = [
  {
    text: "You have power over your mind -- not outside events.",
    author: "Marcus Aurelius",
    mood: "agency",
    placements: ["onboarding", "detail"],
    sourceUrl: "https://www.goodreads.com/quotes/190580-you-have-power-over-your-mind---not-outside-events",
  },
  {
    text: "The impediment to action advances action.",
    author: "Marcus Aurelius",
    mood: "action",
    placements: ["digest", "detail"],
    sourceUrl: "https://ryanholiday.net/the-obstacle-becomes-the-way/",
  },
  {
    text: "Start where you are. Use what you have. Do what you can.",
    author: "Arthur Ashe",
    mood: "action",
    placements: ["landing", "digest"],
    sourceUrl: "https://www.brainyquote.com/quotes/arthur_ashe_371527",
  },
  {
    text: "Almost everything will work again if you unplug it for a few minutes, including you.",
    author: "Anne Lamott",
    mood: "reset",
    placements: ["onboarding", "digest"],
    sourceUrl: "https://www.goodreads.com/quotes/6830146-almost-everything-will-work-again-if-you-unplug-it-for",
  },
  {
    text: "Make mistakes, just don't make them permanent.",
    author: "James Clear",
    mood: "action",
    placements: ["landing", "detail"],
    sourceUrl: "https://jamesclear.com/quotes",
  },
  {
    text: "When people talk, listen completely.",
    author: "Ernest Hemingway",
    mood: "presence",
    placements: ["landing", "onboarding"],
    sourceUrl: "https://www.arts.gov/stories/blog/2016/life-according-ernest-hemingway",
  },
];

export function getAmbientQuote(placement: QuotePlacement, offset = 0) {
  const matches = AMBIENT_QUOTES.filter((quote) => quote.placements.includes(placement));
  if (matches.length === 0) return null;

  return matches[Math.abs(offset) % matches.length];
}
