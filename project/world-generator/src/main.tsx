import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface BoundaryState {
  error: Error | null;
}

class StageErrorBoundary extends React.Component<
  {children: React.ReactNode},
  BoundaryState
> {
  state: BoundaryState = {error: null};

  static getDerivedStateFromError(error: Error): BoundaryState {
    return {error};
  }

  componentDidCatch(error: Error): void {
    console.error('[Halo Stage] Render error:', error);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen w-full bg-[#181411] text-[#FAF6F0] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#241E1A] border border-white/15 p-6 text-center shadow-2xl">
            <h1 className="text-lg font-bold mb-2">Panggung perlu dimuat ulang</h1>
            <p className="text-sm text-[#FAF6F0]/75 mb-4">
              Terjadi kendala saat menyiapkan tampilan 3D. Klik tombol di bawah untuk menyegarkan panggung.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-[#E87A3E] text-white text-sm font-semibold hover:bg-[#d86a2f] cursor-pointer"
            >
              Muat Ulang Panggung
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StageErrorBoundary>
    <App />
  </StageErrorBoundary>,
);
