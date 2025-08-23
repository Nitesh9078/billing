import React from 'react';
import firebase from 'firebase/compat/app';
import Header from './Header';
import HeroSection from './HeroSection';
import FeaturesSection from './FeaturesSection';
import InteractiveShowcase from './InteractiveShowcase';
import TestimonialsSection from './TestimonialsSection';
import PricingSection from './PricingSection';
import FaqSection from './FaqSection';
import Footer from './Footer';

interface MainPageProps {
  user: firebase.User | null;
  onNavigateAuth?: () => void;
  onNavigateDashboard?: () => void;
  handleLogout: () => void;
}

const MainPage: React.FC<MainPageProps> = ({ user, onNavigateAuth, onNavigateDashboard, handleLogout }) => {
  return (
    <div className="bg-white font-sans text-dark-text">
      <Header user={user} onNavigate={onNavigateAuth} handleLogout={handleLogout} />
      <main>
        <HeroSection user={user} onNavigateAuth={onNavigateAuth} onNavigateDashboard={onNavigateDashboard} />
        <FeaturesSection />
        <InteractiveShowcase />
        <TestimonialsSection />
        <PricingSection />
        <FaqSection />
      </main>
      <Footer />
    </div>
  );
};

export default MainPage;