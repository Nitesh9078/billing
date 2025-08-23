import React, { useMemo, useState } from 'react';
import type { Invoice, Expense, InventoryItem, Client } from '../../types';
import { CurrencyRupeeIcon, DocumentTextIcon, ChartBarIcon, CubeIcon } from '../icons';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, AreaChart, Area
} from 'recharts';


interface ReportsProps {
    invoices: Invoice[];
    expenses: Expense[];
    inventory: InventoryItem[];
    clients: Client[];
}

const Reports: React.FC<ReportsProps> = ({ invoices, expenses, inventory, clients }) => {

    // --- INVOICE REPORT FILTERS ---
    const [invoiceFilters, setInvoiceFilters] = useState({
        client: 'All',
        startDate: '',
        endDate: '',
    });

    const handleInvoiceFilterChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
        const { name, value } = e.target;
        setInvoiceFilters(prev => ({ ...prev, [name]: value }));
    };

    const clearInvoiceFilters = () => {
        setInvoiceFilters({
            client: 'All',
            startDate: '',
            endDate: '',
        });
    };

    const filteredGraphInvoices = useMemo(() => {
        return invoices.filter(inv => {
            const clientMatch = invoiceFilters.client === 'All' || inv.client.id === invoiceFilters.client;
            
            const issueDate = new Date(inv.issueDate + 'T00:00:00');
            const startDate = invoiceFilters.startDate ? new Date(invoiceFilters.startDate + 'T00:00:00') : null;
            const endDate = invoiceFilters.endDate ? new Date(invoiceFilters.endDate + 'T23:59:59') : null;

            const dateMatch = (!startDate || issueDate >= startDate) && (!endDate || issueDate <= endDate);

            return clientMatch && dateMatch;
        });
    }, [invoices, invoiceFilters]);

    
    const paidInvoices = invoices.filter(inv => inv.status === 'Paid');

    const totalRevenue = paidInvoices.reduce((sum, inv) => {
        const subtotal = inv.items.reduce((itemSum, item) => itemSum + item.price * item.quantity, 0);
        return sum + subtotal * (1 + inv.taxRate / 100);
    }, 0);
        
    const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    
    const netProfit = totalRevenue - totalExpenses;
    
    const averageInvoiceValue = paidInvoices.length > 0 ? totalRevenue / paidInvoices.length : 0;
    
    const expenseByCategory = expenses.reduce((acc, exp) => {
        acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
        return acc;
    }, {} as Record<string, number>);

    const clientData = useMemo(() => {
        const clientTotals = filteredGraphInvoices.reduce((acc, inv) => {
            const total = inv.items.reduce((sum, item) => sum + item.price * item.quantity, 0) * (1 + inv.taxRate / 100);
            const clientName = inv.client.name;
            acc[clientName] = (acc[clientName] || 0) + total;
            return acc;
        }, {} as Record<string, number>);
        
        return Object.entries(clientTotals)
            .map(([name, amount]) => ({ name, amount }))
            .sort((a, b) => b.amount - a.amount)
            .slice(0, 10); // Show top 10 clients for clarity
    }, [filteredGraphInvoices]);

    const statusData = useMemo(() => {
        const statusTotals = filteredGraphInvoices.reduce((acc, inv) => {
            const total = inv.items.reduce((sum, item) => sum + item.price * item.quantity, 0) * (1 + inv.taxRate / 100);
            acc[inv.status] = (acc[inv.status] || 0) + total;
            return acc;
        }, { Paid: 0, Pending: 0, Overdue: 0 } as Record<string, number>);
        
        return Object.entries(statusTotals).map(([name, value]) => ({ name, value }));
    }, [filteredGraphInvoices]);

    // --- INVENTORY REPORT LOGIC ---

    const [filters, setFilters] = useState({
        searchTerm: 'All',
        category: 'All',
        warehouse: 'All',
        startDate: '',
        endDate: '',
    });
    
    const categories = useMemo(() => ['All', ...Array.from(new Set(inventory.map(i => i.category).filter(Boolean)))], [inventory]);
    const warehouses = useMemo(() => ['All', ...Array.from(new Set(inventory.map(i => i.warehouseAllocation).filter(Boolean)))], [inventory]);
    const skuNameOptions = useMemo(() => {
        const skuMap = new Map<string, string>();
        inventory.forEach(item => {
            if (!skuMap.has(item.sku)) {
                skuMap.set(item.sku, item.name);
            }
        });
        const options = Array.from(skuMap.entries()).map(([sku, name]) => ({ sku, name }));
        return options.sort((a, b) => a.sku.localeCompare(b.sku));
    }, [inventory]);

    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    const clearFilters = () => {
        setFilters({
            searchTerm: 'All',
            category: 'All',
            warehouse: 'All',
            startDate: '',
            endDate: '',
        });
    };

    const filteredInventory = useMemo(() => {
        return inventory.filter(item => {
            const matchesSearch = filters.searchTerm === 'All' || item.sku === filters.searchTerm;
            
            const matchesCategory = filters.category === 'All' || item.category === filters.category;
            
            const matchesWarehouse = filters.warehouse === 'All' || item.warehouseAllocation === filters.warehouse;
            
            // Adjusting date comparison to be inclusive
            const itemDate = new Date(item.dateOfProduction + 'T00:00:00');
            const startDate = filters.startDate ? new Date(filters.startDate + 'T00:00:00') : null;
            const endDate = filters.endDate ? new Date(filters.endDate + 'T23:59:59') : null; // end of day
            
            const matchesDate = (!startDate || itemDate >= startDate) && (!endDate || itemDate <= endDate);

            return matchesSearch && matchesCategory && matchesWarehouse && matchesDate;
        });
    }, [inventory, filters]);


    const stockBySkuData = useMemo(() => {
        const groups: { [sku: string]: { name: string; sku: string; remainingPieces: number; remainingKg: number } } = {};
        for (const item of filteredInventory) {
            if (!groups[item.sku]) {
                groups[item.sku] = { name: item.name, sku: item.sku, remainingPieces: 0, remainingKg: 0 };
            }
            groups[item.sku].remainingPieces += (item.productionPieces || 0) - (item.salesPieces || 0);
            groups[item.sku].remainingKg += (item.productionKg || 0) - (item.salesKg || 0);
        }
        return Object.values(groups).sort((a,b) => a.sku.localeCompare(b.sku));
    }, [filteredInventory]);
    
    const skuToNameMap = useMemo(() => {
        return stockBySkuData.reduce((acc, item) => {
            acc[item.sku] = item.name;
            return acc;
        }, {} as Record<string, string>);
    }, [stockBySkuData]);

    const stockByCategoryData = useMemo(() => {
        const categoryTotals: { [category: string]: number } = {};
        const skuRemaining: { [sku: string]: number } = {};
        const skuToCategory: { [sku: string]: string } = {};

        for (const item of filteredInventory) {
            if (!skuRemaining[item.sku]) skuRemaining[item.sku] = 0;
            skuRemaining[item.sku] += (item.productionPieces || 0) - (item.salesPieces || 0);
            if (!skuToCategory[item.sku]) skuToCategory[item.sku] = item.category;
        }

        for (const sku in skuRemaining) {
            const category = skuToCategory[sku];
            if (category) {
                if (!categoryTotals[category]) categoryTotals[category] = 0;
                if (skuRemaining[sku] > 0) categoryTotals[category] += skuRemaining[sku];
            }
        }
        
        return Object.entries(categoryTotals).map(([name, value]) => ({ name, value }));
    }, [filteredInventory]);

    const trendData = useMemo(() => {
        const monthlyData: { [month: string]: { Production: number; Sales: number } } = {};

        filteredInventory.forEach(item => {
            const month = item.dateOfProduction.substring(0, 7); // YYYY-MM
            if (!monthlyData[month]) {
                monthlyData[month] = { Production: 0, Sales: 0 };
            }
            monthlyData[month].Production += item.productionPieces || 0;
            monthlyData[month].Sales += item.salesPieces || 0;
        });

        return Object.entries(monthlyData)
            .map(([month, data]) => ({ month, ...data }))
            .sort((a, b) => a.month.localeCompare(b.month));
    }, [filteredInventory]);

    const COLORS = {
        Paid: '#22c55e', // green-500
        Pending: '#f59e0b', // amber-500
        Overdue: '#ef4444', // red-500
    };
    
    const PIE_COLORS = ['#4A67FF', '#00B884', '#FFBB28', '#FF8042', '#AF19FF', '#FF19AF'];

    return (
        <div className="space-y-8 animate-fadeInUp">
            <h2 className="text-3xl font-bold text-dark-text font-poppins">Reports</h2>
            
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <MetricCard title="Total Revenue" value={`₹${totalRevenue.toLocaleString('en-IN')}`} icon={<CurrencyRupeeIcon className="h-8 w-8 text-green-600"/>} color="green" />
                <MetricCard title="Total Expenses" value={`₹${totalExpenses.toLocaleString('en-IN')}`} icon={<CurrencyRupeeIcon className="h-8 w-8 text-red-600"/>} color="red" />
                <MetricCard title="Net Profit" value={`₹${netProfit.toLocaleString('en-IN')}`} icon={<CurrencyRupeeIcon className="h-8 w-8 text-blue-600"/>} color="blue" />
                <MetricCard title="Avg. Invoice Value" value={`₹${averageInvoiceValue.toLocaleString('en-IN', {minimumFractionDigits: 2})}`} icon={<DocumentTextIcon className="h-8 w-8 text-purple-600"/>} color="purple" />
            </div>

            {/* Graphical Invoice Reports Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex items-center space-x-3 mb-6">
                    <ChartBarIcon className="h-6 w-6 text-primary-blue" />
                    <h3 className="text-xl font-bold text-dark-text font-poppins">Graphical Invoice Reports</h3>
                </div>

                <div className="p-4 rounded-lg bg-gray-50 border border-gray-200 mb-8 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                            <label className="text-sm font-medium text-gray-text block mb-1">Client</label>
                            <select name="client" value={invoiceFilters.client} onChange={handleInvoiceFilterChange} className="w-full p-2 border border-gray-300 rounded-md">
                                <option value="All">All Clients</option>
                                {clients.sort((a, b) => a.name.localeCompare(b.name)).map(client => <option key={client.id} value={client.id}>{client.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-text block mb-1">Issue Date (Start)</label>
                            <input type="date" name="startDate" value={invoiceFilters.startDate} onChange={handleInvoiceFilterChange} className="w-full p-2 border border-gray-300 rounded-md" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-text block mb-1">Issue Date (End)</label>
                            <input type="date" name="endDate" value={invoiceFilters.endDate} onChange={handleInvoiceFilterChange} className="w-full p-2 border border-gray-300 rounded-md" />
                        </div>
                    </div>
                    <div className="flex justify-end">
                        <button onClick={clearInvoiceFilters} className="text-sm font-semibold text-primary-blue hover:underline">Clear Filters</button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Pie Chart */}
                    <div className="h-96">
                        <h4 className="font-semibold text-center text-dark-text mb-2">Invoice Status Breakdown</h4>
                        {statusData.reduce((sum, item) => sum + item.value, 0) > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={statusData}
                                        cx="50%"
                                        cy="50%"
                                        labelLine={false}
                                        outerRadius={120}
                                        fill="#8884d8"
                                        dataKey="value"
                                        label={({ name, percent }: { name: string; percent?: number }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                                    >
                                        {statusData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[entry.name as keyof typeof COLORS]} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(value: number) => `₹${value.toLocaleString('en-IN')}`}/>
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-full text-gray-500">No data for selected filters.</div>
                        )}
                    </div>

                    {/* Bar Chart */}
                    <div className="h-96">
                        <h4 className="font-semibold text-center text-dark-text mb-2">Top 10 Clients by Invoice Amount</h4>
                         {clientData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={clientData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis type="number" tickFormatter={(value: number) => `₹${Number(value) / 1000}k`} />
                                    <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                                    <Tooltip formatter={(value: number) => `₹${value.toLocaleString('en-IN')}`}/>
                                    <Bar dataKey="amount" fill="#4A67FF" barSize={20} />
                                </BarChart>
                            </ResponsiveContainer>
                         ) : (
                            <div className="flex items-center justify-center h-full text-gray-500">No data for selected filters.</div>
                         )}
                    </div>
                </div>
            </div>

             {/* Graphical Inventory Reports Section */}
             <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex items-center space-x-3 mb-6">
                    <CubeIcon className="h-6 w-6 text-primary-blue" />
                    <h3 className="text-xl font-bold text-dark-text font-poppins">Graphical Inventory Reports</h3>
                </div>

                <div className="p-4 rounded-lg bg-gray-50 border border-gray-200 mb-8 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                        <div>
                            <label className="text-sm font-medium text-gray-text block mb-1">SKU / Name</label>
                            <select name="searchTerm" value={filters.searchTerm} onChange={handleFilterChange} className="w-full p-2 border border-gray-300 rounded-md">
                                <option value="All">All SKUs / Names</option>
                                {skuNameOptions.map(opt => <option key={opt.sku} value={opt.sku}>{opt.sku} - {opt.name}</option>)}
                            </select>
                        </div>
                        <div>
                             <label className="text-sm font-medium text-gray-text block mb-1">Category</label>
                             <select name="category" value={filters.category} onChange={handleFilterChange} className="w-full p-2 border border-gray-300 rounded-md">
                                {categories.map(c => <option key={c} value={c}>{c}</option>)}
                             </select>
                        </div>
                        <div>
                             <label className="text-sm font-medium text-gray-text block mb-1">Warehouse</label>
                             <select name="warehouse" value={filters.warehouse} onChange={handleFilterChange} className="w-full p-2 border border-gray-300 rounded-md">
                                 {warehouses.map(w => <option key={w} value={w}>{w}</option>)}
                             </select>
                        </div>
                        <div>
                             <label className="text-sm font-medium text-gray-text block mb-1">Start Date</label>
                             <input type="date" name="startDate" value={filters.startDate} onChange={handleFilterChange} className="w-full p-2 border border-gray-300 rounded-md" />
                        </div>
                        <div>
                             <label className="text-sm font-medium text-gray-text block mb-1">End Date</label>
                             <input type="date" name="endDate" value={filters.endDate} onChange={handleFilterChange} className="w-full p-2 border border-gray-300 rounded-md" />
                        </div>
                    </div>
                    <div className="flex justify-end">
                        <button onClick={clearFilters} className="text-sm font-semibold text-primary-blue hover:underline">Clear Filters</button>
                    </div>
                </div>

                {inventory.length > 0 ? (
                    filteredInventory.length > 0 || Object.values(filters).some(f => f !== '' && f !== 'All') ? (
                        <div className="space-y-12">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                {/* Bar Chart: Remaining Stock */}
                                <div className="h-96">
                                    <h4 className="font-semibold text-center text-dark-text mb-2">Remaining Stock by Item</h4>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={stockBySkuData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="sku" tick={{ fontSize: 12 }} />
                                            <YAxis />
                                            <Tooltip labelFormatter={(label: string) => {
                                                const name = skuToNameMap[label];
                                                return name ? `${name} (${label})` : label;
                                            }} />
                                            <Legend />
                                            <Bar dataKey="remainingPieces" name="Pieces">
                                                {stockBySkuData.map((entry, index) => (
                                                    <Cell key={`cell-pieces-${index}`} fill={entry.remainingPieces < 0 ? '#ef4444' : '#4A67FF'} />
                                                ))}
                                            </Bar>
                                            <Bar dataKey="remainingKg" name="Kg">
                                                {stockBySkuData.map((entry, index) => (
                                                    <Cell key={`cell-kg-${index}`} fill={entry.remainingKg < 0 ? '#ef4444' : '#00B884'} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>

                                {/* Pie Chart: Category Distribution */}
                                <div className="h-96">
                                    <h4 className="font-semibold text-center text-dark-text mb-2">Stock Distribution by Category (Pieces)</h4>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie data={stockByCategoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={120} fill="#8884d8" label>
                                                {stockByCategoryData.map((_, index) => (
                                                    <Cell key={`cell-cat-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <Tooltip formatter={(value: number) => `${value.toLocaleString()} pieces`} />
                                            <Legend />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            {/* Area Chart: Production vs Sales */}
                            <div className="h-96">
                                 <h4 className="font-semibold text-center text-dark-text mb-2">Production vs. Sales Trends (Pieces)</h4>
                                 <ResponsiveContainer width="100%" height="90%">
                                    <AreaChart data={trendData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="month" />
                                        <YAxis />
                                        <Tooltip />
                                        <Legend />
                                        <Area type="monotone" dataKey="Production" stackId="1" stroke="#4A67FF" fill="#4A67FF" fillOpacity={0.6} />
                                        <Area type="monotone" dataKey="Sales" stackId="1" stroke="#FF8042" fill="#FF8042" fillOpacity={0.6} />
                                    </AreaChart>
                                 </ResponsiveContainer>
                            </div>
                        </div>
                    ) : (
                         <p className="text-gray-text text-center py-8">No inventory data matches your current filters. <button onClick={clearFilters} className="text-primary-blue underline">Clear filters</button> to see all data.</p>
                    )
                ) : (
                    <p className="text-gray-text text-center py-8">No inventory data to generate reports.</p>
                )}
            </div>

            {/* Detailed Reports */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Sales Summary */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <h3 className="text-xl font-bold text-dark-text mb-4 font-poppins">Sales Summary</h3>
                    <ul className="space-y-2">
                        <li className="flex justify-between items-center py-2 border-b">
                            <span className="text-gray-text">Total Invoices</span>
                            <span className="font-semibold text-dark-text">{invoices.length}</span>
                        </li>
                        <li className="flex justify-between items-center py-2 border-b">
                            <span className="text-gray-text">Paid Invoices</span>
                            <span className="font-semibold text-green-600">{invoices.filter(i => i.status === 'Paid').length}</span>
                        </li>
                        <li className="flex justify-between items-center py-2 border-b">
                            <span className="text-gray-text">Pending Invoices</span>
                            <span className="font-semibold text-yellow-600">{invoices.filter(i => i.status === 'Pending').length}</span>
                        </li>
                         <li className="flex justify-between items-center py-2">
                            <span className="text-gray-text">Overdue Invoices</span>
                            <span className="font-semibold text-red-600">{invoices.filter(i => i.status === 'Overdue').length}</span>
                        </li>
                    </ul>
                </div>
                {/* Expense Breakdown */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <h3 className="text-xl font-bold text-dark-text mb-4 font-poppins">Expense Breakdown</h3>
                    <div className="space-y-3">
                        {Object.entries(expenseByCategory).sort(([,a],[,b]) => b-a).map(([category, amount]) => (
                            <div key={category}>
                                <div className="flex justify-between mb-1">
                                    <span className="text-base font-medium text-dark-text">{category}</span>
                                    <span className="text-sm font-medium text-dark-text">₹{amount.toLocaleString('en-IN')}</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2.5">
                                    <div className="bg-primary-blue h-2.5 rounded-full" style={{ width: `${(amount / totalExpenses) * 100}%` }}></div>
                                </div>
                            </div>
                        ))}
                         {expenses.length === 0 && <p className="text-gray-text text-center py-8">No expenses to report.</p>}
                    </div>
                </div>
            </div>
        </div>
    );
};

interface MetricCardProps {
    title: string;
    value: string;
    icon: React.ReactNode;
    color: 'green' | 'red' | 'blue' | 'purple';
}
const MetricCard: React.FC<MetricCardProps> = ({ title, value, icon, color }) => {
    const colorClasses = {
      green: { bg: 'bg-green-50', iconBg: 'bg-green-100' },
      red: { bg: 'bg-red-50', iconBg: 'bg-red-100' },
      blue: { bg: 'bg-blue-50', iconBg: 'bg-blue-100' },
      purple: { bg: 'bg-purple-50', iconBg: 'bg-purple-100' },
    };
    return (
        <div className={`p-6 rounded-2xl flex items-center space-x-4 shadow-sm border border-gray-100 ${colorClasses[color].bg}`}>
            <div className={`p-4 rounded-full ${colorClasses[color].iconBg}`}>{icon}</div>
            <div>
                <p className="text-sm font-medium text-gray-500">{title}</p>
                <p className="text-3xl font-bold text-dark-text mt-1">{value}</p>
            </div>
        </div>
    );
}


export default Reports;