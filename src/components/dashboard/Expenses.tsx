import React, { useState, useMemo, useRef, useEffect } from 'react';
import type { Expense } from '../../types';
import { PlusCircleIcon, ReceiptPercentIcon, CurrencyRupeeIcon, PhotoIcon, PencilIcon, ClipboardDocumentListIcon } from '../icons';
import firebase, { db } from '../../firebase';

interface ExpensesProps {
    user: firebase.User;
    expenses: Expense[];
}

const expenseCategories = ['Marketing', 'Office Supplies', 'Rent', 'Salaries', 'Travel', 'Utilities', 'Other'];
const initialFormState: Omit<Expense, 'id'> = { category: 'Other', description: '', amount: 0, date: new Date().toISOString().split('T')[0], billImage: '', employerName: '', employeeId: '' };

const Expenses: React.FC<ExpensesProps> = ({ user, expenses }) => {
    const [formData, setFormData] = useState<Omit<Expense, 'id'> & { employerName?: string; employeeId?: string; }>(initialFormState);
    const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(false);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);

    const [filters, setFilters] = useState({
        description: '',
        category: 'All',
        startDate: '',
        endDate: '',
        minAmount: '',
        maxAmount: '',
    });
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

    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const clearFilters = () => {
        setFilters({ description: '', category: 'All', startDate: '', endDate: '', minAmount: '', maxAmount: '' });
    };

    const filteredExpenses = useMemo(() => {
        return expenses.filter(exp => {
            const descMatch = filters.description === '' || exp.description.toLowerCase().includes(filters.description.toLowerCase());
            const catMatch = filters.category === 'All' || exp.category === filters.category;
            const startDateMatch = filters.startDate === '' || new Date(exp.date) >= new Date(filters.startDate);
            const endDateMatch = filters.endDate === '' || new Date(exp.date) <= new Date(filters.endDate);
            const minAmountMatch = filters.minAmount === '' || exp.amount >= parseFloat(filters.minAmount);
            const maxAmountMatch = filters.maxAmount === '' || exp.amount <= parseFloat(filters.maxAmount);
            return descMatch && catMatch && startDateMatch && endDateMatch && minAmountMatch && maxAmountMatch;
        });
    }, [expenses, filters]);

    const activityLog = useMemo(() => {
        return [...expenses]
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .map(exp => ({
                id: exp.id,
                date: new Date(`${exp.date}T00:00:00`),
                description: exp.description,
                amount: exp.amount,
            }));
    }, [expenses]);
    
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

    const handleAddNewClick = () => {
        setEditingExpense(null);
        setFormData(initialFormState);
        setShowForm(true);
    };
    
    const handleEditClick = (expense: Expense) => {
        setEditingExpense(expense);
        setFormData({
            category: expense.category,
            description: expense.description,
            amount: expense.amount,
            date: expense.date,
            billImage: expense.billImage,
            employerName: expense.employerName || '',
            employeeId: expense.employeeId || '',
        });
        setShowForm(true);
    };

    const handleCancel = () => {
        setShowForm(false);
        setEditingExpense(null);
        setFormData(initialFormState);
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) { // 2MB limit
                alert("File size should not exceed 2MB.");
                e.target.value = ''; // Clear the input
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData(prev => ({ ...prev, billImage: reader.result as string }));
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (formData.amount <= 0) {
            alert("Amount must be greater than 0.");
            return;
        }
        if (!formData.billImage) {
            alert("Please upload an image of the bill.");
            return;
        }
        setLoading(true);
        try {
            if (editingExpense) {
                await db.collection('users').doc(user.uid).collection('expenses').doc(editingExpense.id).update(formData);
            } else {
                await db.collection('users').doc(user.uid).collection('expenses').add(formData);
            }
            handleCancel();
        } catch (error) {
            console.error("Error adding expense:", error);
            alert("Failed to add expense. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-8 animate-fadeInUp">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold text-dark-text font-poppins">Expenses</h2>
                <button onClick={showForm ? handleCancel : handleAddNewClick} className="btn-primary text-white font-semibold py-3 px-5 rounded-lg flex items-center space-x-2">
                    <PlusCircleIcon className="h-6 w-6" />
                    <span>{showForm ? 'Cancel' : 'Log New Expense'}</span>
                </button>
            </div>
            
            {showForm && (
                 <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <h3 className="text-2xl font-bold text-dark-text mb-6 font-poppins">{editingExpense ? 'Edit Expense Details' : 'New Expense Details'}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-text mb-1">Category</label>
                                <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value, employerName: '', employeeId: ''})} className="w-full p-2 border border-gray-300 rounded-md">
                                    {expenseCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-text mb-1">Amount (₹)</label>
                                <div className="relative">
                                    <CurrencyRupeeIcon className="h-5 w-5 text-gray-400 absolute top-1/2 left-3 -translate-y-1/2"/>
                                    <input type="number" placeholder="0.00" value={formData.amount} onChange={e => setFormData({...formData, amount: parseFloat(e.target.value) || 0})} required className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md"/>
                                </div>
                            </div>
                             <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-text mb-1">Description</label>
                                <input type="text" placeholder="e.g. Office lunch" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} required className="w-full p-2 border border-gray-300 rounded-md"/>
                            </div>
                            
                            {formData.category === 'Salaries' && (
                                <>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-text mb-1">Employee Name</label>
                                        <input type="text" placeholder="e.g. Jane Doe" value={formData.employerName || ''} onChange={e => setFormData({...formData, employerName: e.target.value})} required={formData.category === 'Salaries'} className="w-full p-2 border border-gray-300 rounded-md"/>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-text mb-1">Employee ID</label>
                                        <input type="text" placeholder="e.g. EMP-007" value={formData.employeeId || ''} onChange={e => setFormData({...formData, employeeId: e.target.value})} required={formData.category === 'Salaries'} className="w-full p-2 border border-gray-300 rounded-md"/>
                                    </div>
                                </>
                            )}

                            {formData.category !== 'Salaries' && (
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-text mb-1">Attributed to Employee (Optional)</label>
                                    <input type="text" placeholder="Enter employee name" value={formData.employerName || ''} onChange={e => setFormData({...formData, employerName: e.target.value})} className="w-full p-2 border border-gray-300 rounded-md"/>
                                </div>
                            )}

                             <div>
                                <label className="block text-sm font-medium text-gray-text mb-1">Date</label>
                                <input type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} required className="w-full p-2 border border-gray-300 rounded-md"/>
                            </div>
                             <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-text mb-1">
                                    Bill/Receipt Image <span className="text-red-500">*</span>
                                </label>
                                <div className="mt-1 flex items-center space-x-4 p-4 border-2 border-dashed rounded-md">
                                    {formData.billImage ? (
                                        <img src={formData.billImage} alt="Bill preview" className="h-16 w-16 object-cover rounded-md" />
                                    ) : (
                                        <div className="h-16 w-16 bg-gray-100 rounded-md flex items-center justify-center">
                                            <PhotoIcon className="h-8 w-8 text-gray-400" />
                                        </div>
                                    )}
                                    <div className="flex-grow">
                                        <input 
                                            type="file" 
                                            accept="image/png, image/jpeg, image/jpg" 
                                            onChange={handleImageUpload} 
                                            required={!editingExpense} // Required only for new expenses
                                            className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-primary-blue hover:file:bg-blue-100"
                                        />
                                        <p className="text-xs text-gray-500 mt-1">PNG, JPG up to 2MB.</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="pt-4 flex justify-end">
                            <button type="submit" disabled={loading} className="btn-primary text-white font-semibold py-2 px-6 rounded-lg flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed">
                                {loading ? (
                                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                ) : editingExpense ? 'Save Changes' : 'Log Expense'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
            
            {!showForm && (
                <>
                <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <input type="text" name="description" placeholder="Search description..." value={filters.description} onChange={handleFilterChange} className="p-2 border rounded-md" />
                        <select name="category" value={filters.category} onChange={handleFilterChange} className="p-2 border rounded-md">
                            <option value="All">All Categories</option>
                            {expenseCategories.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <input type="date" name="startDate" value={filters.startDate} onChange={handleFilterChange} className="p-2 border rounded-md" />
                        <input type="date" name="endDate" value={filters.endDate} onChange={handleFilterChange} className="p-2 border rounded-md" />
                        <input type="number" name="minAmount" placeholder="Min amount" value={filters.minAmount} onChange={handleFilterChange} className="p-2 border rounded-md" />
                        <input type="number" name="maxAmount" placeholder="Max amount" value={filters.maxAmount} onChange={handleFilterChange} className="p-2 border rounded-md" />
                    </div>
                    <button onClick={clearFilters} className="text-sm text-primary-blue hover:underline">Clear Filters</button>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <h3 className="text-xl font-bold text-dark-text mb-4 font-poppins">All Expenses</h3>
                    <ul className="space-y-3">
                        {filteredExpenses.map(exp => (
                            <li key={exp.id} className="flex items-center justify-between p-4 rounded-lg bg-gray-50 border border-gray-200/80">
                                <div className="flex items-center space-x-4">
                                    <div className="p-3 bg-blue-100 rounded-full">
                                        <ReceiptPercentIcon className="h-6 w-6 text-primary-blue"/>
                                    </div>
                                    <div>
                                        <p className="font-semibold text-dark-text">{exp.description}</p>
                                        <p className="text-sm text-gray-500">{exp.category} &bull; {new Date(exp.date + 'T00:00:00').toLocaleDateString()}</p>
                                        {exp.category === 'Salaries' && (
                                            <div className="text-xs text-gray-500 mt-1 flex items-center space-x-2">
                                                <span>Employee: <span className="font-medium">{exp.employerName}</span></span>
                                                <span className="text-gray-300">|</span>
                                                <span>ID: <span className="font-medium">{exp.employeeId}</span></span>
                                            </div>
                                        )}
                                        {exp.category !== 'Salaries' && exp.employerName && (
                                            <div className="text-xs text-gray-500 mt-1">
                                                <span>By: <span className="font-medium">{exp.employerName}</span></span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center space-x-2 md:space-x-4">
                                    <p className="font-bold text-lg text-red-600">- ₹{exp.amount.toLocaleString('en-IN')}</p>
                                    {exp.billImage && (
                                        <button onClick={() => setSelectedImage(exp.billImage)} className="p-2 rounded-full hover:bg-gray-200 transition" aria-label="View receipt">
                                            <PhotoIcon className="h-6 w-6 text-gray-500" />
                                        </button>
                                    )}
                                    <button onClick={() => handleEditClick(exp)} className="p-2 rounded-full hover:bg-gray-200 transition" aria-label="Edit expense">
                                        <PencilIcon className="h-5 w-5 text-gray-500" />
                                    </button>
                                </div>
                            </li>
                        ))}
                        {filteredExpenses.length === 0 && (
                            <li className="text-center py-12 border border-dashed rounded-lg">
                                <h3 className="text-xl font-semibold text-dark-text">No expenses found.</h3>
                                <p className="text-gray-text mt-2">{expenses.length > 0 ? "Try adjusting your filters." : "Start tracking your spending!"}</p>
                            </li>
                        )}
                    </ul>
                </div>
                </>
            )}

            {selectedImage && (
                <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setSelectedImage(null)}>
                    <div className="relative bg-white rounded-lg shadow-2xl p-2 max-w-3xl max-h-[90vh] w-full" onClick={(e) => e.stopPropagation()}>
                        <img src={selectedImage} alt="Expense Bill" className="w-full h-full object-contain rounded" />
                        <button 
                            onClick={() => setSelectedImage(null)} 
                            className="absolute top-3 right-3 bg-white/70 p-1.5 rounded-full text-gray-800 hover:bg-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-blue"
                            aria-label="Close image viewer"
                        >
                            <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                    </div>
                </div>
            )}
            
            <button
                onClick={() => setIsActivityLogOpen(true)}
                className="fixed top-1/2 right-0 transform -translate-y-1/2 bg-white text-dark-text p-3 rounded-l-full shadow-lg border-t border-l border-b border-gray-200 z-30 hover:bg-gray-50 transition-colors"
                title="Activity Log"
                aria-label="Open activity log"
            >
                <ClipboardDocumentListIcon className="h-6 w-6 text-primary-blue" />
            </button>

            {isActivityLogOpen && <div className="fixed inset-0 bg-black/20 z-40" onClick={() => setIsActivityLogOpen(false)}></div>}
            <div ref={activityLogRef} className={`fixed top-0 right-0 h-full w-96 bg-white shadow-2xl z-50 transform transition-transform duration-300 ${isActivityLogOpen ? 'translate-x-0' : 'translate-x-full'}`}>
                 <div className="p-4 border-b flex justify-between items-center">
                    <h3 className="text-xl font-bold text-dark-text">Expense Log</h3>
                    <button onClick={() => setIsActivityLogOpen(false)}>&times;</button>
                </div>
                <div className="overflow-y-auto p-4">
                    <ul className="space-y-4">
                        {activityLog.map(event => (
                            <li key={event.id} className="flex space-x-3">
                                <div className="flex-shrink-0 bg-gray-100 rounded-full h-8 w-8 flex items-center justify-center ring-4 ring-white">
                                    <ReceiptPercentIcon className="h-5 w-5 text-red-500" />
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm text-gray-600">Logged <span className="font-semibold text-dark-text">'{event.description}'</span> for <span className="font-semibold text-dark-text">₹{event.amount.toLocaleString('en-IN')}</span>.</p>
                                    <p className="text-xs text-gray-400 mt-0.5">{formatRelativeTime(event.date)}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default Expenses;