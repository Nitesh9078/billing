
import React from 'react';
import { TwitterIcon, FacebookIcon, InstagramIcon } from './icons';

const Footer: React.FC = () => {
  const footerLinks = {
    Product: ['Features', 'Pricing', 'Testimonials', 'Download App'],
    Company: ['About Us', 'Careers', 'Contact Us'],
    Resources: ['Help Center', 'FAQs', 'Privacy Policy'],
  };

  return (
    <footer className="bg-dark-text text-white">
      <div className="max-w-7xl mx-auto py-16 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8">
          <div className="col-span-2 md:col-span-4 lg:col-span-1 mb-8 lg:mb-0">
             <a href="#" className="flex items-center space-x-3">
               <svg className="h-9 w-9" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect width="100" height="100" rx="20" fill="url(#paint0_linear_footer)"/>
                  <path fillRule="evenodd" clipRule="evenodd" d="M30 30H45V70H30V30ZM55 30H70V70H55V30Z" fill="white"/>
                  <defs>
                    <linearGradient id="paint0_linear_footer" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#4A67FF"/>
                      <stop offset="1" stopColor="#2C47D8"/>
                    </linearGradient>
                  </defs>
                </svg>
              <span className="font-poppins text-2xl font-bold">myBillBook</span>
            </a>
            <p className="mt-4 text-gray-400">
              Billing & Accounting Software.
            </p>
          </div>

          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h3 className="text-sm font-semibold tracking-wider uppercase text-gray-300">{title}</h3>
              <ul className="mt-4 space-y-3">
                {links.map(link => (
                  <li key={link}>
                    <a href="#" className="text-base text-gray-400 hover:text-white transition-colors duration-200">{link}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}

           <div>
              <h3 className="text-sm font-semibold tracking-wider uppercase text-gray-300">Contact Us</h3>
              <ul className="mt-4 space-y-3 text-base text-gray-400">
                 <li><a href="mailto:support@mybillbook.in" className="hover:text-white transition-colors duration-200">support@mybillbook.in</a></li>
                 <li><a href="tel:+911234567890" className="hover:text-white transition-colors duration-200">+91-1234567890</a></li>
              </ul>
            </div>
        </div>

        <div className="mt-16 pt-8 border-t border-gray-700 flex flex-col sm:flex-row justify-between items-center">
          <p className="text-base text-gray-400">&copy; {new Date().getFullYear()} FloBiz. All rights reserved.</p>
          <div className="flex space-x-6 mt-4 sm:mt-0">
            <a href="#" className="text-gray-400 hover:text-white transition-transform hover:scale-110"><span className="sr-only">Twitter</span><TwitterIcon className="h-6 w-6" /></a>
            <a href="#" className="text-gray-400 hover:text-white transition-transform hover:scale-110"><span className="sr-only">Facebook</span><FacebookIcon className="h-6 w-6" /></a>
            <a href="#" className="text-gray-400 hover:text-white transition-transform hover:scale-110"><span className="sr-only">Instagram</span><InstagramIcon className="h-6 w-6" /></a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
