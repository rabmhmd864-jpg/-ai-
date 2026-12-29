import { BarChart3, ClipboardList, Home, User } from 'lucide-react';
import type { AppTab } from '../types';

interface BottomNavProps {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof Home }> = [
  { id: 'tasks', label: 'المهام', icon: ClipboardList },
  { id: 'home', label: 'الرئيسية', icon: Home },
  { id: 'stats', label: 'إحصائياتي', icon: BarChart3 },
  { id: 'account', label: 'حسابي', icon: User },
];

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="rafiq-bottom-nav fixed bottom-0 left-0 right-0 z-40 border-t border-[#E2EAF7] md:bottom-4 md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-[540px] md:rounded-full md:border md:shadow-[0_14px_38px_rgba(12,35,90,0.12)]"
    >
      <div className="grid grid-cols-4 items-center px-1.5 py-1.5 max-w-lg mx-auto md:max-w-none">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[54px] rounded-2xl md:rounded-full flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer whitespace-nowrap shrink-0 px-2 ${
                isActive
                  ? 'bg-gradient-to-b from-[#3485FF] to-[#1D63F2] text-white shadow-[0_6px_18px_rgba(29,99,242,0.34)]'
                  : 'text-[#0c235a] hover:bg-[#EFF5FF]'
              }`}
            >
              <Icon className={`w-[22px] h-[22px] ${isActive ? 'stroke-[2.4]' : 'stroke-[2.1]'}`} />
              <span className={`text-[12px] leading-tight ${isActive ? 'font-bold' : 'font-semibold'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
