import {useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {ChevronDown, ChevronLeft, ChevronRight, Moon, Settings, Sun, TrendingUp, X} from 'lucide-react';
import type {AppView, ThemeWorld} from '../types';
import {ModalPortal, modalEventBlocker} from './ModalPortal';

export interface SidebarSubItem {
  id: string;
  label: string;
  active: boolean;
  onSelect: () => void;
}

export interface SidebarNavItem {
  id: AppView;
  label: string;
  icon: typeof Settings;
  subItems?: SidebarSubItem[];
}

interface NavigationSidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onOpenSettings: () => void;
  onToggleNightMode: () => void;
  nightMode: boolean;
  desktopCollapsed: boolean;
  onToggleDesktopCollapse: () => void;
  mobileExpanded: boolean;
  onToggleMobileExpand: (open: boolean) => void;
  navItems: SidebarNavItem[];
  progressItems: SidebarNavItem[];
  theme: ThemeWorld;
  isAr: boolean;
  chapterTitle: string;
  settingsLabel: string;
}

/**
 * Permanent right-edge vertical sidebar (fixed right-0 top-0 h-screen z-50):
 * - Desktop & Tablet (>= 768px): docked w-56 (collapsible to w-16 icon rail).
 * - Mobile (< 768px): permanent slim w-14 icon rail with expand-over-screen toggle.
 * - Uses matching collapsible accordion sub-menus for Habits, Self, Growth & Progress.
 */
export function NavigationSidebar({
  activeView,
  onSelectView,
  onOpenSettings,
  onToggleNightMode,
  nightMode,
  desktopCollapsed,
  onToggleDesktopCollapse,
  mobileExpanded,
  onToggleMobileExpand,
  navItems,
  progressItems,
  theme,
  isAr,
  chapterTitle,
  settingsLabel,
}: NavigationSidebarProps) {
  const isItemActive = (id: AppView) => activeView === id;
  const isInProgressGroup = progressItems.some((item) => item.id === activeView);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    progress: true,
  });

  useEffect(() => {
    setExpandedGroups((prev) => ({
      ...prev,
      ...(isInProgressGroup ? {progress: true} : {}),
      ...(navItems.some((n) => n.id === activeView && n.subItems && n.subItems.length > 0)
        ? {[activeView]: true}
        : {}),
    }));
  }, [activeView, isInProgressGroup, navItems]);

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({...prev, [key]: !prev[key]}));
  };

  const isWhiteNavyDark = theme.isDark && theme.id === 'white-cream';
  const navAccent = isWhiteNavyDark
    ? '#FFFFFF'
    : !theme.isDark && theme.id === 'sunny-yellow'
      ? '#B37400'
      : theme.primary;

  const progressLabel = isAr ? 'تقدمي' : 'My Progress';

  const collapseLabel = desktopCollapsed
    ? isAr
      ? 'توسيع القائمة'
      : 'Expand sidebar'
    : isAr
      ? 'تصغير القائمة'
      : 'Collapse sidebar';

  const renderFlatButton = (item: SidebarNavItem, compact = false, nested = false) => {
    const Icon = item.icon;
    const active = isItemActive(item.id);
    return (
      <button
        key={item.id}
        type="button"
        data-tour-id={`nav-${item.id}`}
        aria-current={active ? 'page' : undefined}
        title={compact ? item.label : undefined}
        onClick={() => onSelectView(item.id)}
        className={`relative w-full ${nested ? 'min-h-[38px]' : 'min-h-[42px]'} rounded-2xl flex items-center transition-colors cursor-pointer ${
          compact ? 'justify-center px-0' : nested ? 'gap-2.5 ps-4 pe-3' : 'gap-2.5 px-3'
        }`}
        style={{
          color: active ? theme.onPrimary : 'var(--theme-ink)',
        }}
      >
        {active && (
          <motion.span
            layoutId="desktop-right-sidebar-active"
            transition={{type: 'spring', stiffness: 460, damping: 34}}
            className="absolute inset-0 rounded-2xl"
            style={{
              backgroundColor: theme.primary,
              boxShadow: `0 6px 18px rgba(${theme.primaryRgb}, 0.38)`,
            }}
          />
        )}
        <Icon
          className={`relative z-10 ${nested ? 'w-[16px] h-[16px]' : 'w-[18px] h-[18px]'} shrink-0`}
          strokeWidth={active ? 2.5 : 2}
          style={{color: active ? theme.onPrimary : 'var(--theme-muted)'}}
        />
        {!compact && (
          <span className={`relative z-10 ${nested ? 'text-xs' : 'text-xs sm:text-[13px]'} font-semibold truncate`}>
            {item.label}
          </span>
        )}
      </button>
    );
  };

  const renderCollapsibleNav = (item: SidebarNavItem, compact = false, mobileClose = false) => {
    const subItems = item.subItems || [];
    if (subItems.length === 0) {
      return (
        <button
          key={item.id}
          type="button"
          data-tour-id={mobileClose ? `mobile-overlay-nav-${item.id}` : `nav-${item.id}`}
          aria-current={isItemActive(item.id) ? 'page' : undefined}
          title={compact ? item.label : undefined}
          onClick={() => {
            onSelectView(item.id);
            if (mobileClose) onToggleMobileExpand(false);
          }}
          className={`relative w-full min-h-[42px] rounded-2xl flex items-center transition-colors cursor-pointer ${
            compact ? 'justify-center px-0' : 'gap-2.5 px-3'
          }`}
          style={{color: isItemActive(item.id) ? theme.onPrimary : 'var(--theme-ink)'}}
        >
          {isItemActive(item.id) && (
            <span
              className="absolute inset-0 rounded-2xl"
              style={{
                backgroundColor: theme.primary,
                boxShadow: `0 6px 18px rgba(${theme.primaryRgb}, 0.38)`,
              }}
            />
          )}
          <item.icon
            className="relative z-10 w-[18px] h-[18px] shrink-0"
            strokeWidth={isItemActive(item.id) ? 2.5 : 2}
            style={{color: isItemActive(item.id) ? theme.onPrimary : 'var(--theme-muted)'}}
          />
          {!compact && (
            <span className="relative z-10 text-xs sm:text-[13px] font-semibold truncate">
              {item.label}
            </span>
          )}
        </button>
      );
    }

    const active = isItemActive(item.id);
    const expanded = Boolean(expandedGroups[item.id]);
    const Icon = item.icon;

    return (
      <div key={item.id} className="space-y-1">
        <button
          type="button"
          data-tour-id={mobileClose ? `mobile-overlay-nav-${item.id}` : `nav-${item.id}`}
          aria-expanded={expanded}
          title={compact ? item.label : undefined}
          onClick={() => {
            if (compact && !mobileClose) {
              onToggleDesktopCollapse();
              setExpandedGroups((prev) => ({...prev, [item.id]: true}));
              onSelectView(item.id);
            } else {
              onSelectView(item.id);
              toggleGroup(item.id);
            }
          }}
          className={`w-full min-h-[42px] rounded-2xl flex items-center transition-colors cursor-pointer ${
            compact ? 'justify-center px-0' : 'justify-between px-3'
          }`}
          style={{
            backgroundColor: active
              ? `rgba(${theme.primaryRgb}, 0.16)`
              : 'transparent',
            color: active ? navAccent : 'var(--theme-ink)',
            border: `1px solid ${active ? `rgba(${theme.primaryRgb}, 0.32)` : 'transparent'}`,
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Icon
              className="w-[18px] h-[18px] shrink-0"
              strokeWidth={active ? 2.4 : 2}
              style={{color: active ? navAccent : 'var(--theme-muted)'}}
            />
            {!compact && (
              <span className="text-xs sm:text-[13px] font-semibold truncate">
                {item.label}
              </span>
            )}
          </div>
          {!compact && (
            <ChevronDown
              className={`w-4 h-4 shrink-0 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
              style={{color: 'var(--theme-muted)'}}
            />
          )}
        </button>

        <AnimatePresence initial={false}>
          {!compact && expanded && (
            <motion.div
              initial={{height: 0, opacity: 0}}
              animate={{height: 'auto', opacity: 1}}
              exit={{height: 0, opacity: 0}}
              transition={{duration: 0.2}}
              className="overflow-hidden space-y-0.5 ps-2 ms-2"
              style={{borderInlineStart: `2px solid rgba(${theme.primaryRgb}, 0.28)`}}
            >
              {subItems.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    sub.onSelect();
                    if (mobileClose) onToggleMobileExpand(false);
                  }}
                  className="w-full min-h-[36px] ps-3 pe-2.5 rounded-xl flex items-center text-start text-xs font-semibold transition-colors cursor-pointer"
                  style={{
                    backgroundColor: sub.active && active ? theme.primary : 'transparent',
                    color: sub.active && active ? theme.onPrimary : 'var(--theme-ink)',
                  }}
                >
                  <span className="truncate">{sub.label}</span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <>
      {/* Desktop & Tablet (>= 768px) Permanent Right-Edge Vertical Sidebar */}
      <aside
        aria-label={isAr ? 'القائمة الجانبية' : 'Navigation sidebar'}
        className={`hidden md:flex fixed right-0 top-0 h-screen z-50 flex-col justify-between glass-surface-strong border-t-0 border-b-0 border-r-0 transition-[width] duration-200 shadow-xl ${
          desktopCollapsed ? 'w-16' : 'w-56'
        }`}
        style={{
          borderLeft: '1px solid var(--theme-border)',
          backgroundColor: theme.isDark ? 'rgba(10, 12, 24, 0.92)' : 'rgba(255, 255, 255, 0.92)',
        }}
      >
        {/* Top Brand + Collapse Control */}
        <div
          className={`flex items-center shrink-0 h-16 px-2.5 gap-2 ${
            desktopCollapsed ? 'justify-center' : 'justify-between'
          }`}
          style={{borderBottom: '1px solid var(--theme-hairline)'}}
        >
          {!desktopCollapsed && (
            <button
              type="button"
              onClick={() => onSelectView('today')}
              className="flex items-center gap-2 min-w-0 cursor-pointer"
              style={{color: navAccent}}
            >
              <img src="/app-logo.svg" alt="" className="w-7 h-7 rounded-xl shrink-0 shadow-sm" />
              <span className="font-brand-en text-sm font-bold truncate" dir="auto">
                {chapterTitle || '2027: A New Chapter'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleDesktopCollapse}
            aria-label={collapseLabel}
            title={collapseLabel}
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95"
            style={{
              backgroundColor: 'var(--theme-soft)',
              color: 'var(--theme-ink)',
              border: '1px solid var(--theme-hairline)',
            }}
          >
            {desktopCollapsed ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Navigation Stack with matching collapsible accordions */}
        <nav className="flex-1 overflow-y-auto no-scrollbar px-2 py-3 space-y-1">
          {navItems.map((item) => renderCollapsibleNav(item, desktopCollapsed, false))}

          {/* Expandable Parent at Bottom: "تقدمي" (فيجن بورد / أسبوعي / شهري / سنتي) */}
          <div className="space-y-1 pt-1">
            <button
              type="button"
              aria-expanded={Boolean(expandedGroups.progress)}
              title={desktopCollapsed ? progressLabel : undefined}
              onClick={() => {
                if (desktopCollapsed) {
                  onToggleDesktopCollapse();
                  setExpandedGroups((prev) => ({...prev, progress: true}));
                } else {
                  toggleGroup('progress');
                }
              }}
              className={`w-full min-h-[42px] rounded-2xl flex items-center transition-colors cursor-pointer ${
                desktopCollapsed ? 'justify-center px-0' : 'justify-between px-3'
              }`}
              style={{
                backgroundColor:
                  isInProgressGroup && (!expandedGroups.progress || desktopCollapsed)
                    ? `rgba(${theme.primaryRgb}, 0.2)`
                    : 'var(--theme-soft)',
                color: isInProgressGroup ? navAccent : 'var(--theme-ink)',
                border: `1px solid ${isInProgressGroup ? `rgba(${theme.primaryRgb}, 0.35)` : 'transparent'}`,
              }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <TrendingUp
                  className="w-[18px] h-[18px] shrink-0"
                  style={{color: isInProgressGroup ? navAccent : 'var(--theme-muted)'}}
                />
                {!desktopCollapsed && (
                  <span className="text-xs sm:text-[13px] font-bold truncate">
                    {progressLabel}
                  </span>
                )}
              </div>
              {!desktopCollapsed && (
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                    expandedGroups.progress ? 'rotate-180' : ''
                  }`}
                  style={{color: 'var(--theme-muted)'}}
                />
              )}
            </button>

            <AnimatePresence initial={false}>
              {!desktopCollapsed && expandedGroups.progress && (
                <motion.div
                  initial={{height: 0, opacity: 0}}
                  animate={{height: 'auto', opacity: 1}}
                  exit={{height: 0, opacity: 0}}
                  transition={{duration: 0.2}}
                  className="overflow-hidden space-y-0.5 ps-2 ms-2"
                  style={{borderInlineStart: `2px solid rgba(${theme.primaryRgb}, 0.28)`}}
                >
                  {progressItems.map((sub) => renderFlatButton(sub, false, true))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </nav>

        {/* Bottom Utility Actions: Night Mode + Settings */}
        <div
          className="px-2 py-3 space-y-1.5 shrink-0"
          style={{borderTop: '1px solid var(--theme-hairline)'}}
        >
          <button
            type="button"
            onClick={onToggleNightMode}
            title={isAr ? 'الوضع الليلي المريح' : 'Comfortable Night Mode'}
            aria-label={isAr ? 'الوضع الليلي المريح' : 'Comfortable Night Mode'}
            className={`w-full min-h-[40px] rounded-2xl flex items-center cursor-pointer transition-transform active:scale-95 ${
              desktopCollapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
            }`}
            style={{
              backgroundColor: nightMode ? `rgba(${theme.primaryRgb}, 0.22)` : 'var(--theme-soft)',
              color: nightMode ? theme.primary : 'var(--theme-ink)',
              border: '1px solid var(--theme-hairline)',
            }}
          >
            {nightMode ? <Sun className="w-[17px] h-[17px] shrink-0" /> : <Moon className="w-[17px] h-[17px] shrink-0" />}
            {!desktopCollapsed && (
              <span className="text-xs font-semibold truncate">
                {nightMode ? (isAr ? 'الوضع النهاري' : 'Light Mode') : (isAr ? 'الوضع الليلي' : 'Night Mode')}
              </span>
            )}
          </button>

          <button
            type="button"
            data-tour-id="nav-settings"
            onClick={onOpenSettings}
            title={settingsLabel}
            aria-label={settingsLabel}
            className={`w-full min-h-[40px] rounded-2xl flex items-center cursor-pointer transition-transform active:scale-95 ${
              desktopCollapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
            }`}
            style={{
              backgroundColor: 'var(--theme-soft)',
              color: 'var(--theme-ink)',
              border: '1px solid var(--theme-hairline)',
            }}
          >
            <Settings className="w-[17px] h-[17px] shrink-0" style={{color: navAccent}} />
            {!desktopCollapsed && (
              <span className="text-xs font-semibold truncate">{settingsLabel}</span>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile (< 768px) Permanent Slim Vertical Right-Edge Icon Rail (w-14) */}
      <aside
        aria-label={isAr ? 'شريط التنقل السريع' : 'Quick navigation rail'}
        className="md:hidden fixed right-0 top-0 h-screen w-14 z-50 flex flex-col items-center justify-between py-2.5 shadow-xl"
        style={{
          backgroundColor: theme.isDark ? 'rgba(10, 12, 24, 0.96)' : 'rgba(255, 255, 255, 0.96)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          borderLeft: '1px solid var(--theme-border)',
        }}
      >
        <div className="flex flex-col items-center gap-1.5 w-full px-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onToggleMobileExpand(true)}
            aria-label={isAr ? 'إظهار أسماء الأقسام' : 'Show tab labels'}
            title={isAr ? 'إظهار أسماء الأقسام' : 'Show tab labels'}
            className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-transform active:scale-95"
            style={{
              backgroundColor: 'var(--theme-soft)',
              color: navAccent,
              border: '1px solid var(--theme-hairline)',
            }}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="w-7 h-px my-0.5" style={{backgroundColor: 'var(--theme-hairline)'}} />
        </div>

        <nav className="flex-1 w-full overflow-y-auto no-scrollbar flex flex-col items-center gap-1.5 px-1.5 py-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                data-tour-id={`mobile-nav-${item.id}`}
                aria-label={item.label}
                title={item.label}
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  onSelectView(item.id);
                  if (item.subItems && item.subItems.length > 0) {
                    setExpandedGroups((prev) => ({...prev, [item.id]: true}));
                  }
                }}
                className="relative w-10 h-10 shrink-0 rounded-2xl flex items-center justify-center cursor-pointer transition-transform active:scale-90"
                style={{
                  backgroundColor: active ? theme.primary : 'transparent',
                  color: active ? theme.onPrimary : 'var(--theme-muted)',
                  boxShadow: active ? `0 4px 14px rgba(${theme.primaryRgb}, 0.42)` : 'none',
                }}
              >
                <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.5 : 2} />
              </button>
            );
          })}

          <button
            type="button"
            aria-label={progressLabel}
            title={progressLabel}
            onClick={() => {
              setExpandedGroups((prev) => ({...prev, progress: true}));
              onToggleMobileExpand(true);
            }}
            className="relative w-10 h-10 shrink-0 rounded-2xl flex items-center justify-center cursor-pointer transition-transform active:scale-90"
            style={{
              backgroundColor: isInProgressGroup ? theme.primary : 'var(--theme-soft)',
              color: isInProgressGroup ? theme.onPrimary : navAccent,
              boxShadow: isInProgressGroup ? `0 4px 14px rgba(${theme.primaryRgb}, 0.42)` : 'none',
            }}
          >
            <TrendingUp className="w-[18px] h-[18px]" strokeWidth={isInProgressGroup ? 2.5 : 2} />
          </button>
        </nav>

        <div
          className="flex flex-col items-center gap-1.5 w-full px-1.5 pt-2 shrink-0"
          style={{borderTop: '1px solid var(--theme-hairline)'}}
        >
          <button
            type="button"
            onClick={onToggleNightMode}
            aria-label={isAr ? 'الوضع الليلي' : 'Night Mode'}
            className="w-10 h-9 rounded-xl flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: nightMode ? `rgba(${theme.primaryRgb}, 0.24)` : 'var(--theme-soft)',
              color: nightMode ? theme.primary : 'var(--theme-ink)',
            }}
          >
            {nightMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            data-tour-id="mobile-nav-settings"
            onClick={onOpenSettings}
            aria-label={settingsLabel}
            className="w-10 h-9 rounded-xl flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: 'var(--theme-soft)',
              color: navAccent,
            }}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Mobile Expanded Labels Overlay Panel */}
      <ModalPortal open={mobileExpanded}>
        <AnimatePresence>
          {mobileExpanded && (
            <div className="md:hidden fixed inset-0 z-[9999] flex justify-end pointer-events-auto">
              <motion.div
                initial={{opacity: 0}}
                animate={{opacity: 1}}
                exit={{opacity: 0}}
                transition={{duration: 0.18}}
                onClick={() => onToggleMobileExpand(false)}
                className="fixed inset-0 bg-black/55 backdrop-blur-sm"
              />
              <motion.aside
                role="dialog"
                aria-modal="true"
                aria-label={isAr ? 'الأقسام' : 'Navigation menu'}
                initial={{x: 260}}
                animate={{x: 0}}
                exit={{x: 260}}
                transition={{type: 'spring', stiffness: 380, damping: 34}}
                {...modalEventBlocker}
                className="relative z-10 w-64 max-w-[82vw] h-full bg-white/95 dark:bg-slate-950/95 modal-surface flex flex-col justify-between shadow-2xl"
                style={{borderLeft: '1px solid var(--theme-border)'}}
              >
                <div
                  className="flex items-center justify-between gap-2 px-4 h-16 shrink-0"
                  style={{borderBottom: '1px solid var(--theme-hairline)'}}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <img src="/app-logo.svg" alt="" className="w-7 h-7 rounded-xl shrink-0 shadow-sm" />
                    <span className="font-brand-en text-sm font-bold truncate" style={{color: navAccent}} dir="auto">
                      {chapterTitle || '2027: A New Chapter'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleMobileExpand(false)}
                    aria-label={isAr ? 'إغلاق' : 'Close'}
                    className="w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
                    style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
                  {navItems.map((item) => renderCollapsibleNav(item, false, true))}

                  <div className="space-y-1 pt-1">
                    <button
                      type="button"
                      onClick={() => toggleGroup('progress')}
                      className="w-full min-h-[44px] px-3.5 rounded-2xl flex items-center justify-between cursor-pointer"
                      style={{
                        backgroundColor: 'var(--theme-soft)',
                        color: isInProgressGroup ? navAccent : 'var(--theme-ink)',
                      }}
                    >
                      <span className="flex items-center gap-3 text-sm font-bold">
                        <TrendingUp className="w-[18px] h-[18px] shrink-0" />
                        <span>{progressLabel}</span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${expandedGroups.progress ? 'rotate-180' : ''}`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {expandedGroups.progress && (
                        <motion.div
                          initial={{height: 0, opacity: 0}}
                          animate={{height: 'auto', opacity: 1}}
                          exit={{height: 0, opacity: 0}}
                          className="overflow-hidden space-y-1 ps-2 ms-2"
                          style={{borderInlineStart: `2px solid rgba(${theme.primaryRgb}, 0.28)`}}
                        >
                          {progressItems.map((sub) => {
                            const Icon = sub.icon;
                            const active = isItemActive(sub.id);
                            return (
                              <button
                                key={sub.id}
                                type="button"
                                onClick={() => {
                                  onSelectView(sub.id);
                                  onToggleMobileExpand(false);
                                }}
                                className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-2.5 cursor-pointer"
                                style={{
                                  backgroundColor: active ? theme.primary : 'transparent',
                                  color: active ? theme.onPrimary : 'var(--theme-ink)',
                                }}
                              >
                                <Icon className="w-4 h-4 shrink-0" />
                                <span className="text-xs font-semibold truncate">{sub.label}</span>
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </nav>

                <div
                  className="p-3 space-y-2 shrink-0"
                  style={{borderTop: '1px solid var(--theme-hairline)'}}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onToggleNightMode();
                      onToggleMobileExpand(false);
                    }}
                    className="w-full min-h-[42px] px-3.5 rounded-2xl flex items-center gap-3 cursor-pointer"
                    style={{
                      backgroundColor: nightMode ? `rgba(${theme.primaryRgb}, 0.22)` : 'var(--theme-soft)',
                      color: nightMode ? theme.primary : 'var(--theme-ink)',
                    }}
                  >
                    {nightMode ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
                    <span className="text-xs font-semibold">
                      {nightMode ? (isAr ? 'الوضع النهاري' : 'Light Mode') : (isAr ? 'الوضع الليلي' : 'Night Mode')}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleMobileExpand(false);
                      onOpenSettings();
                    }}
                    className="w-full min-h-[42px] px-3.5 rounded-2xl flex items-center gap-3 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--theme-soft)',
                      color: 'var(--theme-ink)',
                    }}
                  >
                    <Settings className="w-4 h-4 shrink-0" style={{color: navAccent}} />
                    <span className="text-xs font-semibold">{settingsLabel}</span>
                  </button>
                </div>
              </motion.aside>
            </div>
          )}
        </AnimatePresence>
      </ModalPortal>
    </>
  );
}
