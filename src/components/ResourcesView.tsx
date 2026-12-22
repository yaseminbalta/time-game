import { ExternalLink, Pin, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  isSafeHttpUrl,
  LIMITS,
  normalizeUrl,
  type ResourceItem,
  type ResourceKind,
} from '../lib/types';

const RESOURCES_IMAGE = '/src/assets/images/literary_resources_card_1797967711433.jpg';

interface ResourcesViewProps {
  resources: ResourceItem[];
  canEdit: boolean;
  onAddResource: (item: {
    kind: ResourceKind;
    title: string;
    content: string;
    url: string;
    pinned: boolean;
  }) => Promise<void>;
  onTogglePin: (item: ResourceItem) => Promise<void>;
  onDeleteResource: (id: string) => Promise<void>;
}

const KIND_LABELS: Record<ResourceKind, string> = {
  duyuru: 'Duyuru',
  not: 'Ders Notu',
  kaynak: 'Kaynak',
};

export function ResourcesView({
  resources,
  canEdit,
  onAddResource,
  onTogglePin,
  onDeleteResource,
}: ResourcesViewProps) {
  const [filter, setFilter] = useState<'all' | ResourceKind>('all');
  const [showForm, setShowForm] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const [kind, setKind] = useState<ResourceKind>('duyuru');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [url, setUrl] = useState('');
  const [pinned, setPinned] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const visible = [...resources]
    .filter((r) => filter === 'all' || r.kind === filter)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError('Lütfen bir başlık girin.');
      return;
    }
    const normalized = normalizeUrl(url);
    if (normalized && !isSafeHttpUrl(normalized)) {
      setError('Bağlantı http:// veya https:// ile başlamalıdır.');
      return;
    }

    setSaving(true);
    try {
      await onAddResource({
        kind,
        title: title.trim().slice(0, LIMITS.resourceTitle),
        content: content.trim().slice(0, LIMITS.resourceContent),
        url: normalized.slice(0, LIMITS.url),
        pinned,
      });
      setTitle('');
      setContent('');
      setUrl('');
      setPinned(false);
      setShowForm(false);
    } catch {
      setError('Paylaşım kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header banner with subtle editorial photo */}
      <section className="relative overflow-hidden bg-white border border-[#E2E7EE] rounded-2xl">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_220px] items-stretch">
          <div className="p-6 flex flex-col justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A]">
                Kaynaklar ve Notlar
              </h1>
              <p className="text-sm text-[#526071] mt-1.5 leading-relaxed">
                Sınıf duyuruları, öğretmen notları ve öğrencilerin yararlanabileceği bağlantılar.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
                {(
                  [
                    { id: 'all', label: 'Tümü' },
                    { id: 'duyuru', label: 'Duyurular' },
                    { id: 'not', label: 'Ders Notları' },
                    { id: 'kaynak', label: 'Kaynaklar' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFilter(t.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      filter === t.id
                        ? 'bg-white text-[#0F172A] shadow-sm'
                        : 'text-[#526071] hover:text-[#0F172A]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {canEdit && (
                <button
                  type="button"
                  onClick={() => setShowForm((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-medium hover:bg-[#A00D24] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showForm ? 'Kapat' : 'Paylaşım Ekle'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="hidden md:block relative overflow-hidden bg-[#F1F5F9]">
            {!imgFailed ? (
              <img
                src={RESOURCES_IMAGE}
                alt="Kitaplar ve çay fincanı"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#F1F5F9] to-[#E2E8F0]" />
            )}
          </div>
        </div>
      </section>

      {canEdit && showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#E2E7EE] rounded-2xl p-6 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="res-kind" className="block text-xs font-medium text-[#526071] mb-1">
                Tür
              </label>
              <select
                id="res-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as ResourceKind)}
                className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E] bg-white"
              >
                <option value="duyuru">Duyuru / Mesaj</option>
                <option value="not">Ders Notu</option>
                <option value="kaynak">Kaynak Bağlantısı</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="res-title" className="block text-xs font-medium text-[#526071] mb-1">
                Başlık
              </label>
              <input
                id="res-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={LIMITS.resourceTitle}
                placeholder="Örn: Sınav Hazırlık Notu"
                className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="res-content" className="block text-xs font-medium text-[#526071] mb-1">
              İçerik / Mesaj
            </label>
            <textarea
              id="res-content"
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={LIMITS.resourceContent}
              placeholder="Öğrencilere iletmek istediğiniz mesaj veya not..."
              className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E]"
            />
          </div>

          <div>
            <label htmlFor="res-url" className="block text-xs font-medium text-[#526071] mb-1">
              Bağlantı (İsteğe bağlı)
            </label>
            <input
              id="res-url"
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              maxLength={LIMITS.url}
              placeholder="https://..."
              className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-[#526071] cursor-pointer">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="accent-[#C8102E]"
              />
              <span>Üst sıraya sabitle</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-[#526071] hover:bg-[#F1F5F9] cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-medium hover:bg-[#A00D24] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Paylaşılıyor...' : 'Yayınla'}
              </button>
            </div>
          </div>
          {error && <p className="text-xs text-[#C8102E]">{error}</p>}
        </form>
      )}

      {/* Feed */}
      <section className="bg-white border border-[#E2E7EE] rounded-2xl p-6">
        {visible.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#64748B]">
            Bu kategoride henüz paylaşım yok.
          </p>
        ) : (
          <ul className="divide-y divide-[#EEF2F6]">
            {visible.map((item) => {
              const hasLink = Boolean(item.url && isSafeHttpUrl(item.url));
              return (
                <li key={item.id} className="py-5 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-[#64748B]">
                      <span className="font-medium text-[#334155]">
                        {KIND_LABELS[item.kind]}
                      </span>
                      {item.pinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#C8102E]">
                            <Pin className="w-3 h-3" />
                            Sabitli
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                      {item.title}
                    </h2>
                    {item.content && (
                      <p className="text-sm text-[#526071] leading-relaxed whitespace-pre-line">
                        {item.content}
                      </p>
                    )}
                    {hasLink && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C8102E] hover:underline pt-1"
                      >
                        <span>Kaynağı aç</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  {canEdit && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onTogglePin(item)}
                        title={item.pinned ? 'Sabitlemeyi kaldır' : 'Üstte sabitle'}
                        aria-label={`${item.title} sabitleme`}
                        className={`p-1.5 rounded-lg cursor-pointer ${
                          item.pinned
                            ? 'text-[#C8102E] bg-[#FEF2F2]'
                            : 'text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                        }`}
                      >
                        <Pin className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteResource(item.id)}
                        aria-label={`${item.title} paylaşımını sil`}
                        className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#C8102E] hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
