
import React from 'react';
import {
  HomeIcon,
  DocumentTextIcon,
  UserGroupIcon,
  ReceiptPercentIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  CubeIcon,
//  IdentificationIcon
} from '../icons';
import type { DashboardComponent } from '../../types';

interface SideNavProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  activeLink: DashboardComponent;
  setActiveLink: (link: DashboardComponent) => void;
}

const SideNav: React.FC<SideNavProps> = ({ isOpen, setIsOpen, activeLink, setActiveLink }) => {
  const navLinks = [
    { name: 'Dashboard', icon: <HomeIcon className="h-6 w-6" /> },
    { name: 'Invoices', icon: <DocumentTextIcon className="h-6 w-6" /> },
    { name: 'Clients', icon: <UserGroupIcon className="h-6 w-6" /> },
   // { name: 'Employees', icon: <IdentificationIcon className="h-6 w-6" /> },
    { name: 'Inventory', icon: <CubeIcon className="h-6 w-6" /> },
    { name: 'Expenses', icon: <ReceiptPercentIcon className="h-6 w-6" /> },
    { name: 'Reports', icon: <ChartBarIcon className="h-6 w-6" /> },
  ];
  
  const handleLinkClick = (name: DashboardComponent) => {
    setActiveLink(name);
    if(window.innerWidth < 768) { // close sidenav on mobile after click
        setIsOpen(false);
    }
  }

  return (
    <>
      {/* Overlay for mobile */}
      <div 
        className={`fixed inset-0 bg-black/50 z-30 md:hidden transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setIsOpen(false)}
      ></div>

      <aside className={`fixed top-0 left-0 h-full w-64 bg-gray-800 text-white flex flex-col z-40 transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
        {/* Logo */}
        <div className="flex items-center justify-center h-20 border-b border-gray-700">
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
              <span className="font-poppins text-2xl font-bold text-white">myBillBook</span>
            </a>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-4 py-6">
          <ul className="space-y-2">
            {navLinks.map((link) => (
              <li key={link.name}>
                <a
                  href="#"
                  onClick={(e) => { e.preventDefault(); handleLinkClick(link.name as DashboardComponent); }}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors duration-200 ${
                    activeLink === link.name
                      ? 'bg-primary-blue text-white'
                      : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                  }`}
                >
                  {link.icon}
                  <span className="font-medium">{link.name}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Footer Link (Settings) */}
        <div className="px-4 py-6 border-t border-gray-700">
          <a
            href="#"
            onClick={(e) => { e.preventDefault(); handleLinkClick('Settings'); }}
            className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors duration-200 ${
              activeLink === 'Settings'
                ? 'bg-primary-blue text-white'
                : 'text-gray-300 hover:bg-gray-700 hover:text-white'
            }`}
          >
            <Cog6ToothIcon className="h-6 w-6" />
            <span className="font-medium">Settings</span>
          </a>
        </div>
      </aside>
    </>
  );
};

export default SideNav;