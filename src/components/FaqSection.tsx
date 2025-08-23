
import React, { useState } from 'react';
import { type FaqItem } from '../types';
import { PlusIcon, MinusIcon } from './icons';

const faqData: FaqItem[] = [
  {
    question: 'Is MyBillBook available on both mobile and desktop?',
    answer: 'Yes, MyBillBook is available on Android, iOS, and as a desktop application. Your data is synced automatically across all your devices, so you can manage your business from anywhere.'
  },
  {
    question: 'Can I create GST-compliant invoices?',
    answer: 'Absolutely. MyBillBook allows you to create professional, GST-compliant invoices in minutes. You can customize them with your logo and share them easily with your customers.'
  },
  {
    question: 'How does the inventory management work?',
    answer: 'Our inventory management feature lets you track stock levels in real-time. You can add items, categorize them, set low-stock alerts, and get detailed reports on your inventory.'
  },
  {
    question: 'Is my data safe and secure?',
    answer: 'Yes, your data security is our top priority. We use industry-standard encryption and secure cloud servers to ensure your business data is always safe and accessible only to you.'
  },
    {
    question: 'What kind of support do you offer?',
    answer: 'We offer support via chat, email, and phone. Our Gold and Diamond plan users get priority support to resolve their queries even faster.'
  }
];

const AccordionItem: React.FC<{ item: FaqItem }> = ({ item }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border-b border-gray-200 py-6">
      <button
        className="w-full flex justify-between items-center text-left"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
      >
        <h3 className="text-lg font-semibold text-dark-text pr-4">{item.question}</h3>
        <span className="flex-shrink-0 ml-4">
          {isOpen ? <MinusIcon className="h-6 w-6 text-primary-blue" /> : <PlusIcon className="h-6 w-6 text-gray-text" />}
        </span>
      </button>
      <div
        className={`grid transition-all duration-500 ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
      >
        <div className="overflow-hidden">
           <div className="mt-4 text-gray-text leading-relaxed">
             <p>{item.answer}</p>
           </div>
        </div>
      </div>
    </div>
  );
};


const FaqSection: React.FC = () => {
  return (
    <section className="bg-background-gray py-20 sm:py-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-dark-text tracking-tight font-poppins">
            Frequently Asked Questions
          </h2>
          <p className="mt-4 max-w-2xl mx-auto text-lg sm:text-xl text-gray-text">
            Have questions? We've got answers.
          </p>
        </div>
        <div>
          {faqData.map((item, index) => (
            <AccordionItem key={index} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default FaqSection;
