import { RefreshCw } from 'lucide-react';

export type NavSection = 'crucial' | 'networks' | 'markets' | 'saved';

interface HeaderBarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  savedCount: number;
}

export function HeaderBar({
  activeSection,
  onSelectSection,
  onRefresh,
  isRefreshing,
  savedCount,
}: HeaderBarProps) {
  const navItems: Array<{ id: NavSection; label: string }> = [
    { id: 'crucial', label: 'Crucial' },
    { id: 'networks', label: 'Networks' },
    { id: 'markets', label: 'Markets' },
    { id: 'saved', label: savedCount > 0 ? `Saved (${savedCount})` : 'Saved' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-[#FBF9F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectSection('crucial');
          }}
          className="font-serif text-xl font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0 sm:text-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-stone-900"
        >
          The Global Desk
        </a>

        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-stone-900 ${
                  isActive
                    ? 'text-stone-900 font-semibold'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-[15px] h-[2px] bg-red-800" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-stone-900 px-4 py-2 text-xs font-medium text-stone-50 whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-stone-800 disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
            />
            <span>{isRefreshing ? 'Updating...' : 'Refresh Feed'}</span>
          </button>
        </div>
      </div>

      <nav
        aria-label="Mobile sections"
        className="flex md:hidden items-center justify-between gap-2 border-t border-stone-200/80 px-4 py-1.5 text-xs font-medium text-stone-600 overflow-x-auto"
      >
        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`min-h-[36px] px-2.5 py-1 whitespace-nowrap shrink-0 rounded transition-colors ${
                isActive
                  ? 'bg-stone-200/70 text-stone-900 font-semibold'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
