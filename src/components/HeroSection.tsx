
import React from 'react';
import firebase from 'firebase/compat/app';
import mybillImg from '../assets/mybillbook.png';
const PlaceholderLogo: React.FC<{ seed: number }> = ({ seed }) => {
  const paths = [
    "M10 30 C 20 10, 40 10, 50 30 S 80 50, 90 30",
    "M10 15 L 50 30 L 90 15",
    "M20 10 Q 50 40 80 10",
    "M15 30 L 45 10 L 75 30 L 105 10"
  ];
  return (
    <svg className="h-8 text-gray-400" fill="none" viewBox="0 0 120 40" xmlns="http://www.w3.org/2000/svg">
      <path d={paths[seed % paths.length]} stroke="currentColor" strokeWidth="4" fill="transparent"/>
    </svg>
  );
};

interface HeroSectionProps {
  user: firebase.User | null;
  onNavigateAuth?: () => void;
  onNavigateDashboard?: () => void;
}

const HeroSection: React.FC<HeroSectionProps> = ({ user, onNavigateAuth, onNavigateDashboard }) => {
  return (
    <section className="relative bg-white pt-20 sm:pt-28 lg:pt-32 pb-16 overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-0 h-[50rem] w-[50rem] -translate-x-1/3 rounded-full bg-blue-100/40 blur-3xl"></div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          
          {/* Left Column: Content */}
          <div className="text-center lg:text-left animate-fadeInUp" style={{ animationDelay: '200ms' }}>
            {user ? (
              <>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-dark-text tracking-tighter leading-tight font-poppins">
                  Welcome back, <span className="gradient-text">{user.displayName?.split(' ')[0] || 'User'}!</span>
                </h1>
                <p className="mt-6 text-lg sm:text-xl text-gray-text max-w-xl mx-auto lg:mx-0">
                  You're all set to manage your business. Create an invoice or check your reports to get started.
                </p>
                <div className="mt-10 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                  <button onClick={onNavigateDashboard} className="w-full sm:w-auto px-8 py-4 rounded-lg font-semibold text-white btn-primary text-lg">
                    Go to Dashboard
                  </button>
                </div>
              </>
            ) : (
               <>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-dark-text tracking-tighter leading-tight font-poppins">
                  <span className="gradient-text">Billing</span> & Accounting Software
                </h1>
                <p className="mt-6 text-lg sm:text-xl text-gray-text max-w-xl mx-auto lg:mx-0">
                  Simplify your finances, create professional invoices, and manage inventory with ease. Join millions of businesses growing with MyBillBook.
                </p>
                <div className="mt-10 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                  <button onClick={onNavigateAuth} className="w-full sm:w-auto px-8 py-4 rounded-lg font-semibold text-white btn-primary text-lg">
                    Get Started For Free
                  </button>
                </div>
                <div className="mt-12">
                  <p className="text-sm font-medium text-gray-text tracking-wider uppercase">Trusted by SMEs</p>
                  <div className="mt-4 flex justify-center lg:justify-start items-center space-x-6">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="h-12 w-28 bg-gray-50 rounded-md flex items-center justify-center p-2 border border-gray-200/80">
                        <PlaceholderLogo seed={i} />
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right Column: Image */}
          <div className="flex justify-center items-center animate-fadeInUp" style={{ animationDelay: '400ms' }}>
            <img 
              src={mybillImg}
              alt="MyBillBook Dashboard" 
              className="rounded-xl shadow-2xl w-full max-w-lg lg:max-w-none ring-1 ring-gray-900/10"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;