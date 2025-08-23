import React, { useState, useMemo } from 'react';
import firebase from 'firebase/compat/app';
import SideNav from './SideNav';
import TopBar from './TopBar';
import Dashboard from '../Dashboard';
import Invoices from './Invoices';
import Clients from './Clients';
import Inventory from './Inventory';
import Expenses from './Expenses';
import Reports from './Reports';
import Profile from './Profile';
import Settings from './Settings';
import { dashboardData } from '../../data/dashbaordData';
import type { Invoice, Client, Expense, UserProfile, InventoryItem, InventoryActivity, DashboardComponent } from '../../types';

interface DashboardLayoutProps {
  user: firebase.User;
  userProfile: UserProfile | null;
  handleLogout: () => void;
  handleNavigateToCreateInvoice: () => void;
  handleEditInvoice: (invoice: Invoice) => void;
  handleUpdateInvoiceStatus: (invoiceId: string, status: 'Paid' | 'Pending' | 'Overdue', paymentReceipt?: string) => void;
  invoices: Invoice[];
  clients: Client[];
  expenses: Expense[];
  inventory: InventoryItem[];
  inventoryActivity: InventoryActivity[];
  activeComponent: DashboardComponent;
  setActiveComponent: (component: DashboardComponent) => void;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ 
  user, 
  userProfile,
  handleLogout, 
  handleNavigateToCreateInvoice,
  handleEditInvoice,
  handleUpdateInvoiceStatus,
  invoices,
  clients,
  expenses,
  inventory,
  inventoryActivity,
  activeComponent,
  setActiveComponent
}) => {
  const [isSideNavOpen, setIsSideNavOpen] = useState(false);
  
  const stats = useMemo(() => {
    const totalRevenue = invoices
      .filter(inv => inv.status === 'Paid')
      .reduce((acc, inv) => {
        const subtotal = inv.items.reduce((itemAcc, item) => itemAcc + item.price * item.quantity, 0);
        return acc + subtotal * (1 + (inv.taxRate || 0) / 100);
      }, 0);
      
    const overdueAmount = invoices
      .filter(inv => inv.status === 'Overdue')
      .reduce((acc, inv) => {
        const subtotal = inv.items.reduce((itemAcc, item) => itemAcc + item.price * item.quantity, 0);
        return acc + subtotal * (1 + (inv.taxRate || 0) / 100);
      }, 0);
    //const totalRevenue = invoices.filter(inv => inv.status === 'Paid').reduce((acc, inv) => acc + inv.items.reduce((itemAcc, item) => itemAcc + item.price * item.quantity, 0), 0);
    //const overdueAmount = invoices.filter(inv => inv.status === 'Overdue').reduce((acc, inv) => acc + inv.items.reduce((itemAcc, item) => itemAcc + item.price * item.quantity, 0), 0);
    
    return [
      { ...dashboardData.stats[0], value: `₹${totalRevenue.toLocaleString('en-IN',{ minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
      { ...dashboardData.stats[1], value: invoices.length.toString() },
      { ...dashboardData.stats[2], value: clients.length.toString() },
      { ...dashboardData.stats[3], value: `₹${overdueAmount.toLocaleString('en-IN',{ minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
    ];
  }, [invoices, clients]);

  const salesData = useMemo(() => {
    // This is a simplified version. A real implementation would group invoices by month.
    const months: { name: string; yearMonth: string; sales: number }[] = [];
    const today = new Date();
    today.setDate(1); // Start from the first day of the current month for predictability

    for (let i = 5; i >= 0; i--) {
        const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
        months.push({
            name: d.toLocaleString('default', { month: 'short' }),
            yearMonth: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
            sales: 0
        });
    }

    const paidInvoices = invoices.filter(inv => inv.status === 'Paid');

    paidInvoices.forEach(invoice => {
        const issueDate = new Date(`${invoice.issueDate}T00:00:00`); // Ensure correct date parsing
        if (isNaN(issueDate.getTime())) return; // Skip invalid dates

        const invoiceYearMonth = `${issueDate.getFullYear()}-${String(issueDate.getMonth() + 1).padStart(2, '0')}`;
        const monthData = months.find(m => m.yearMonth === invoiceYearMonth);

        if (monthData) {
            const subtotal = invoice.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
            const total = subtotal * (1 + (invoice.taxRate || 0) / 100);
            monthData.sales += total;
        }
    });

    return months.map(({ name, sales }) => ({ name, sales }));
    //return dashboardData.salesData;
  }, [invoices]);

  const renderComponent = () => {
    switch (activeComponent) {
      case 'Dashboard':
        return <Dashboard 
                  stats={stats} 
                  salesData={salesData} 
                  recentInvoices={invoices} 
                  setActiveComponent={setActiveComponent}
                  navigateToCreateInvoice={handleNavigateToCreateInvoice}
                />;
      case 'Invoices':
        return <Invoices 
                  invoices={invoices} 
                  onNavigateToCreate={handleNavigateToCreateInvoice}
                  onEditInvoice={handleEditInvoice}
                  onUpdateStatus={handleUpdateInvoiceStatus}
                />;
      case 'Clients':
        return <Clients user={user} clients={clients} />;
      case 'Inventory':
        return <Inventory user={user} inventory={inventory} inventoryActivity={inventoryActivity} />;
      case 'Expenses':
        return <Expenses user={user} expenses={expenses} />;
      case 'Reports':
        return <Reports invoices={invoices} expenses={expenses} inventory={inventory} clients={clients} />;
      case 'Profile':
        return <Profile user={user} userProfile={userProfile} />;
      case 'Settings':
        return <Settings user={user} userProfile={userProfile} />;
      default:
        return <Dashboard stats={stats} salesData={salesData} recentInvoices={invoices} setActiveComponent={setActiveComponent} navigateToCreateInvoice={handleNavigateToCreateInvoice}/>;
    }
  };

  return (
    <div className="min-h-screen bg-background-gray flex">
      <SideNav isOpen={isSideNavOpen} setIsOpen={setIsSideNavOpen} activeLink={activeComponent} setActiveLink={setActiveComponent} />
      <div className="flex-1 flex flex-col transition-all duration-300 md:ml-64">
        <TopBar 
          user={user} 
          userProfile={userProfile} 
          handleLogout={handleLogout} 
          toggleSideNav={() => setIsSideNavOpen(!isSideNavOpen)} 
          setActiveComponent={setActiveComponent}
        />
        <main className="flex-1">
          <div className="p-4 sm:p-6 lg:p-8">
            {renderComponent()}
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;