import {
  AlertTriangle,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  History,
  LayoutDashboard,
  Package,
  RotateCcw,
  X,
} from 'lucide-react';
import { NavSection } from '../types/inventory';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  lowStockCount: number;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onRequestResetData: () => void;
}

interface NavItemConfig {
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'stock-movement', label: 'Stock Movement', icon: ArrowLeftRight },
  { id: 'low-stock', label: 'Low Stock', icon: AlertTriangle },
  { id: 'history', label: 'Movement History', icon: History },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  lowStockCount,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
  onRequestResetData,
}: SidebarProps) {
  const handleNavClick = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const renderNavContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full bg-[#0F2140] text-slate-100 select-none">
      {/* Brand Header */}
      <div
        className={`flex items-center border-b border-white/10 h-16 shrink-0 ${
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="flex items-center gap-3 text-left min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-md"
        >
          <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0 text-white">
            <GraduationCap className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white tracking-tight truncate">
                Smart Inventory
              </p>
              <p className="text-[11px] text-slate-300 truncate">
                GLA Campus Stationery
              </p>
            </div>
          )}
        </button>

        {/* Mobile close button */}
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Primary Navigation" className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          const showLowStockCount = item.id === 'low-stock' && lowStockCount > 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 rounded-lg text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${
                collapsed ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2.5'
              } ${
                isActive
                  ? 'bg-white text-[#0F2140] shadow-sm'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? 'text-[#0F2140]'
                      : item.id === 'low-stock' && lowStockCount > 0
                        ? 'text-amber-300'
                        : 'text-slate-300'
                  }`}
                />
                {!collapsed && (
                  <span className="truncate whitespace-nowrap">{item.label}</span>
                )}
              </span>

              {!collapsed && showLowStockCount && (
                <span
                  className={`tabular-nums text-xs font-mono font-semibold px-1.5 py-0.5 rounded ${
                    isActive
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-amber-400/20 text-amber-200'
                  }`}
                >
                  {lowStockCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Utility & Institutional Footer */}
      <div className="border-t border-white/10 p-3 space-y-2 shrink-0">
        <button
          type="button"
          onClick={onRequestResetData}
          title={collapsed ? 'Reset Sample Data' : undefined}
          className={`w-full flex items-center gap-2.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors py-2 ${
            collapsed ? 'justify-center px-2' : 'px-3'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          {!collapsed && <span className="whitespace-nowrap">Reset Sample Data</span>}
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          className={`hidden lg:flex w-full items-center gap-2.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors py-2 ${
            collapsed ? 'justify-center px-2' : 'px-3'
          }`}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4 shrink-0" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">Collapse Sidebar</span>
            </>
          )}
        </button>

        {!collapsed && (
          <div className="px-3 pt-2 border-t border-white/10">
            <p className="text-[11px] font-medium text-slate-300 leading-snug">
              Dept. of Computer Engineering &amp; Applications
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">GLA University</p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 border-r border-[#0A172E] ${
          isCollapsed ? 'w-[72px]' : 'w-[256px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(isCollapsed)}</div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[85vw] h-full shadow-2xl">
            {renderNavContent(false)}
          </aside>
        </div>
      )}
    </>
  );
}
