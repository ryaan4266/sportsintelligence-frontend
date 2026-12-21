import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router';
import { publicAccountsEnabled } from '../config';
import { useAuth } from '../contexts/AuthContext';
import { primaryNavigation, ROUTES } from '../routes';

const visibleNavigation = primaryNavigation.filter(
  ({ to }) => publicAccountsEnabled || to !== ROUTES.watchlist,
);

const getNavLinkClassName = ({ isActive }: { isActive: boolean }) =>
  [
    'rounded-md px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-slate-950 text-white'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950',
  ].join(' ');

export function Navbar() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  function closeMenu() {
    setIsMenuOpen(false);
  }

  function handleLogout() {
    logout();
    closeMenu();
    navigate(ROUTES.login);
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav
        aria-label="Primary navigation"
        className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8"
      >
        <div className="flex items-center justify-between gap-4">
          <NavLink
            to={ROUTES.home}
            onClick={closeMenu}
            className="text-lg font-semibold tracking-tight text-slate-950"
          >
            Athena <span className="text-cyan-700">Hidden Gems</span>
          </NavLink>

          <button
            type="button"
            aria-expanded={isMenuOpen}
            aria-controls="primary-navigation-links"
            onClick={() => setIsMenuOpen((isOpen) => !isOpen)}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 lg:hidden"
          >
            {isMenuOpen ? 'Close' : 'Menu'}
          </button>

          <div className="hidden items-center gap-1 lg:flex">
            <NavigationLinks
              isAuthenticated={isAuthenticated}
              isLoading={isLoading}
              onNavigate={closeMenu}
              onLogout={handleLogout}
            />
          </div>
        </div>

        <div
          id="primary-navigation-links"
          className={`${isMenuOpen ? 'flex' : 'hidden'} mt-4 flex-col gap-1 border-t border-slate-200 pt-4 lg:hidden`}
        >
          <NavigationLinks
            isAuthenticated={isAuthenticated}
            isLoading={isLoading}
            onNavigate={closeMenu}
            onLogout={handleLogout}
          />
        </div>
      </nav>
    </header>
  );
}

interface NavigationLinksProps {
  isAuthenticated: boolean;
  isLoading: boolean;
  onNavigate: () => void;
  onLogout: () => void;
}

function NavigationLinks({
  isAuthenticated,
  isLoading,
  onNavigate,
  onLogout,
}: NavigationLinksProps) {
  return (
    <>
      {visibleNavigation.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={onNavigate}
          className={getNavLinkClassName}
        >
          {item.label}
        </NavLink>
      ))}

      {publicAccountsEnabled && !isLoading && !isAuthenticated ? (
        <>
          <NavLink
            to={ROUTES.login}
            onClick={onNavigate}
            className={getNavLinkClassName}
          >
            Login
          </NavLink>
          <NavLink
            to={ROUTES.register}
            onClick={onNavigate}
            className={getNavLinkClassName}
          >
            Register
          </NavLink>
        </>
      ) : null}

      {publicAccountsEnabled && !isLoading && isAuthenticated ? (
        <>
          <NavLink
            to={ROUTES.account}
            onClick={onNavigate}
            className={getNavLinkClassName}
          >
            Account
          </NavLink>
          <button
            type="button"
            onClick={onLogout}
            className="rounded-md px-3 py-2 text-left text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950"
          >
            Logout
          </button>
        </>
      ) : null}
    </>
  );
}
