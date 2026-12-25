import { Luggage, Shirt, Sparkles, Sun, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AppTab } from '../types';

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof Sun }[] = [
  { id: 'today', label: 'Hoje', icon: Sun },
  { id: 'wardrobe', label: 'Closet', icon: Shirt },
  { id: 'studio', label: 'Estúdio', icon: Sparkles },
  { id: 'trips', label: 'Viagens', icon: Luggage },
  { id: 'profile', label: 'Perfil', icon: User },
];

export function BottomNav() {
  const { activeTab, setActiveTab } = useApp();

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-espresso/10 bg-ivory/95 backdrop-blur-md safe-bottom"
    >
      <div className="mx-auto grid max-w-5xl grid-cols-5 px-2 pt-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition ${
                active ? 'text-espresso' : 'text-espresso/45 hover:text-espresso/75'
              }`}
            >
              <span
                className={`flex h-7 w-11 items-center justify-center rounded-full transition ${
                  active ? 'bg-espresso text-ivory' : 'bg-transparent'
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
