import { ExternalLink, Gamepad2, Plus, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { isSafeHttpUrl, LIMITS, normalizeUrl, type GameItem } from '../lib/types';

interface GamesSidebarProps {
  games: GameItem[];
  canEdit: boolean;
  onAddGame: (data: { name: string; url: string; category: string }) => Promise<void>;
  onDeleteGame: (id: string) => Promise<void>;
  onCloseMobile?: () => void;
}

export function GamesSidebar({
  games,
  canEdit,
  onAddGame,
  onDeleteGame,
  onCloseMobile,
}: GamesSidebarProps) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmedName = name.trim();
    const normalized = normalizeUrl(url);

    if (!trimmedName) {
      setError('Lütfen oyun adını yazın.');
      return;
    }
    if (!isSafeHttpUrl(normalized)) {
      setError('Geçerli bir http:// veya https:// bağlantısı girin.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddGame({
        name: trimmedName.slice(0, LIMITS.gameName),
        url: normalized.slice(0, LIMITS.url),
        category: category.trim().slice(0, LIMITS.gameCategory) || 'Eğitici Oyun',
      });
      setName('');
      setUrl('');
      setCategory('');
      setShowForm(false);
    } catch {
      setError('Oyun kaydedilirken bir hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside
      aria-label="Oyun Alanı"
      className="bg-white border border-[#E2E7EE] rounded-2xl p-5"
    >
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2 min-w-0">
          <Gamepad2 className="w-4 h-4 text-[#C8102E] shrink-0" />
          <h2 className="font-sans text-sm font-semibold text-[#0F172A] truncate">
            Oyun Alanı
          </h2>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {canEdit && (
            <button
              type="button"
              onClick={() => {
                setShowForm((prev) => !prev);
                setError('');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#C8102E] hover:bg-[#FEF2F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{showForm ? 'Kapat' : 'Ekle'}</span>
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Oyun panelini kapat"
              className="lg:hidden p-1.5 rounded-lg text-[#526071] hover:bg-[#F1F5F9] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {canEdit && showForm && (
        <form onSubmit={handleSubmit} className="mb-4 pb-4 border-b border-[#E2E7EE] space-y-2.5">
          <div>
            <label htmlFor="game-name" className="block text-xs font-medium text-[#526071] mb-1">
              Oyun Adı
            </label>
            <input
              id="game-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={LIMITS.gameName}
              placeholder="Örn: Kelime Avı"
              className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E] bg-[#F8FAFC]"
            />
          </div>
          <div>
            <label htmlFor="game-url" className="block text-xs font-medium text-[#526071] mb-1">
              Oyun Bağlantısı
            </label>
            <input
              id="game-url"
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              maxLength={LIMITS.url}
              placeholder="https://..."
              className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E] bg-[#F8FAFC]"
            />
          </div>
          <div>
            <label htmlFor="game-cat" className="block text-xs font-medium text-[#526071] mb-1">
              Kategori (İsteğe bağlı)
            </label>
            <input
              id="game-cat"
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              maxLength={LIMITS.gameCategory}
              placeholder="Örn: Türkçe, Matematik"
              className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E] bg-[#F8FAFC]"
            />
          </div>
          {error && <p className="text-xs text-[#C8102E]">{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2 px-3 rounded-lg bg-[#C8102E] text-white text-xs font-medium hover:bg-[#A00D24] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? 'Kaydediliyor...' : 'Oyunu Kaydet'}
          </button>
        </form>
      )}

      {games.length === 0 ? (
        <div className="py-6 text-center space-y-2">
          <p className="text-sm text-[#526071] leading-relaxed">
            Henüz oyun eklenmedi.
          </p>
          <p className="text-xs text-[#64748B] leading-relaxed">
            {canEdit
              ? 'Yukarıdaki "Ekle" düğmesinden oyun adı ve bağlantısı ekleyebilirsiniz.'
              : 'Öğretmeniniz oyun paylaştığında burada görünecektir.'}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[#EEF2F6]">
          {games.map((game) => {
            const safe = isSafeHttpUrl(game.url);
            return (
              <li key={game.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-2 group">
                {safe ? (
                  <a
                    href={game.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-w-0 flex-1 block rounded-lg focus-visible:outline-2 focus-visible:outline-[#C8102E]"
                  >
                    <span className="flex items-center gap-1.5 text-sm font-medium text-[#0F172A] group-hover:text-[#C8102E] transition-colors">
                      <span className="truncate">{game.name}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#C8102E] shrink-0" />
                    </span>
                    <span className="block text-xs text-[#64748B] mt-0.5 truncate">
                      {game.category || 'Eğitici Oyun'}
                    </span>
                  </a>
                ) : (
                  <div className="min-w-0 flex-1">
                    <span className="text-sm font-medium text-[#526071] truncate block">
                      {game.name}
                    </span>
                  </div>
                )}

                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onDeleteGame(game.id)}
                    aria-label={`${game.name} oyununu sil`}
                    className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#C8102E] hover:bg-[#FEF2F2] transition-colors shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
