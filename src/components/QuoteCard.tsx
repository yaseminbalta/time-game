import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { getRandomQuoteIndex, TURKISH_QUOTES } from '../lib/quotes';

export function QuoteCard() {
  // Picks a fresh random Turkish literary quote on every page load
  const [index, setIndex] = useState<number>(() => getRandomQuoteIndex());
  const quote = TURKISH_QUOTES[index] ?? TURKISH_QUOTES[0];

  const handleNext = () => {
    setIndex((prev) => getRandomQuoteIndex(prev));
  };

  return (
    <section
      aria-label="Türk edebiyatından alıntı"
      className="bg-white border border-[#E2E7EE] rounded-2xl p-5"
    >
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-sans text-sm font-semibold text-[#0F172A]">
          Günün Sözü
        </h2>
        <button
          type="button"
          onClick={handleNext}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#526071] hover:text-[#C8102E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Başka bir söz göster"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Yenile</span>
        </button>
      </div>

      <blockquote className="space-y-3">
        <p className="font-display italic text-[17px] leading-relaxed text-[#0F172A]">
          “{quote.text}”
        </p>
        <footer className="text-xs text-[#526071] pt-2 border-t border-[#E2E7EE]">
          — {quote.author}
        </footer>
      </blockquote>
    </section>
  );
}
