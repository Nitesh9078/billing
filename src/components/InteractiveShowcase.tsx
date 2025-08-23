
import React, { useState } from 'react';
import { type ShowcaseItem } from '../types';
import invoicesImg from '../assets/createInvoices.png'; 
import inventoryImg from '../assets/ManageInventory.png';
import expensesImg from '../assets/TrackExpense.png';
import reportsImg from '../assets/GenerateReports.png';
const showcaseData: ShowcaseItem[] = [
  {
    title: 'Create Invoices',
    image: invoicesImg,
  },
  {
    title: 'Manage Inventory',
    image: inventoryImg,
  },
  {
    title: 'Track Expenses',
    image: expensesImg,
  },
  {
    title: 'Generate Reports',
    image: reportsImg,
  },
];

const InteractiveShowcase: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);

  return (
    <section className="bg-white py-20 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-dark-text tracking-tight font-poppins">
            Powerful Features at Your Fingertips
          </h2>
          <p className="mt-4 max-w-2xl mx-auto text-lg sm:text-xl text-gray-text">
            Discover how MyBillBook streamlines your complex business operations with intuitive tools.
          </p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 lg:gap-16 items-start">
          {/* Left Column: Tabs */}
          <div className="lg:col-span-1">
            <ul className="space-y-3">
              {showcaseData.map((item, index) => (
                <li key={index}>
                  <button
                    onClick={() => setActiveTab(index)}
                    className={`w-full text-left p-6 rounded-lg transition-all duration-300 text-lg font-semibold relative ${
                      activeTab === index
                        ? 'bg-white text-primary-blue shadow-lg scale-105'
                        : 'bg-gray-50 text-gray-text hover:bg-white hover:text-primary-blue hover:shadow-md'
                    }`}
                  >
                    {activeTab === index && (
                      <span className="absolute left-0 top-0 bottom-0 w-1.5 bg-primary-blue rounded-l-lg"></span>
                    )}
                    {item.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Right Column: Image Display */}
          <div className="lg:col-span-2 flex items-center justify-center p-4 bg-gray-100 rounded-2xl shadow-inner">
            <div className="w-full">
              <img
                key={activeTab}
                src={showcaseData[activeTab].image}
                alt={showcaseData[activeTab].title}
                className="rounded-xl shadow-2xl w-full object-cover animate-fade-in"
              />
            </div>
          </div>
        </div>
      </div>
       <style>{`
          @keyframes fade-in {
            0% { opacity: 0.5; transform: scale(0.98); }
            100% { opacity: 1; transform: scale(1); }
          }
          .animate-fade-in {
            animation: fade-in 0.5s ease-in-out;
          }
        `}</style>
    </section>
  );
};

export default InteractiveShowcase;
