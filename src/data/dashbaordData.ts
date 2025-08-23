import React from 'react';
import { CurrencyRupeeIcon, DocumentTextIcon, UserGroupIcon} from '../components/icons';

export const dashboardData = {
  stats: [
    {
      title: "Total Revenue",
      value: "₹8,45,600",
      icon: React.createElement(CurrencyRupeeIcon, { className: "h-8 w-8 text-green-600" }),
      color: "green"
    },
    {
      title: "Invoices Sent",
      value: "1,204",
      icon: React.createElement(DocumentTextIcon, { className: "h-8 w-8 text-blue-600" }),
      color: "blue"
    },
    {
      title: "Active Clients",
      value: "82",
      icon: React.createElement(UserGroupIcon, { className: "h-8 w-8 text-purple-600" }),
      color: "purple"
    },
    {
      title: "Overdue Amount",
      value: "₹42,350",
      icon: React.createElement(CurrencyRupeeIcon, { className: "h-8 w-8 text-red-600" }),
      color: "red"
    },
  ],
  salesData: [
    { name: 'Jan', sales: 65000 },
    { name: 'Feb', sales: 82000 },
    { name: 'Mar', sales: 98000 },
    { name: 'Apr', sales: 75000 },
    { name: 'May', sales: 110000 },
    { name: 'Jun', sales: 145000 },
  ],
  recentInvoices: [
    { customer: "Rohan Tech", id: "#INV-0123", amount: "₹15,000", status: "Paid" },
    { customer: "Global Imports", id: "#INV-0122", amount: "₹8,500", status: "Pending" },
    { customer: "Creative Solutions", id: "#INV-0121", amount: "₹22,000", status: "Paid" },
    { customer: "Pioneer Hardware", id: "#INV-0120", amount: "₹5,200", status: "Overdue" },
    { customer: "Quick Logistics", id: "#INV-0119", amount: "₹12,800", status: "Pending" },
  ],
};