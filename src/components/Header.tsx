import React, { useState, useEffect, useRef } from 'react';
import firebase from 'firebase/compat/app';
import { UserIcon } from './icons';

interface HeaderProps {
  user: firebase.User | null;
  onNavigate?: () => void;
  handleLogout: () => void;
}

const Header: React.FC<HeaderProps> = ({ user, onNavigate, handleLogout }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const navLinks = ["Why MyBillBook?", "Features", "Pricing", "Testimonials", "FAQs"];

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <header className={`bg-white/80 backdrop-blur-lg sticky top-0 z-50 transition-shadow duration-300 ${isScrolled ? 'shadow-md border-b border-gray-200/70' : 'shadow-none'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Left Side: Logo */}
          <div className="flex-shrink-0">
            <a href="#" className="flex items-center space-x-3">
              <svg className="h-9 w-9" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="100" height="100" rx="20" fill="url(#paint0_linear_header)"/>
                <path fillRule="evenodd" clipRule="evenodd" d="M30 30H45V70H30V30ZM55 30H70V70H55V30Z" fill="white"/>
                <defs>
                  <linearGradient id="paint0_linear_header" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#4A67FF"/>
                    <stop offset="1" stopColor="#2C47D8"/>
                  </linearGradient>
                </defs>
              </svg>
              <span className="font-poppins text-2xl font-bold text-dark-text">myBillBook</span>
            </a>
          </div>

          {/* Center: Navigation Links (Desktop) */}
          <nav className="hidden md:flex md:items-center md:space-x-8">
            {navLinks.map(link => (
              <a key={link} href="#" className="font-medium text-gray-text hover:text-primary-blue transition-colors duration-200 nav-link-hover">{link}</a>
            ))}
          </nav>

          {/* Right Side: Buttons (Desktop) */}
          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <div className="relative" ref={profileMenuRef}>
                <button
                  onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                  className="flex items-center justify-center h-10 w-10 rounded-full bg-blue-100 text-primary-blue font-bold text-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-blue"
                  aria-label="User menu"
                  aria-haspopup="true"
                >
                  {user.displayName ? user.displayName.charAt(0).toUpperCase() : <UserIcon className="h-6 w-6" />}
                </button>
                {isProfileMenuOpen && (
                  <div className="origin-top-right absolute right-0 mt-2 w-56 rounded-md shadow-lg py-1 bg-white ring-1 ring-black ring-opacity-5 focus:outline-none" role="menu" aria-orientation="vertical" aria-labelledby="user-menu-button">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-sm font-semibold text-dark-text truncate" role="none">
                        {user.displayName || 'User'}
                      </p>
                      <p className="text-sm text-gray-500 truncate" role="none">
                        {user.email}
                      </p>
                    </div>
                    <div className="py-1" role="none">
                      <a href="#" onClick={(e) => { e.preventDefault(); handleLogout(); setIsProfileMenuOpen(false); }} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-dark-text" role="menuitem">
                        Sign out
                      </a>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <button onClick={onNavigate} className="font-semibold text-gray-text hover:text-primary-blue transition-colors duration-200">Login</button>
                <button onClick={onNavigate} className="px-6 py-3 rounded-md font-semibold text-white btn-primary">
                  Get Started for Free
                </button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="inline-flex items-center justify-center p-2 rounded-md text-gray-text hover:text-dark-text hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-blue">
              <span className="sr-only">Open main menu</span>
              {isMenuOpen ? (
                <svg className="block h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="block h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 border-t border-gray-200">
            {navLinks.map(link => (
              <a key={link} href="#" className="block px-3 py-2 rounded-md text-base font-medium text-gray-text hover:text-dark-text hover:bg-gray-50">{link}</a>
            ))}
             {user ? (
                <div className="pt-4 pb-3 border-t border-gray-200">
                    <div className="flex items-center px-3">
                        <div className="flex-shrink-0 h-10 w-10 rounded-full bg-blue-100 text-primary-blue flex items-center justify-center font-bold">
                          {user.displayName ? user.displayName.charAt(0).toUpperCase() : <UserIcon className="h-6 w-6" />}
                        </div>
                        <div className="ml-3">
                            <div className="text-base font-medium leading-none text-dark-text">{user.displayName || 'User'}</div>
                            <div className="text-sm font-medium leading-none text-gray-text mt-1">{user.email}</div>
                        </div>
                    </div>
                    <div className="mt-3 px-2 space-y-1">
                        <a href="#" onClick={(e) => { e.preventDefault(); handleLogout(); }} className="block px-3 py-2 rounded-md text-base font-medium text-gray-text hover:text-dark-text hover:bg-gray-50">
                            Sign out
                        </a>
                    </div>
                </div>
              ) : (
                <div className="pt-4 pb-3 border-t border-gray-200">
                    <div className="flex items-center px-5">
                        <button onClick={onNavigate} className="w-full text-center px-4 py-2 rounded-md font-semibold text-gray-text bg-gray-100 hover:bg-gray-200">Login</button>
                    </div>
                    <div className="mt-3 px-5">
                        <button onClick={onNavigate} className="w-full text-center block px-4 py-3 rounded-md font-semibold text-white btn-primary">Get Started for Free</button>
                    </div>
                </div>
              )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
