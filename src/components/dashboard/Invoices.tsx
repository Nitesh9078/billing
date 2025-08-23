import React, { useState, useRef, useMemo, useEffect } from 'react';
import type { Invoice } from '../../types';
import { PlusCircleIcon,DocumentTextIcon, ChevronDownIcon, CheckIcon, PhotoIcon, ArrowUpTrayIcon, ClipboardDocumentListIcon } from '../icons';

interface InvoicesProps {
    invoices: Invoice[];
    onNavigateToCreate: () => void;
    onEditInvoice: (invoice: Invoice) => void;
    onUpdateStatus: (invoiceId: string, status: 'Paid' | 'Pending' | 'Overdue', paymentReceipt?: string) => void;
}

const statusStyles: { [key: string]: string } = {
    Paid: 'bg-green-100 text-green-700 ring-1 ring-inset ring-green-200',
    Pending: 'bg-yellow-100 text-yellow-700 ring-1 ring-inset ring-yellow-200',
    Overdue: 'bg-red-100 text-red-700 ring-1 ring-inset ring-red-200',
};


const Invoices: React.FC<InvoicesProps> = ({ invoices, onNavigateToCreate, onEditInvoice, onUpdateStatus }) => {
    const [openActionMenu, setOpenActionMenu] = useState<string | null>(null);
    const [modalInvoice, setModalInvoice] = useState<Invoice | null>(null);
    const [receiptImage, setReceiptImage] = useState<string | null>(null);
    const [receiptToView, setReceiptToView] = useState<string | null>(null);
    const receiptInputRef = useRef<HTMLInputElement>(null);

    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [issueDateFilter, setIssueDateFilter] = useState('');
    const [dueDateFilter, setDueDateFilter] = useState('');

    const [isActivityLogOpen, setIsActivityLogOpen] = useState(false);
    const activityLogRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (activityLogRef.current && !activityLogRef.current.contains(event.target as Node)) {
                setIsActivityLogOpen(false);
            }
        };
        if (isActivityLogOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isActivityLogOpen]);

    const filteredInvoices = useMemo(() => {
        return [...invoices]
            .sort((a, b) => new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime()) // Sort descending (newest first)
            .filter(inv => {
                const searchLower = searchTerm.toLowerCase();
                const matchesSearch = searchLower === '' ||
                    inv.client.name.toLowerCase().includes(searchLower) ||
                    inv.invoiceNumber.toLowerCase().includes(searchLower);
                
                const matchesStatus = statusFilter === 'All' || inv.status === statusFilter;
                
                const matchesIssueDate = issueDateFilter === '' || inv.issueDate === issueDateFilter;

                const matchesDueDate = dueDateFilter === '' || inv.dueDate === dueDateFilter;

                return matchesSearch && matchesStatus && matchesIssueDate && matchesDueDate;
            });
    }, [invoices, searchTerm, statusFilter, issueDateFilter, dueDateFilter]);

    const activityLog = useMemo(() => {
        const events: any[] = [];
        invoices.forEach(inv => {
            events.push({
                type: 'created',
                date: new Date(`${inv.issueDate}T00:00:00`),
                invoiceNumber: inv.invoiceNumber,
                clientName: inv.client.name,
            });
            if (inv.status === 'Paid') {
                // No payment date in the model, so using dueDate as an approximation
                events.push({
                    type: 'paid',
                    date: new Date(`${inv.dueDate}T00:00:00`), 
                    invoiceNumber: inv.invoiceNumber,
                    amount: inv.items.reduce((acc, i) => acc + i.price * i.quantity, 0),
                });
            }
        });
        return events.sort((a, b) => b.date.getTime() - a.date.getTime());
    }, [invoices]);

    const handleClearFilters = () => {
        setSearchTerm('');
        setStatusFilter('All');
        setIssueDateFilter('');
        setDueDateFilter('');
    };

    const handleMarkAsPaid = () => {
        if (modalInvoice) {
            onUpdateStatus(modalInvoice.id, 'Paid', receiptImage || undefined);
            setModalInvoice(null);
            setReceiptImage(null);
        }
    };

    const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) { // 2MB limit
                alert("File size should not exceed 2MB.");
                e.target.value = '';
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setReceiptImage(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const formatRelativeTime = (date: Date | null | undefined): string => {
        if (!date) return 'Some time ago';

        const now = new Date();
        const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
        
        const nowAtMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const dateAtMidnight = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const days = Math.floor((nowAtMidnight.getTime() - dateAtMidnight.getTime()) / 86400000);

        if (days === 0) { // Today
             const hours = Math.floor(seconds / 3600);
             if (date.getHours() === 0 && date.getMinutes() === 0 && date.getSeconds() === 0) {
                 return "Today"; // For date-only entries from today.
             }
             if (seconds < 60) return "Just now";
             if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
             return `${hours} hours ago`;
        }
        
        if (days === 1) return "Yesterday";
        if (days < 7) return `${days} days ago`;
        
        return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const renderActivityIcon = (type: string) => {
        switch (type) {
            case 'created': return <PlusCircleIcon className="h-5 w-5 text-blue-500" />;
            case 'paid': return <CheckIcon className="h-5 w-5 text-green-500" />;
            default: return <DocumentTextIcon className="h-5 w-5 text-gray-500" />;
        }
    };
    
    const renderActivityText = (event: any) => {
        switch (event.type) {
            case 'created': return <>Created invoice <span className="font-semibold text-dark-text">{event.invoiceNumber}</span> for {event.clientName}.</>;
            case 'paid': return <>Invoice <span className="font-semibold text-dark-text">{event.invoiceNumber}</span> was marked as paid for <span className="font-semibold text-dark-text">₹{event.amount.toLocaleString('en-IN')}</span>.</>;
            default: return 'An unknown activity occurred.';
        }
    };

    return (
        <div className="space-y-6 animate-fadeInUp">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-dark-text font-poppins">Invoices</h2>
                    <p className="text-gray-500 mt-1">Manage, track, and view all your invoices here.</p>
                </div>
                <button 
                    onClick={onNavigateToCreate} 
                    className="btn-primary text-white font-semibold py-3 px-5 rounded-lg flex items-center justify-center sm:justify-start space-x-2 shadow-lg shadow-blue-500/20 hover:shadow-xl hover:shadow-blue-500/30 transition-shadow"
                >
                    <PlusCircleIcon className="h-6 w-6" />
                    <span>Create New Invoice</span>
                </button>
            </div>

            {/* Filter Section */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    <div className="lg:col-span-2">
                        <label htmlFor="search-invoices" className="text-sm font-medium text-gray-text block mb-1">Search Client / Invoice #</label>
                        <input
                            id="search-invoices"
                            type="text"
                            placeholder="e.g. Rohan Tech or #INV-0123"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-md focus:ring-primary-blue focus:border-primary-blue transition"
                        />
                    </div>
                    <div>
                        <label htmlFor="status-filter" className="text-sm font-medium text-gray-text block mb-1">Status</label>
                        <select
                            id="status-filter"
                            value={statusFilter}
                            onChange={e => setStatusFilter(e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-md focus:ring-primary-blue focus:border-primary-blue transition"
                        >
                            <option value="All">All Statuses</option>
                            <option value="Paid">Paid</option>
                            <option value="Pending">Pending</option>
                            <option value="Overdue">Overdue</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="issue-date-filter" className="text-sm font-medium text-gray-text block mb-1">Issue Date</label>
                        <input
                            id="issue-date-filter"
                            type="date"
                            value={issueDateFilter}
                            onChange={e => setIssueDateFilter(e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-md focus:ring-primary-blue focus:border-primary-blue transition"
                        />
                    </div>
                    <div>
                        <label htmlFor="due-date-filter" className="text-sm font-medium text-gray-text block mb-1">Due Date</label>
                        <input
                            id="due-date-filter"
                            type="date"
                            value={dueDateFilter}
                            onChange={e => setDueDateFilter(e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-md focus:ring-primary-blue focus:border-primary-blue transition"
                        />
                    </div>
                </div>
                <div className="flex justify-end">
                    <button onClick={handleClearFilters} className="text-sm font-semibold text-primary-blue hover:underline">
                        Clear Filters
                    </button>
                </div>
            </div>
            
            {/* Invoice List */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200/75 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 border-b border-gray-200">
                            <tr className="text-slate-600 uppercase">
                                <th scope="col" className="px-6 py-4 font-semibold">Client</th>
                                <th scope="col" className="px-6 py-4 font-semibold">Invoice #</th>
                                <th scope="col" className="px-6 py-4 font-semibold">Amount</th>
                                <th scope="col" className="px-6 py-4 font-semibold">Status</th>
                                <th scope="col" className="px-6 py-4 font-semibold">Due Date</th>
                                <th scope="col" className="px-6 py-4 font-semibold text-center">Actions</th>
                            </tr>
                        </thead>
                        {filteredInvoices.length > 0 ? (
                            <tbody className="divide-y divide-gray-200/75">
                                {filteredInvoices.map(inv => (
                                    <tr key={inv.id} onClick={() => onEditInvoice(inv)} className="hover:bg-gray-50 transition-colors duration-200 cursor-pointer">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="font-medium text-dark-text">{inv.client.name}</div>
                                            <div className="text-gray-500">{inv.client.email}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-gray-600 font-mono">{inv.invoiceNumber}</td>
                                        <td className="px-6 py-4 whitespace-nowrap font-semibold text-dark-text">₹{inv.items.reduce((acc, i) => acc + i.price * i.quantity, 0).toLocaleString('en-IN')}</td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center space-x-2">
                                                <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[inv.status]}`}>
                                                    {inv.status}
                                                </span>
                                                {inv.status === 'Paid' && inv.paymentReceipt && (
                                                    <button onClick={(e) => { e.stopPropagation(); setReceiptToView(inv.paymentReceipt!); }} className="text-gray-400 hover:text-primary-blue">
                                                        <PhotoIcon className="h-5 w-5"/>
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-gray-600">{new Date(`${inv.dueDate}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center">
                                            <div className="relative inline-block text-left" onClick={(e) => e.stopPropagation()}>
                                                <button onClick={() => setOpenActionMenu(openActionMenu === inv.id ? null : inv.id)} className="flex items-center space-x-1 px-3 py-1.5 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-600 font-medium">
                                                    <span>Actions</span>
                                                    <ChevronDownIcon className="h-4 w-4" />
                                                </button>
                                                {openActionMenu === inv.id && (
                                                    <div className="origin-top-right absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-10">
                                                        <div className="py-1" role="menu" aria-orientation="vertical">
                                                            {(inv.status === 'Pending' || inv.status === 'Overdue') && (
                                                                <a href="#" onClick={(e) => { e.preventDefault(); setModalInvoice(inv); setOpenActionMenu(null); }} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100" role="menuitem">Mark as Paid</a>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        ) : null}
                    </table>
                     {filteredInvoices.length === 0 && (
                        <div className="text-center py-16 px-6 bg-slate-50/50">
                            <DocumentTextIcon className="mx-auto h-16 w-16 text-gray-300"/>
                            <h3 className="mt-4 text-lg font-semibold text-dark-text">No invoices found</h3>
                            {invoices.length > 0 ? (
                                <p className="mt-2 text-gray-500">Try adjusting your filters to find what you're looking for.</p>
                            ) : (
                                <>
                                <p className="mt-2 text-gray-500">Get started by creating your first invoice.</p>
                                <button 
                                    onClick={onNavigateToCreate}
                                    className="mt-6 btn-primary text-white font-semibold py-2.5 px-5 rounded-lg flex items-center space-x-2 mx-auto"
                                >
                                    <PlusCircleIcon className="h-5 w-5" />
                                    <span>Create Invoice</span>
                                </button>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Mark as Paid Modal */}
            {modalInvoice && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
                        <h3 className="text-2xl font-bold text-dark-text mb-2">Mark Invoice as Paid</h3>
                        <p className="text-gray-600 mb-4">You are about to mark invoice <span className="font-semibold">{modalInvoice.invoiceNumber}</span> as paid. This action cannot be undone.</p>
                        
                        <div>
                            <label className="block text-sm font-medium text-gray-text mb-2">Upload Payment Receipt (Optional)</label>
                            <div onClick={() => receiptInputRef.current?.click()} className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md cursor-pointer">
                                {receiptImage ? (
                                    <img src={receiptImage} alt="Receipt Preview" className="max-h-32 rounded"/>
                                ) : (
                                    <div className="space-y-1 text-center">
                                        <ArrowUpTrayIcon className="mx-auto h-12 w-12 text-gray-400"/>
                                        <p className="text-sm text-gray-600">
                                            <span className="font-medium text-primary-blue">Upload a file</span> or drag and drop
                                        </p>
                                        <p className="text-xs text-gray-500">PNG, JPG up to 2MB</p>
                                    </div>
                                )}
                            </div>
                             <input ref={receiptInputRef} type="file" accept="image/*" onChange={handleReceiptUpload} className="hidden" />
                        </div>

                        <div className="flex justify-end space-x-3 mt-6">
                            <button onClick={() => { setModalInvoice(null); setReceiptImage(null); }} className="bg-gray-200 text-gray-800 font-semibold py-2 px-4 rounded-lg">Cancel</button>
                            <button onClick={handleMarkAsPaid} className="bg-green-600 text-white font-semibold py-2 px-4 rounded-lg flex items-center space-x-2">
                                <CheckIcon className="h-5 w-5"/>
                                <span>Confirm Payment</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
            
            {/* View Receipt Modal */}
            {receiptToView && (
                 <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setReceiptToView(null)}>
                    <div className="relative bg-white rounded-lg shadow-2xl p-2 max-w-3xl max-h-[90vh] w-full" onClick={(e) => e.stopPropagation()}>
                        <img src={receiptToView} alt="Payment Receipt" className="w-full h-full object-contain rounded" />
                        <button onClick={() => setReceiptToView(null)} className="absolute top-3 right-3 bg-white/70 p-1.5 rounded-full text-gray-800 hover:bg-white" aria-label="Close image viewer">
                            <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>
            )}

            {/* Floating Activity Log Button */}
            <button
                onClick={() => setIsActivityLogOpen(true)}
                className="fixed top-1/2 right-0 transform -translate-y-1/2 bg-white text-dark-text p-3 rounded-l-full shadow-lg border-t border-l border-b border-gray-200 z-30 hover:bg-gray-50 transition-colors"
                title="Activity Log"
                aria-label="Open activity log"
            >
                <ClipboardDocumentListIcon className="h-6 w-6 text-primary-blue" />
            </button>
            
            {/* Activity Log Panel */}
            {isActivityLogOpen && (
                <div 
                    className="fixed inset-0 bg-black/20 z-40 transition-opacity" 
                    onClick={() => setIsActivityLogOpen(false)}
                    aria-hidden="true"
                ></div>
            )}
            <div
                ref={activityLogRef}
                className={`fixed top-0 right-0 h-full w-96 bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col ${
                    isActivityLogOpen ? 'translate-x-0' : 'translate-x-full'
                }`}
                role="dialog"
                aria-modal="true"
                aria-labelledby="activity-log-title"
            >
                <div className="p-4 border-b flex justify-between items-center flex-shrink-0">
                    <h3 id="activity-log-title" className="text-xl font-bold text-dark-text">Activity Log</h3>
                    <button onClick={() => setIsActivityLogOpen(false)} className="p-2 text-gray-500 hover:text-dark-text rounded-full hover:bg-gray-100" aria-label="Close activity log">
                         <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                <div className="flex-grow overflow-y-auto p-4">
                    <ul className="space-y-4">
                        {activityLog.length > 0 ? activityLog.map((event, index) => (
                            <li key={index} className="flex space-x-3">
                                <div className="flex-shrink-0 bg-gray-100 rounded-full h-8 w-8 flex items-center justify-center ring-4 ring-white">
                                    {renderActivityIcon(event.type)}
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm text-gray-600">{renderActivityText(event)}</p>
                                    <p className="text-xs text-gray-400 mt-0.5">{formatRelativeTime(event.date)}</p>
                                </div>
                            </li>
                        )) : (
                            <div className="text-center py-10 text-gray-500">
                                <p>No recent activity.</p>
                            </div>
                        )}
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default Invoices;