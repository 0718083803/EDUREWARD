import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Download, GraduationCap, HandCoins, LayoutDashboard, LogOut, Menu, UserRound, Wallet, X } from 'lucide-react';
import { useLearner } from '../hooks/useLearner';
import { useI18n } from '../hooks/useI18n';
import { LanguageSelector } from './LanguageSelector';
import { Badge, Button, cn } from './ui';

const navLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    'rounded-lg px-3 py-2 text-sm font-medium transition',
    isActive ? 'bg-ink-100 text-ink-900' : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900',
  );

export function Navbar() {
  const { learner, signOut } = useLearner();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const links = (
    <>
      <NavLink to="/" className={navLink} onClick={() => setOpen(false)} end>
        {t('nav.campaigns')}
      </NavLink>
      <NavLink to="/my-rewards" className={navLink} onClick={() => setOpen(false)}>
        {t('nav.myRewards')}
      </NavLink>
      <NavLink to="/downloads" className={navLink} onClick={() => setOpen(false)}>
        <span className="inline-flex items-center gap-1.5">
          <Download size={14} /> {t('nav.downloads')}
        </span>
      </NavLink>
      <NavLink to="/sponsor" className={navLink} onClick={() => setOpen(false)}>
        {t('nav.sponsor')}
      </NavLink>
      <NavLink to="/become-a-sponsor" className={navLink} onClick={() => setOpen(false)}>
        {t('nav.becomeSponsor')}
      </NavLink>
      <NavLink to="/community-fund" className={navLink} onClick={() => setOpen(false)}>
        <span className="inline-flex items-center gap-1.5">
          <HandCoins size={14} /> {t('nav.communityFund')}
        </span>
      </NavLink>
      <NavLink to="/admin" className={navLink} onClick={() => setOpen(false)}>
        {t('nav.admin')}
      </NavLink>
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-ink-200/70 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink-950 text-brand-300">
            <GraduationCap size={20} />
          </span>
          <span className="leading-tight">
            <span className="block text-[15px] font-extrabold tracking-tight text-ink-950">EduReward</span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-400 sm:block">
              Learn. Prove. Unlock.
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">{links}</nav>

        <div className="flex items-center gap-2">
          <LanguageSelector />
          <Badge tone="amber" className="hidden lg:inline-flex">
            {t('nav.simulatedProvider')}
          </Badge>
          {learner ? (
            <div className="hidden items-center gap-2 sm:flex">
              <span className="flex items-center gap-1.5 rounded-lg border border-ink-200 bg-ink-50 px-2.5 py-1.5 text-xs font-semibold text-ink-700">
                <UserRound size={13} className="text-brand-600" />
                {learner.name.split(' ')[0]}
              </span>
              <Button variant="ghost" size="sm" onClick={signOut} aria-label={t('nav.signOut')}>
                <LogOut size={14} />
              </Button>
            </div>
          ) : (
            <Button variant="soft" size="sm" className="hidden sm:inline-flex" onClick={() => navigate('/')}>
              {t('nav.signIn')}
            </Button>
          )}
          <button
            className="rounded-lg p-2 text-ink-600 hover:bg-ink-100 md:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-label="Toggle navigation"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-ink-100 bg-white px-4 pb-4 pt-2 md:hidden">
          <nav className="flex flex-col gap-1">{links}</nav>
          <div className="mt-3 flex items-center justify-between rounded-xl bg-ink-50 px-3 py-2 text-sm">
            {learner ? (
              <>
                <span className="flex items-center gap-2 font-medium text-ink-700">
                  <UserRound size={14} /> {learner.name}
                </span>
                <button className="text-xs font-semibold text-rose-600" onClick={signOut}>
                  Sign out
                </button>
              </>
            ) : (
              <span className="flex items-center gap-2 text-ink-500">
                <Wallet size={14} /> Sign in from the campaign page
              </span>
            )}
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
