import React from 'react';
import { PlusCircleIcon, UserGroupIcon, CurrencyRupeeIcon, ChartBarIcon } from '../icons';

interface Action {
  label: string;
  action: () => void;
}

const iconMap: { [key: string]: React.ReactNode } = {
    "Create New Invoice": <PlusCircleIcon className="h-7 w-7" />,
    "Add New Client": <UserGroupIcon className="h-7 w-7" />,
    "Log an Expense": <CurrencyRupeeIcon className="h-7 w-7" />,
    "Generate a Report": <ChartBarIcon className="h-7 w-7" />
};

interface QuickActionsProps {
  actions: Action[];
}

const QuickActions: React.FC<QuickActionsProps> = ({ actions }) => {
  return (
    <div>
        <h2 className="text-2xl font-bold text-dark-text mb-4 font-poppins">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {actions.map((action, index) => (
            <button key={index} onClick={action.action} className="flex items-center justify-center space-x-3 p-6 bg-white rounded-2xl shadow-sm border border-gray-100 hover:border-primary-blue hover:shadow-lg hover:-translate-y-1 transition-all duration-300 text-primary-blue font-semibold">
                {iconMap[action.label]}
                <span>{action.label}</span>
            </button>
            ))}
        </div>
    </div>
  );
};

export default QuickActions;