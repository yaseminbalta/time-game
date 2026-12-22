import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uygulama hatası:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      let friendly = 'Beklenmeyen bir hata oluştu. Lütfen sayfayı yenileyin.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly = 'Bu işlem için yönetici yetkisi gerekiyor. Lütfen Google ile yönetici girişi yapın.';
      }
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F7F8FA] p-6">
          <div className="max-w-md w-full bg-white border border-[#E2E7EE] rounded-2xl p-8 text-center">
            <h2 className="font-display text-2xl font-semibold text-[#0F172A] mb-3">
              Bir sorun oluştu
            </h2>
            <p className="text-sm text-[#526071] mb-6 leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#C8102E] text-white text-sm font-medium hover:bg-[#A00D24] transition-colors cursor-pointer"
            >
              Sayfayı Yenile
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
