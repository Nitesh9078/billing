
import React, { useState, useEffect, useRef } from 'react';
import firebase from 'firebase/compat/app';
import { Bars3Icon, BellIcon, ChevronDownIcon } from '../icons';
import type { UserProfile, DashboardComponent } from '../../types';

interface TopBarProps {
  user: firebase.User;
  userProfile: UserProfile | null;
  handleLogout: () => void;
  toggleSideNav: () => void;
  setActiveComponent: (component: DashboardComponent) => void;
}

const TopBar: React.FC<TopBarProps> = ({ user, userProfile, handleLogout, toggleSideNav, setActiveComponent }) => {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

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

  const userName = userProfile?.displayName || user.displayName || 'User';
  const userEmail = userProfile?.email || user.email || '';

  return (
    <div className="sticky top-0 bg-white shadow-sm border-b border-gray-200 z-20">
      <div className="h-20 flex items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left Side: Hamburger & Welcome */}
        <div className="flex items-center space-x-4">
          <button onClick={toggleSideNav} className="md:hidden p-2 rounded-full text-gray-500 hover:bg-gray-100">
            <Bars3Icon className="h-6 w-6" />
          </button>
          <h1 className="text-xl font-semibold text-dark-text hidden sm:block">
            Welcome back, {userName.split(' ')[0]}!
          </h1>
        </div>

        {/* Right Side: Actions & Profile */}
        <div className="flex items-center space-x-4">
          <button className="p-2 rounded-full text-gray-500 hover:bg-gray-100 relative">
            <BellIcon className="h-6 w-6" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-red-500 rounded-full"></span>
          </button>

          <div className="relative" ref={profileMenuRef}>
            <button
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex items-center space-x-2 p-1 rounded-full hover:bg-gray-100 transition"
            >
              <div className="flex items-center justify-center h-10 w-10 rounded-full bg-blue-100 text-primary-blue font-bold text-lg">
                {userName.charAt(0).toUpperCase()}
              </div>
              <div className="hidden md:flex flex-col items-start">
                <span className="font-semibold text-sm text-dark-text">{userName}</span>
                <span className="text-xs text-gray-500">Business Owner</span>
              </div>
              <ChevronDownIcon className="h-5 w-5 text-gray-500 hidden md:block" />
            </button>

            {isProfileMenuOpen && (
              <div className="origin-top-right absolute right-0 mt-2 w-64 rounded-md shadow-lg py-1 bg-white ring-1 ring-black ring-opacity-5 focus:outline-none" role="menu" aria-orientation="vertical">
                <div className="px-4 py-3 border-b border-gray-100">
                  <p className="text-sm font-semibold text-dark-text truncate" role="none">
                    {userName}
                  </p>
                  <p className="text-sm text-gray-500 truncate" role="none">
                    {userEmail}
                  </p>
                  {userProfile?.gstin && (
                    <p className="text-xs text-gray-500 truncate mt-1" role="none">
                      <span className="font-medium">GSTIN:</span> {userProfile.gstin}
                    </p>
                  )}
                </div>
                <div className="py-1" role="none">
                  <a href="#" onClick={(e) => { e.preventDefault(); setActiveComponent('Profile'); setIsProfileMenuOpen(false); }} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100" role="menuitem">Profile</a>
                  <a href="#" onClick={(e) => { e.preventDefault(); setActiveComponent('Settings'); setIsProfileMenuOpen(false); }} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100" role="menuitem">Settings</a>
                  <a href="#" onClick={(e) => { e.preventDefault(); handleLogout(); }} className="block px-4 py-2 text-sm text-red-600 hover:bg-gray-100" role="menuitem">
                    Logout
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopBar;