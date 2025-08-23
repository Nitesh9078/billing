import React from 'react';
import type { Invoice } from '../../types';

interface RecentActivityProps {
  invoices: Invoice[];
}

const statusClasses = {
  Paid: 'bg-green-100 text-green-800',
  Pending: 'bg-yellow-100 text-yellow-800',
  Overdue: 'bg-red-100 text-red-800',
};

const RecentActivity: React.FC<RecentActivityProps> = ({ invoices }) => {
  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-full">
      <h3 className="text-xl font-bold text-dark-text mb-4 font-poppins">Recent Invoices</h3>
      <ul className="space-y-4">
        {invoices.map((invoice) => (
          <li key={invoice.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-b-0">
            <div>
              <p className="font-semibold text-dark-text">{invoice.client.name}</p>
              <p className="text-sm text-gray-500">{invoice.invoiceNumber}</p>
            </div>
            <div className="text-right">
              <p className="font-bold text-dark-text">₹{invoice.items.reduce((acc, item) => acc + item.price * item.quantity, 0).toLocaleString('en-IN')}</p>
              <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${statusClasses[invoice.status]}`}>
                {invoice.status}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default RecentActivity;