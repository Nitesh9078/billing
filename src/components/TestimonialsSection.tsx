
import React, { useState, useCallback } from 'react';
import { type Testimonial } from '../types';
import { ChevronLeftIcon, ChevronRightIcon } from './icons';

const testimonialsData: Testimonial[] = [
  {
    quote: "MyBillBook has completely transformed how I manage my business. It's incredibly easy to use and has saved me countless hours on billing and accounting.",
    name: 'Ramesh Kumar',
    title: 'Owner, Kumar Electronics',
    avatar: 'https://picsum.photos/seed/avatar1/100/100',
  },
  {
    quote: "The inventory management feature is a lifesaver! I always know my stock levels, and the low-stock alerts are fantastic. Highly recommended for any retail business.",
    name: 'Priya Sharma',
    title: 'Founder, Priya Fashions',
    avatar: 'https://picsum.photos/seed/avatar2/100/100',
  },
  {
    quote: "As a freelancer, generating professional invoices was a hassle. MyBillBook makes it simple and fast. My clients are impressed, and I get paid quicker!",
    name: 'Ankit Verma',
    title: 'Graphic Designer',
    avatar: 'https://picsum.photos/seed/avatar3/100/100',
  },
];

const TestimonialsSection: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const prevSlide = useCallback(() => {
    const isFirstSlide = currentIndex === 0;
    const newIndex = isFirstSlide ? testimonialsData.length - 1 : currentIndex - 1;
    setCurrentIndex(newIndex);
  }, [currentIndex]);

  const nextSlide = useCallback(() => {
    const isLastSlide = currentIndex === testimonialsData.length - 1;
    const newIndex = isLastSlide ? 0 : currentIndex + 1;
    setCurrentIndex(newIndex);
  }, [currentIndex]);

  const currentTestimonial = testimonialsData[currentIndex];

  return (
    <section className="bg-background-gray py-20 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-dark-text tracking-tight font-poppins">
            What Our Customers Say
          </h2>
          <p className="mt-4 max-w-2xl mx-auto text-lg sm:text-xl text-gray-text">
            We are trusted by over 1 Crore small business owners across India.
          </p>
        </div>
        <div className="relative max-w-3xl mx-auto">
          <div className="overflow-hidden relative min-h-[22rem] flex items-center">
             <div className="bg-white p-8 sm:p-12 rounded-xl shadow-lg flex flex-col justify-center h-full text-center w-full relative">
                 <svg className="absolute top-6 left-6 h-16 w-16 text-blue-100/70" fill="currentColor" viewBox="0 0 32 32" aria-hidden="true">
                    <path d="M9.333 8h-4.666v16h9.333v-9.333h-4.667v-6.667zM27.333 8h-4.666v16h9.333v-9.333h-4.667v-6.667z" />
                </svg>
                <div key={currentIndex} className="animate-fade-in">
                    <p className="text-lg text-gray-text italic relative z-10">"{currentTestimonial.quote}"</p>
                    <div className="mt-6">
                      <img src={currentTestimonial.avatar} alt={currentTestimonial.name} className="w-16 h-16 rounded-full mx-auto mb-4" />
                      <p className="font-bold text-dark-text text-lg">{currentTestimonial.name}</p>
                      <p className="text-gray-500">{currentTestimonial.title}</p>
                    </div>
                </div>
              </div>
          </div>
          {/* Controls */}
          <button onClick={prevSlide} aria-label="Previous testimonial" className="absolute top-1/2 -left-4 md:-left-16 transform -translate-y-1/2 bg-white rounded-full p-3 shadow-md hover:bg-gray-100 transition hover:scale-110">
            <ChevronLeftIcon className="h-6 w-6 text-dark-text" />
          </button>
          <button onClick={nextSlide} aria-label="Next testimonial" className="absolute top-1/2 -right-4 md:-right-16 transform -translate-y-1/2 bg-white rounded-full p-3 shadow-md hover:bg-gray-100 transition hover:scale-110">
            <ChevronRightIcon className="h-6 w-6 text-dark-text" />
          </button>
        </div>
      </div>
      <style>{`
          @keyframes fade-in {
            from { opacity: 0.5; }
            to { opacity: 1; }
          }
          .animate-fade-in {
            animation: fade-in 0.5s ease-in-out;
          }
        `}</style>
    </section>
  );
};

export default TestimonialsSection;
