
import React from 'react';
import StatsGrid from './dashboard/StatsGrid';
import SalesChart from './dashboard/SalesChart';
import RecentActivity from './dashboard/RecentActivity';
import QuickActions from './dashboard/QuickActions';
import type { Invoice, DashboardComponent } from '../types';

interface DashboardProps {
    stats: any[];
    salesData: any[];
    recentInvoices: Invoice[];
    setActiveComponent: (component: DashboardComponent) => void;
    navigateToCreateInvoice: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ stats, salesData, recentInvoices, setActiveComponent, navigateToCreateInvoice }) => {
  const quickActions = [
    { label: "Create New Invoice", action: navigateToCreateInvoice },
    { label: "Add New Client", action: () => setActiveComponent('Clients') },
    { label: "Log an Expense", action: () => setActiveComponent('Expenses') },
    //{ label: "Generate a Report", action: () => setActiveComponent('Reports') },
    { label: "Manage Inventory", action: () => setActiveComponent('Inventory') },
  ];

  return (
    <div className="space-y-8">
      <StatsGrid stats={stats} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <SalesChart data={salesData} />
        </div>
        <div>
          <RecentActivity invoices={recentInvoices.slice(0, 5)} />
        </div>
      </div>
      <QuickActions actions={quickActions} />
    </div>
  );
};

export default Dashboard;