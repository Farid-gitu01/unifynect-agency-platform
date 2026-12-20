import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAgency } from '../context/AgencyContext.jsx';
import { UnifynectLogo } from '../components/ui/UnifynectLogo.jsx';

export function ClientLayout() {
  const { activeRole, setActiveRole } = useAgency();
  const navigate = useNavigate();

  const handleReturnToAdmin = () => {
    if (activeRole === 'Client') {
      setActiveRole('Admin');
    }
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#080B0A] text-white flex flex-col">
      {/* Simulated Client Portal Banner */}
      <div className="bg-[#151A17] border-b border-[#A3FF12]/25 px-4 sm:px-6 py-2 no-print">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#A3FF12]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span className="font-mono uppercase tracking-wider text-[11px]">
              Simulated Client Experience — Scoped Sample Data View Only (No Real Auth)
            </span>
          </div>
          <button
            type="button"
            onClick={handleReturnToAdmin}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#080B0A] border border-white/15 text-white hover:border-[#A3FF12] hover:text-[#A3FF12] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Admin Dashboard</span>
          </button>
        </div>
      </div>

      {/* Client Facing Header */}
      <header className="h-16 bg-[#080B0A]/95 border-b border-white/[0.08] px-4 sm:px-6 flex items-center justify-between no-print">
        <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <UnifynectLogo compact />
            <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-white/5 border border-white/10 text-[#9CA3AF]">
              Client Portal
            </span>
          </div>
          <div className="text-xs text-[#9CA3AF]">
            Demo Role: <span className="text-[#A3FF12] font-mono">{activeRole}</span>
          </div>
        </div>
      </header>

      {/* Main Client Portal Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
