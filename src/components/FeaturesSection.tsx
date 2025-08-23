
import React from 'react';
import { type Feature } from '../types';
import { BillingIcon, InventoryIcon, AccountingIcon, CheckIcon } from './icons';

const featuresData: Feature[] = [
  {
    icon: <BillingIcon className="h-10 w-10 text-primary-blue" />,
    title: 'Billing / Invoicing',
    description: 'Create professional GST-compliant invoices in seconds. Share them easily via WhatsApp or email.',
  },
  {
    icon: <InventoryIcon className="h-10 w-10 text-primary-blue" />,
    title: 'Inventory Management',
    description: 'Track stock levels, get low-stock alerts, and manage your entire inventory effortlessly.',
  },
  {
    icon: <AccountingIcon className="h-10 w-10 text-primary-blue" />,
    title: 'Online Store',
    description: 'Launch your online store in minutes and start selling to customers across the internet.',
  },
  {
    icon: <CheckIcon className="h-10 w-10 text-primary-blue" />,
    title: 'Payment Reminders',
    description: 'Automate payment reminders to your customers and get paid faster than ever before.',
  },
  {
    icon: <BillingIcon className="h-10 w-10 text-primary-blue" />,
    title: 'Business Reports',
    description: 'Generate 20+ insightful business reports to make data-driven decisions for your growth.',
  },
  {
    icon: <InventoryIcon className="h-10 w-10 text-primary-blue" />,
    title: 'Mobile & Desktop',
    description: 'Access your business data anytime, anywhere, with our seamless mobile and desktop apps.',
  },
];

const FeatureCard: React.FC<{ feature: Feature }> = ({ feature }) => (
  <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 card-hover-effect">
    <div className="flex items-center justify-center h-16 w-16 rounded-full bg-blue-100 mb-6 ring-8 ring-blue-50">
      {feature.icon}
    </div>
    <h3 className="text-xl font-bold text-dark-text mb-3 font-poppins">{feature.title}</h3>
    <p className="text-gray-text leading-relaxed">{feature.description}</p>
  </div>
);

const FeaturesSection: React.FC = () => {
  return (
    <section className="bg-background-gray py-20 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-dark-text tracking-tight font-poppins">
            One-Stop Solution for Your Business
          </h2>
          <p className="mt-4 max-w-2xl mx-auto text-lg sm:text-xl text-gray-text">
            Everything you need to manage your business finances, from invoicing to reporting.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {featuresData.map((feature, index) => (
            <FeatureCard key={index} feature={feature} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
