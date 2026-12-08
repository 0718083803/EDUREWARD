import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpenCheck,
  ChevronDown,
  Download,
  GraduationCap,
  HandCoins,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  ShieldCheck,
  UserRound,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useLearner } from '../hooks/useLearner';
import { useI18n } from '../hooks/useI18n';
import { api } from '../services/api';
import { LanguageSelector } from './LanguageSelector';
import { cn } from './ui';

/* ------------------------------------------------------------------ */
/* Navigation model                                                    */
/* ------------------------------------------------------------------ */

const PRIMARY = [
  { to: '/', key: 'nav.campaigns', icon: LayoutGrid, end: true },
  { to: '/my-rewards', key: 'nav.myRewards', icon: Wallet },
  { to: '/downloads', key: 'nav.downloads', icon: BookOpenCheck },
] as const;

const SECONDARY = [
  { to: '/sponsor', key: 'nav.sponsor', icon: LayoutDashboard },
  { to: '/become-a-sponsor', key: 'nav.becomeSponsor', icon: HandCoins },
  { to: '/community-fund', key: 'nav.communityFund', icon: Users },
  { to: '/admin', key: 'nav.admin', icon: ShieldCheck },
] as const;

type NavItem = { to: string; key: string; icon: typeof LayoutGrid; end?: boolean };

const linkBase =
  'inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] leading-none transition-colors ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/60';

const linkState = (isActive: boolean) =>
  cn(
    linkBase,
    isActive
      ? 'bg-brand-50 font-semibold text-brand-800 ring-1 ring-brand-100'
      : 'font-medium text-ink-600 hover:bg-ink-50 hover:text-ink-900',
  );

const isActivePath = (item: NavItem, pathname: string) =>
  item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`);

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

function useDismiss(open: boolean, ref: { current: HTMLElement | null }, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, ref, onClose]);
}

function DropdownMenu({
  label,
  icon: Icon,
  items,
  className,
  showLabels = true,
}: {
  label: string;
  icon: typeof ChevronDown;
  items: NavItem[];
  className?: string;
  showLabels?: boolean;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();
  useDismiss(open, ref, () => setOpen(false));
  useEffect(() => setOpen(false), [location.pathname]);

  const activeItem = items.find((item) => isActivePath(item, location.pathname));

  return (
    <div ref={ref} className={cn('relative', className)}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={showLabels ? undefined : label}
        title={showLabels ? undefined : label}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          linkBase,
          'gap-1',
          activeItem
            ? 'bg-brand-50 font-semibold text-brand-800 ring-1 ring-brand-100'
            : 'font-medium text-ink-600 hover:bg-ink-50 hover:text-ink-900',
        )}
      >
        <Icon size={15} aria-hidden />
        {showLabels && <span>{label}</span>}
        <ChevronDown size={13} className={cn('transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <div
          role="menu"
          aria-label={label}
          className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-ink-200/80 bg-white py-1.5 shadow-card"
        >
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              role="menuitem"
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500/60',
                  isActive || isActivePath(item, location.pathname)
                    ? 'bg-brand-50 font-semibold text-brand-800'
                    : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900',
                )
              }
            >
              <item.icon size={15} className="text-ink-400" aria-hidden />
              {t(item.key)}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}

function Brand() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/60 rounded-xl">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink-950 text-brand-300">
        <GraduationCap size={19} aria-hidden />
      </span>
      <span className="leading-tight">
        <span className="block text-[15px] font-extrabold tracking-tight text-ink-950">EduReward</span>
        <span className="hidden text-[9.5px] font-bold uppercase tracking-[0.18em] text-brand-600 2xl:block">
          Learn. Prove. Unlock.
        </span>
      </span>
    </Link>
  );
}

function ProviderChip({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { t } = useI18n();
  return (
    <span
      title={t('nav.simulatedProvider')}
      aria-label={compact ? t('nav.simulatedProvider') : undefined}
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wide text-amber-700',
        className,
      )}
    >
      <span className="relative flex h-1.5 w-1.5" aria-hidden>
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-60" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-500" />
      </span>
      <span className={compact ? 'hidden 2xl:inline' : undefined}>{t('nav.simulatedProvider')}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Navbar                                                              */
/* ------------------------------------------------------------------ */

export function Navbar() {
  const { learner, signOut } = useLearner();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const [identity, setIdentity] = useState<{ role: string | null; name: string | null }>({ role: null, name: null });

  useDismiss(userMenuOpen, userMenuRef, () => setUserMenuOpen(false));
  useEffect(() => {
    setDrawerOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  // Real session identity across all three roles (learner state comes from context).
  useEffect(() => {
    let cancelled = false;
    api
      .me()
      .then((me) => {
        if (cancelled) return;
        if (!me.authenticated) return setIdentity({ role: null, name: null });
        if (me.role === 'learner' && me.learner) return setIdentity({ role: 'learner', name: me.learner.name });
        if (me.role === 'sponsor' && me.sponsor) return setIdentity({ role: 'sponsor', name: me.sponsor.name });
        if (me.role === 'admin' && me.admin) return setIdentity({ role: 'admin', name: me.admin.name });
        return setIdentity({ role: null, name: null });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [learner]);

  const displayName =
    identity.role === 'learner' ? learner?.name ?? identity.name : identity.name;
  const firstName = displayName ? displayName.split(' ')[0] : null;

  const handleSignOut = async () => {
    if (identity.role === 'learner') {
      signOut();
      setIdentity({ role: null, name: null });
      navigate('/');
      return;
    }
    try {
      await api.logout();
    } catch {
      /* session cookie already gone */
    }
    setIdentity({ role: null, name: null });
    navigate('/');
  };

  const drawerSection = (title: string, items: NavItem[]) => (
    <div>
      <p className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">{title}</p>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/60',
              isActive ? 'bg-brand-50 font-semibold text-brand-800' : 'font-medium text-ink-700 hover:bg-ink-50',
            )
          }
          onClick={() => setDrawerOpen(false)}
        >
          <item.icon size={16} className="text-ink-400" aria-hidden />
          {t(item.key)}
        </NavLink>
      ))}
    </div>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-ink-200/70 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/75">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-4 sm:px-6 lg:h-[72px]">
        <Brand />

        {/* Primary navigation — full labels from xl, icons + More from lg */}
        <nav aria-label="Primary" className="hidden lg:flex lg:flex-1 lg:items-center lg:justify-center lg:gap-0.5">
          {PRIMARY.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => linkState(isActive || isActivePath(item, location.pathname))}
              title={t(item.key)}
            >
              <item.icon size={15} aria-hidden className="hidden 2xl:inline" />
              <span>{t(item.key)}</span>
            </NavLink>
          ))}
          <DropdownMenu
            label={t('nav.more')}
            icon={ChevronDown}
            items={SECONDARY as unknown as NavItem[]}
            className="xl:hidden"
          />
          <div className="hidden items-center gap-0.5 xl:flex">
            {SECONDARY.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => linkState(isActive || isActivePath(item, location.pathname))}
                title={t(item.key)}
              >
                <item.icon size={15} aria-hidden className="hidden 2xl:inline" />
                {t(item.key)}
              </NavLink>
            ))}
          </div>
        </nav>

        {/* Right controls */}
        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <ProviderChip className="hidden xl:inline-flex" compact />
          <div className="hidden md:block">
            <LanguageSelector compact />
          </div>

          {firstName ? (
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                data-testid="nav-user-menu"
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
                aria-label={t('nav.account')}
                onClick={() => setUserMenuOpen((value) => !value)}
                className="inline-flex items-center gap-2 rounded-xl border border-ink-200 bg-white py-1.5 pl-1.5 pr-2 transition-colors hover:bg-ink-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/60"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-[11px] font-bold uppercase text-white">
                  {firstName.slice(0, 2)}
                </span>
                <span className="hidden max-w-[120px] truncate text-xs font-semibold text-ink-800 sm:block">
                  {firstName}
                </span>
                <ChevronDown size={13} className={cn('text-ink-400 transition-transform', userMenuOpen && 'rotate-180')} aria-hidden />
              </button>
              {userMenuOpen && (
                <div
                  role="menu"
                  aria-label={t('nav.account')}
                  className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-ink-200/80 bg-white py-1.5 shadow-card"
                >
                  <div className="border-b border-ink-100 px-3.5 py-2.5">
                    <p className="truncate text-[13px] font-semibold text-ink-900">{displayName}</p>
                    <p className="text-[11px] capitalize text-ink-500">
                      {identity.role === 'learner'
                        ? t('nav.roleLearner')
                        : identity.role === 'sponsor'
                          ? t('nav.roleSponsor')
                          : t('nav.roleAdmin')}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-medium text-ink-700 transition-colors hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rose-500/50"
                  >
                    <LogOut size={15} aria-hidden /> {t('nav.signOut')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/')}
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-xl bg-brand-600 px-3 py-2 text-[12.5px] font-semibold text-white transition hover:bg-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/60 sm:inline-flex"
            >
              <UserRound size={14} aria-hidden /> {t('nav.signIn')}
            </button>
          )}

          <button
            type="button"
            data-testid="nav-drawer-toggle"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-600 transition-colors hover:bg-ink-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/60 lg:hidden"
            aria-label={drawerOpen ? t('nav.close') : t('nav.openMenu')}
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen((value) => !value)}
          >
            {drawerOpen ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
          </button>
        </div>
      </div>

      {/* Mobile / tablet drawer */}
      {drawerOpen && (
        <div className="absolute inset-x-0 top-full z-40 max-h-[calc(100vh-4rem)] overflow-y-auto border-b border-ink-200 bg-white pb-4 shadow-card lg:hidden">
          <nav aria-label="Mobile" className="px-3">
            {drawerSection(t('nav.learnSection'), PRIMARY as unknown as NavItem[])}
            {drawerSection(t('nav.platformSection'), SECONDARY as unknown as NavItem[])}
          </nav>
          <div className="mx-3 mt-3 space-y-3 rounded-2xl bg-ink-50 p-3.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-ink-500">{t('nav.language')}</span>
              <LanguageSelector compact />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-ink-500">{t('nav.simulatedProvider')}</span>
              <ProviderChip />
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-ink-200 pt-3">
              {firstName ? (
                <>
                  <span className="flex min-w-0 items-center gap-2 text-sm font-semibold text-ink-800">
                    <UserRound size={15} className="shrink-0 text-brand-600" aria-hidden />
                    <span className="truncate">{displayName}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/50"
                  >
                    <LogOut size={13} aria-hidden /> {t('nav.signOut')}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    navigate('/');
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/60"
                >
                  <UserRound size={14} aria-hidden /> {t('nav.signIn')}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-ink-200/70 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-ink-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          <span className="font-semibold text-ink-700">EduReward</span> · Byte Squad hackathon prototype · Learn. Prove.
          Unlock.
        </p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1">
            <LayoutDashboard size={12} /> Simulated telco provider
          </span>
          <span>·</span>
          <span>Demo data is fictional and clearly labelled</span>
        </p>
      </div>
    </footer>
  );
}
