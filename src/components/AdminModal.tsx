import { LogOut, ShieldCheck, UserPlus, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ADMIN_EMAIL, type PortalSettings, type Student } from '../lib/types';

interface AdminModalProps {
  open: boolean;
  onClose: () => void;
  firebaseUserEmail: string | null;
  firebaseVerified: boolean;
  isFirebaseAdmin: boolean;
  customAuthUser: string | null;
  customAuthToken: string | null;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
  onCustomLoginSuccess: (token: string, username: string) => void;
  onCustomLogout: () => Promise<void>;
  settings: PortalSettings;
  onToggleHideSurnames: (next: boolean) => Promise<void>;
  onSeedInitialData: () => Promise<void>;
  canWrite: boolean;
  studentsCount: number;
  students: Student[];
  onAddStudent: (firstName: string, surnameInitial: string, inWeeklyTracker: boolean, lastName?: string) => Promise<void>;
  onToggleWeeklyTracker: (student: Student) => Promise<void>;
  onDeleteStudent: (studentId: string) => Promise<void>;
}

export function AdminModal({
  open,
  onClose,
  firebaseUserEmail,
  firebaseVerified,
  isFirebaseAdmin,
  customAuthUser,
  onGoogleSignIn,
  onGoogleSignOut,
  onCustomLoginSuccess,
  onCustomLogout,
  settings,
  onToggleHideSurnames,
  onSeedInitialData,
  canWrite,
  students,
  onAddStudent,
  onToggleWeeklyTracker,
  onDeleteStudent,
}: AdminModalProps) {
  const [needsSetup, setNeedsSetup] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [username, setUsername] = useState('Yasemin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  // Student quick-add inside admin modal
  const [newFirst, setNewFirst] = useState('');
  const [newLast, setNewLast] = useState('');
  const [newTracked, setNewTracked] = useState(true);
  const [tab, setTab] = useState<'auth' | 'students'>('auth');

  useEffect(() => {
    if (!open) return;
    setError('');
    setInfo('');
    let active = true;
    setLoadingStatus(true);
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data) => {
        if (active) setNeedsSetup(Boolean(data.needsSetup));
      })
      .catch(() => {
        // Leave login form usable if status probe is momentarily unavailable
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  const isAnyAdmin = isFirebaseAdmin || Boolean(customAuthUser);

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const endpoint = needsSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.needsSetup) setNeedsSetup(true);
        setError(data.error || 'Giriş yapılamadı.');
        return;
      }
      setNeedsSetup(false);
      setPassword('');
      onCustomLoginSuccess(data.token, data.username);
      setInfo(
        isFirebaseAdmin
          ? 'Yönetici oturumu açıldı.'
          : 'Yönetici oturumu bu tarayıcıda açıldı. Kalıcı bulut senkronizasyonu için Google ile de doğrulayabilirsiniz.'
      );
    } catch {
      setError('Sunucuya ulaşılamadı. Lütfen tekrar deneyin.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setInfo('');
    setBusy(true);
    try {
      await onGoogleSignIn();
      setInfo('Google hesabı doğrulandı.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed')) {
        setError('Giriş penceresi kapatıldı.');
      } else {
        setError('Google ile giriş tamamlanamadı.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAddStudentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const fn = newFirst.trim();
    const ln = newLast.trim();
    if (!fn) {
      setError('Öğrenci adını girin.');
      return;
    }
    const initial = ln ? ln.charAt(0).toLocaleUpperCase('tr-TR') : '';
    setBusy(true);
    try {
      await onAddStudent(fn, initial, newTracked, ln);
      setNewFirst('');
      setNewLast('');
    } catch {
      setError('Öğrenci eklenemedi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white border border-[#E2E7EE] rounded-2xl shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#E2E7EE] sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-5 h-5 text-[#C8102E] shrink-0" />
            <h2 id="admin-modal-title" className="font-display text-xl font-semibold text-[#0F172A] truncate">
              {isAnyAdmin ? 'Yönetici Paneli' : 'Yönetici Girişi'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-1.5 rounded-lg text-[#526071] hover:bg-[#F1F5F9] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {isAnyAdmin && (
            <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
              <button
                type="button"
                onClick={() => setTab('auth')}
                className={`flex-1 py-1.5 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  tab === 'auth' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#526071] hover:text-[#0F172A]'
                }`}
              >
                Oturum ve Ayarlar
              </button>
              <button
                type="button"
                onClick={() => setTab('students')}
                className={`flex-1 py-1.5 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  tab === 'students' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#526071] hover:text-[#0F172A]'
                }`}
              >
                Öğrenciler ({students.length})
              </button>
            </div>
          )}

          {error && (
            <p className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3.5 py-2.5">
              {error}
            </p>
          )}
          {info && (
            <p className="text-sm text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg px-3.5 py-2.5">
              {info}
            </p>
          )}

          {(!isAnyAdmin || tab === 'auth') && (
            <div className="space-y-6">
              {/* Primary Google Auth block for verified Firestore persistence */}
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#0F172A]">
                    Bulut Doğrulaması (Google)
                  </h3>
                  <span className="text-xs text-[#64748B]">Önerilen</span>
                </div>

                {isFirebaseAdmin ? (
                  <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E7EE]">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F172A] truncate">
                        {firebaseUserEmail}
                      </p>
                      <p className="text-xs text-[#047857]">
                        ✓ Tüm değişiklikler veritabanına kaydediliyor
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onGoogleSignOut}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#526071] hover:text-[#C8102E] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Çıkış
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-xs text-[#526071] leading-relaxed">
                      Değişikliklerin tüm öğrencilerde anında ve kalıcı olarak görünmesi için yetkili Google hesabınızla ({ADMIN_EMAIL}) giriş yapın.
                    </p>
                    {firebaseUserEmail && !isFirebaseAdmin && (
                      <p className="text-xs text-[#B45309]">
                        Şu an <strong>{firebaseUserEmail}</strong> hesabı açık
                        {firebaseVerified ? ' ancak yönetici yetkisine sahip değil.' : ' (doğrulanmamış e-posta).'}
                      </p>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleGoogleLogin}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#0F172A] text-white text-sm font-medium hover:bg-[#1E293B] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      Google ile Yönetici Girişi
                    </button>
                  </div>
                )}
              </div>

              <div className="border-t border-[#E2E7EE]" />

              {/* Custom username & password login (server-verified scrypt) */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#0F172A]">
                  {customAuthUser
                    ? 'Kullanıcı Adı Oturumu'
                    : needsSetup
                      ? 'İlk Kurulum: Yönetici Şifresi Belirle'
                      : 'Kullanıcı Adı ve Şifre ile Giriş'}
                </h3>

                {customAuthUser ? (
                  <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E7EE]">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F172A] truncate">
                        {customAuthUser}
                      </p>
                      <p className="text-xs text-[#526071]">
                        {isFirebaseAdmin
                          ? 'Bulut senkronizasyonu etkin'
                          : 'Bu oturumda düzenleme açık; bulut kaydı için Google girişi yapın.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onCustomLogout}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#526071] hover:text-[#C8102E] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Çıkış
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handlePasswordSubmit} className="space-y-3">
                    {needsSetup && (
                      <p className="text-xs text-[#526071] leading-relaxed">
                        Sunucuda henüz bir yönetici şifresi tanımlanmamış. İlk girişiniz için kullanıcı adınızı ve en az 6 karakterli şifrenizi belirleyin.
                      </p>
                    )}
                    <div>
                      <label htmlFor="admin-user" className="block text-xs font-medium text-[#526071] mb-1">
                        Kullanıcı Adı
                      </label>
                      <input
                        id="admin-user"
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        autoComplete="username"
                        className="w-full px-3.5 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E]"
                      />
                    </div>
                    <div>
                      <label htmlFor="admin-pass" className="block text-xs font-medium text-[#526071] mb-1">
                        Şifre
                      </label>
                      <input
                        id="admin-pass"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete={needsSetup ? 'new-password' : 'current-password'}
                        placeholder={needsSetup ? 'En az 6 karakter' : 'Şifrenizi girin'}
                        className="w-full px-3.5 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy || loadingStatus}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#C8102E] text-white text-sm font-medium hover:bg-[#A00D24] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {needsSetup ? 'Yönetici Hesabını Oluştur' : 'Giriş Yap'}
                    </button>
                  </form>
                )}
              </div>

              {canWrite && (
                <>
                  <div className="border-t border-[#E2E7EE]" />
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-[#0F172A]">Portal Ayarları</h3>
                    <label className="flex items-center justify-between gap-4 cursor-pointer">
                      <span className="text-sm text-[#334155]">
                        Öğrenci soyadlarını gizli tut (sadece baş harf)
                      </span>
                      <input
                        type="checkbox"
                        checked={settings.hideSurnames}
                        onChange={(e) => onToggleHideSurnames(e.target.checked)}
                        className="w-4 h-4 accent-[#C8102E] cursor-pointer"
                      />
                    </label>

                    {!settings.seeded && (
                      <div className="pt-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            setBusy(true);
                            setError('');
                            try {
                              await onSeedInitialData();
                              setInfo('20 öğrenci, örnek ödevler, ders planları ve duyurular yüklendi.');
                            } catch {
                              setError('Örnek veriler yüklenirken hata oluştu.');
                            } finally {
                              setBusy(false);
                            }
                          }}
                          className="w-full py-2.5 px-4 rounded-lg border border-[#E2E7EE] text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                        >
                          Örnek Sınıf Verilerini Veritabanına Yükle (20 Öğrenci)
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {isAnyAdmin && tab === 'students' && (
            <div className="space-y-4">
              <form onSubmit={handleAddStudentSubmit} className="space-y-3 pb-4 border-b border-[#E2E7EE]">
                <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-[#C8102E]" />
                  <span>Yeni Öğrenci Ekle</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={newFirst}
                    onChange={(e) => setNewFirst(e.target.value)}
                    placeholder="Öğrenci Adı"
                    className="px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E]"
                  />
                  <input
                    type="text"
                    value={newLast}
                    onChange={(e) => setNewLast(e.target.value)}
                    placeholder="Soyadı (gizlenir)"
                    className="px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-xs text-[#526071] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newTracked}
                      onChange={(e) => setNewTracked(e.target.checked)}
                      className="accent-[#C8102E]"
                    />
                    <span>Haftalık ödev/devamsızlık takibine dahil et</span>
                  </label>
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-1.5 rounded-lg bg-[#C8102E] text-white text-xs font-medium hover:bg-[#A00D24] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Ekle
                  </button>
                </div>
              </form>

              <ul className="divide-y divide-[#EEF2F6] max-h-72 overflow-y-auto pr-1">
                {students.map((st, idx) => (
                  <li key={st.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span className="font-mono text-xs text-[#94A3B8] w-5 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-sm font-medium text-[#0F172A] truncate">
                        {st.firstName} {st.surnameInitial ? `${st.surnameInitial}.` : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <label className="inline-flex items-center gap-1.5 text-xs text-[#526071] cursor-pointer whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={st.inWeeklyTracker}
                          onChange={() => onToggleWeeklyTracker(st)}
                          className="accent-[#C8102E]"
                        />
                        <span>Takip</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => onDeleteStudent(st.id)}
                        className="text-xs text-[#94A3B8] hover:text-[#C8102E] cursor-pointer"
                      >
                        Sil
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
