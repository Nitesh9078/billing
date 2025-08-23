
import React, { useState } from 'react';
import { type PricingPlan } from '../types';
import { CheckIcon } from './icons';

const pricingData: PricingPlan[] = [
  {
    name: 'Silver',
    priceMonthly: 1299,
    priceYearly: 999,
    features: ['Unlimited Invoices', 'Inventory Management', 'Basic Reporting', 'Mobile App Access'],
  },
  {
    name: 'Gold',
    priceMonthly: 2599,
    priceYearly: 2099,
    features: ['All Silver Features', 'Online Store', 'Advanced Reporting', 'Multiple Users (3)', 'Priority Support'],
    popular: true,
  },
  {
    name: 'Diamond',
    priceMonthly: 4999,
    priceYearly: 3999,
    features: ['All Gold Features', 'Custom Reports', 'Multiple Businesses', 'Dedicated Account Manager'],
  },
];

const PricingCard: React.FC<{ plan: PricingPlan, isYearly: boolean }> = ({ plan, isYearly }) => (
  <div className={`rounded-xl p-8 flex flex-col h-full relative transition-all duration-300 ${plan.popular ? 'border-2 border-primary-blue bg-blue-50/50 popular-plan-glow' : 'border border-gray-200 bg-white'}`}>
    {plan.popular && (
      <div className="absolute top-0 -translate-y-1/2 left-1/2 -translate-x-1/2 bg-primary-blue text-white px-4 py-1 text-sm font-semibold rounded-full shadow-lg">
        Most Popular
      </div>
    )}
    <h3 className="text-2xl font-bold text-dark-text text-center font-poppins">{plan.name}</h3>
    <div className="mt-6 text-center">
      <span className="text-5xl font-extrabold text-dark-text">₹{isYearly ? plan.priceYearly : plan.priceMonthly}</span>
      <span className="text-gray-text">/ {isYearly ? 'year' : 'month'}</span>
    </div>
    <ul className="mt-8 space-y-4 text-gray-text flex-grow">
      {plan.features.map((feature, index) => (
        <li key={index} className="flex items-start">
          <CheckIcon className="h-6 w-6 text-accent-green mr-3 flex-shrink-0" />
          <span>{feature}</span>
        </li>
      ))}
    </ul>
    <a href="#" className={`w-full mt-10 text-center px-6 py-4 rounded-lg font-semibold block text-lg ${
        plan.popular ? 'btn-primary text-white' : 'bg-blue-100 text-primary-blue hover:bg-blue-200 transition-colors'
    }`}>
      Choose Plan
    </a>
  </div>
);


const PricingSection: React.FC = () => {
  const [isYearly, setIsYearly] = useState(true);

  return (
    <section className="bg-white py-20 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-dark-text tracking-tight font-poppins">
            Choose a Plan That's Right for You
          </h2>
          <p className="mt-4 max-w-2xl mx-auto text-lg sm:text-xl text-gray-text">
            Simple, transparent pricing. No hidden fees.
          </p>
        </div>

        {/* Toggle Switch */}
        <div className="flex items-center justify-center mb-12 space-x-4">
          <span className={`font-semibold transition-colors ${!isYearly ? 'text-primary-blue' : 'text-gray-text'}`}>Monthly</span>
          <label className="relative inline-flex items-center cursor-pointer">
            <input type="checkbox" checked={isYearly} onChange={() => setIsYearly(!isYearly)} className="sr-only peer" />
            <div className="w-14 h-8 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-1 after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-primary-blue"></div>
          </label>
          <span className={`font-semibold transition-colors ${isYearly ? 'text-primary-blue' : 'text-gray-text'}`}>Yearly</span>
          <span className="bg-green-100 text-accent-green text-xs font-bold px-2.5 py-1 rounded-full">SAVE 25%</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-5xl mx-auto items-stretch">
          {pricingData.map((plan, index) => (
            <PricingCard key={index} plan={plan} isYearly={isYearly} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default PricingSection;
