import React, { useState, useMemo, useEffect, useRef } from 'react';
import type { InventoryItem, GroupedInventory, InventoryActivity } from '../../types';
import { PlusCircleIcon, PencilIcon, TrashIcon, PhotoIcon, CubeIcon, ClipboardDocumentListIcon,ChevronLeftIcon } from '../icons';
import firebase, { db } from '../../firebase';

interface InventoryProps {
    user: firebase.User;
    inventory: InventoryItem[];
    inventoryActivity: InventoryActivity[];
}

const initialFormState: Omit<InventoryItem, 'id'> = { 
    name: '', 
    sku: '', 
    category: '', 
    dateOfProduction: new Date().toISOString().split('T')[0], 
    warehouseAllocation: '',
    productionPieces: undefined,
    productionKg: undefined,
    salesPieces: undefined,
    salesKg: undefined,
    image: '' 
};

type SortableLogKey = keyof Pick<InventoryItem, 'dateOfProduction' | 'warehouseAllocation' | 'productionPieces' | 'productionKg' | 'salesPieces' | 'salesKg'>;

const SortIndicator = ({ direction }: { direction: 'ascending' | 'descending' | 'none' }) => {
    if (direction === 'none') return <svg className="h-4 w-4 inline-block ml-1 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" /></svg>;
    if (direction === 'ascending') return <svg className="h-4 w-4 inline-block ml-1 text-primary-blue" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>;
    return <svg className="h-4 w-4 inline-block ml-1 text-primary-blue" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>;
};

const Inventory: React.FC<InventoryProps> = ({ user, inventory, inventoryActivity }) => {
    const [formData, setFormData] = useState<Omit<InventoryItem, 'id'>>(initialFormState);
    const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(false);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [isExistingSku, setIsExistingSku] = useState(false);
    const [viewingLogsForSku, setViewingLogsForSku] = useState<string | null>(null);

    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [selectedWarehouse, setSelectedWarehouse] = useState('All');
    const [selectedDate, setSelectedDate] = useState('');

    const [isActivityLogOpen, setIsActivityLogOpen] = useState(false);
    const activityLogRef = useRef<HTMLDivElement>(null);
    
    const [sortConfig, setSortConfig] = useState<{ key: SortableLogKey; direction: 'ascending' | 'descending' }>({ key: 'dateOfProduction', direction: 'descending' });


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

    const initialGroupedInventory = useMemo((): GroupedInventory[] => {
        const groups: { [sku: string]: GroupedInventory } = {};
        const sortedInventory = [...inventory].sort((a, b) => new Date(b.dateOfProduction).getTime() - new Date(a.dateOfProduction).getTime());

        for (const item of sortedInventory) {
            if (!groups[item.sku]) {
                groups[item.sku] = {
                    sku: item.sku,
                    name: item.name,
                    category: item.category,
                    image: item.image,
                    logs: [],
                    totalProductionPieces: 0,
                    totalProductionKg: 0,
                    totalSalesPieces: 0,
                    totalSalesKg: 0,
                    remainingPieces: 0,
                    remainingKg: 0,
                };
            }
            const group = groups[item.sku];
            group.logs.push(item);
            group.totalProductionPieces += item.productionPieces || 0;
            group.totalProductionKg += item.productionKg || 0;
            group.totalSalesPieces += item.salesPieces || 0;
            group.totalSalesKg += item.salesKg || 0;
        }

        return Object.values(groups).map(group => {
            group.remainingPieces = group.totalProductionPieces - group.totalSalesPieces;
            group.remainingKg = group.totalProductionKg - group.totalSalesKg;
            return group;
        });
    }, [inventory]);
    
    const categories = useMemo(() => {
        const uniqueCategories = new Set(inventory.map(i => i.category).filter(Boolean));
        return ['All', ...Array.from(uniqueCategories)];
    }, [inventory]);
    
    const warehouses = useMemo(() => {
        const uniqueWarehouses = new Set(inventory.map(item => item.warehouseAllocation).filter(Boolean));
        return ['All', ...Array.from(uniqueWarehouses)];
    }, [inventory]);

    const filteredInventory = useMemo(() => {
        // First, filter groups by properties that apply to the whole group (name, SKU, category)
        const partiallyFiltered = initialGroupedInventory.filter(group => {
            const matchesCategory = selectedCategory === 'All' || group.category === selectedCategory;
            const matchesSearch = searchTerm === '' || 
                                  group.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                                  group.sku.toLowerCase().includes(searchTerm.toLowerCase());
            return matchesCategory && matchesSearch;
        });

        // Then, for each of those groups, recalculate totals based on log-specific filters (warehouse, date)
        return partiallyFiltered.map(group => {
            const relevantLogs = group.logs.filter(log => {
                const matchesWarehouse = selectedWarehouse === 'All' || log.warehouseAllocation === selectedWarehouse;
                const matchesDate = !selectedDate || log.dateOfProduction === selectedDate;
                return matchesWarehouse && matchesDate;
            });

            // If a group has no relevant logs after filtering, don't include it in the final result.
            if (relevantLogs.length === 0) {
                return null;
            }

            const newTotals = relevantLogs.reduce((acc, log) => {
                acc.totalProductionPieces += log.productionPieces || 0;
                acc.totalProductionKg += log.productionKg || 0;
                acc.totalSalesPieces += log.salesPieces || 0;
                acc.totalSalesKg += log.salesKg || 0;
                return acc;
            }, {
                totalProductionPieces: 0,
                totalProductionKg: 0,
                totalSalesPieces: 0,
                totalSalesKg: 0,
            });

            return {
                ...group, // Keep original name, sku, image, and full log list for the modal
                ...newTotals,
                remainingPieces: newTotals.totalProductionPieces - newTotals.totalSalesPieces,
                remainingKg: newTotals.totalProductionKg - newTotals.totalSalesKg,
            };
        }).filter((g): g is GroupedInventory => g !== null); // Filter out the nulls
    }, [initialGroupedInventory, searchTerm, selectedCategory, selectedWarehouse, selectedDate]);
    
    const viewingLogsFor = useMemo(() => {
        if (!viewingLogsForSku) return null;
        // The modal should always show the complete, unfiltered log for an item.
        return initialGroupedInventory.find(g => g.sku === viewingLogsForSku) || null;
    }, [viewingLogsForSku, initialGroupedInventory]);

    const sortedLogs = useMemo(() => {
        if (!viewingLogsFor) return [];
        let sortableItems = [...viewingLogsFor.logs];
        if (sortConfig) {
            sortableItems.sort((a, b) => {
                const aValue = a[sortConfig.key as keyof InventoryItem] ?? 0;
                const bValue = b[sortConfig.key as keyof InventoryItem] ?? 0;

                if (aValue < bValue) {
                    return sortConfig.direction === 'ascending' ? -1 : 1;
                }
                if (aValue > bValue) {
                    return sortConfig.direction === 'ascending' ? 1 : -1;
                }
                return 0;
            });
        }
        return sortableItems;
    }, [viewingLogsFor, sortConfig]);

    const logInventoryActivity = async (
        type: InventoryActivity['type'],
        itemName: string,
        sku: string,
        details: string
    ) => {
        try {
            await db.collection('users').doc(user.uid).collection('inventoryActivity').add({
                type,
                itemName,
                sku,
                details,
                date: firebase.firestore.FieldValue.serverTimestamp(),
            });
        } catch (error) {
            console.error("Failed to log inventory activity:", error);
        }
    };
    
    const formatRelativeTime = (firestoreTimestamp: any): string => {
        const date = firestoreTimestamp?.toDate();
        if (!date) return 'Some time ago';
    
        const now = new Date();
        const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
        
        const nowAtMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const dateAtMidnight = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const days = Math.floor((nowAtMidnight.getTime() - dateAtMidnight.getTime()) / 86400000);
    
        if (days === 0) { // Today
             if (seconds < 60) return "Just now";
             if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
             return `${Math.floor(seconds / 3600)} hours ago`;
        }
        
        if (days === 1) return "Yesterday";
        if (days < 7) return `${days} days ago`;
        
        return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    };
    

    const renderActivityIcon = (type: InventoryActivity['type']) => {
        switch (type) {
            case 'created': return <PlusCircleIcon className="h-5 w-5 text-green-500" />;
            case 'edited': return <PencilIcon className="h-5 w-5 text-blue-500" />;
            case 'deleted': return <TrashIcon className="h-5 w-5 text-yellow-600" />;
            case 'group-deleted': return <TrashIcon className="h-5 w-5 text-red-500" />;
            default: return <CubeIcon className="h-5 w-5 text-gray-500" />;
        }
    };
    
    const renderActivityText = (event: InventoryActivity) => {
        return (
            <p className="text-sm text-gray-600">
                <span className="font-semibold text-dark-text">{event.itemName}</span> — {event.details}
            </p>
        );
    };

    const requestSort = (key: SortableLogKey) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const getSortIndicator = (key: SortableLogKey) => {
        if (!sortConfig || sortConfig.key !== key) {
            return <SortIndicator direction="none" />;
        }
        return <SortIndicator direction={sortConfig.direction} />;
    };

    const handleAddNewClick = () => {
        setEditingItem(null);
        setFormData(initialFormState);
        setIsExistingSku(false);
        setShowForm(true);
    };

    const handleEditClick = (item: InventoryItem) => {
        setEditingItem(item);
        setFormData({
            name: item.name,
            sku: item.sku,
            category: item.category,
            dateOfProduction: item.dateOfProduction,
            warehouseAllocation: item.warehouseAllocation,
            productionPieces: item.productionPieces,
            productionKg: item.productionKg,
            salesPieces: item.salesPieces,
            salesKg: item.salesKg,
            image: item.image,
        });
        setIsExistingSku(true);
        setShowForm(true);
        setViewingLogsForSku(null);
    };
    
    const handleDeleteLogEntry = async (itemId: string) => {
        if(window.confirm('Are you sure you want to delete this inventory log entry?')) {
            try {
                const itemToDelete = inventory.find(item => item.id === itemId);
                if (itemToDelete) {
                    const details = `Deleted a log entry from ${itemToDelete.dateOfProduction} for ${itemToDelete.warehouseAllocation}.`;
                    await logInventoryActivity('deleted', itemToDelete.name, itemToDelete.sku, details);
                }
                
                await db.collection('users').doc(user.uid).collection('inventory').doc(itemId).delete();
                if (viewingLogsFor && viewingLogsFor.logs.length === 1) {
                    setViewingLogsForSku(null);
                }
            } catch (error) {
                console.error("Error deleting item:", error);
                alert("Failed to delete item.");
            }
        }
    };
    
    const handleDeleteGroup = async (group: GroupedInventory) => {
        if(window.confirm(`Are you sure you want to delete '${group.name}' (SKU: ${group.sku}) and all its ${group.logs.length} production logs? This action is permanent.`)) {
            const batch = db.batch();
            const collectionRef = db.collection('users').doc(user.uid).collection('inventory');
            const logIds = group.logs.map(log => log.id);
            logIds.forEach(id => {
                batch.delete(collectionRef.doc(id));
            });
            try {
                const details = `Deleted item group along with all ${group.logs.length} inventory logs.`;
                await logInventoryActivity('group-deleted', group.name, group.sku, details);
                
                await batch.commit();
            } catch (error) {
                console.error("Error batch deleting logs:", error);
                alert("Failed to delete item group.");
            }
        }
    };

    const handleCancel = () => {
        setShowForm(false);
        setEditingItem(null);
        setFormData(initialFormState);
        setIsExistingSku(false);
    };
    
    const handleClearFilters = () => {
        setSearchTerm('');
        setSelectedCategory('All');
        setSelectedWarehouse('All');
        setSelectedDate('');
    };
    
    const filtersApplied = searchTerm || selectedCategory !== 'All' || selectedWarehouse !== 'All' || selectedDate;

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 1 * 1024 * 1024) { // 1MB limit
                alert("Image size should not exceed 1MB.");
                e.target.value = '';
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData(prev => ({ ...prev, image: reader.result as string }));
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleSkuChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const sku = e.target.value;
        setFormData({...formData, sku: sku});
        
        if (editingItem) return;

        const existingGroup = initialGroupedInventory.find(g => g.sku.toLowerCase() === sku.toLowerCase());
        if (existingGroup) {
            setFormData(prev => ({
                ...prev,
                name: existingGroup.name,
                category: existingGroup.category,
                image: existingGroup.image,
            }));
            setIsExistingSku(true);
        } else {
            setIsExistingSku(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const dataToSave = {
                ...formData,
                productionPieces: formData.productionPieces ?? null,
                productionKg: formData.productionKg ?? null,
                salesPieces: formData.salesPieces ?? null,
                salesKg: formData.salesKg ?? null,
            };

            if (editingItem) {
                // Log edit activity
                const changes = [];
                const original = editingItem;
                const updated = formData;
                const fieldsToCompare: Array<{ key: keyof Omit<InventoryItem, 'id' | 'image' | 'name' | 'category' | 'sku'>, name: string }> = [
                    { key: 'dateOfProduction', name: 'Date' },
                    { key: 'warehouseAllocation', name: 'Warehouse' },
                    { key: 'productionPieces', name: 'Production (pcs)' },
                    { key: 'productionKg', name: 'Production (kg)' },
                    { key: 'salesPieces', name: 'Sales (pcs)' },
                    { key: 'salesKg', name: 'Sales (kg)' },
                ];

                for (const field of fieldsToCompare) {
                    const originalValue = original[field.key] ?? '';
                    const updatedValue = updated[field.key] ?? '';
                    if (originalValue !== updatedValue) {
                        changes.push(`changed ${field.name} from '${originalValue || 0}' to '${updatedValue || 0}'`);
                    }
                }
                
                if (changes.length > 0) {
                    const details = `Edited log entry. Changes: ${changes.join(', ')}.`;
                    await logInventoryActivity('edited', updated.name, updated.sku, details);
                }
                await db.collection('users').doc(user.uid).collection('inventory').doc(editingItem.id).update(dataToSave);
            } else {
                 // Log create activity
                const { productionPieces, productionKg, salesPieces, salesKg, warehouseAllocation } = formData;
                const isProduction = (productionPieces || 0) > 0 || (productionKg || 0) > 0;
                const type = isProduction ? 'production' : 'sale';
                const quantityText = [
                    (productionPieces || salesPieces) ? `${productionPieces || salesPieces} pcs` : '',
                    (productionKg || salesKg) ? `${productionKg || salesKg} kg` : '',
                ].filter(Boolean).join(' / ');
                const details = `Logged ${type} of ${quantityText} for warehouse ${warehouseAllocation}.`;
                await logInventoryActivity('created', formData.name, formData.sku, details);
                
                await db.collection('users').doc(user.uid).collection('inventory').add(dataToSave);
            }
            handleCancel();
        } catch (error) {
            console.error("Error saving item:", error);
            alert("Failed to save item. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const getStockLevelColor = (remaining: number, total: number) => {
        if (total <= 0) return 'text-gray-600';
        if (remaining <= 0) return 'text-red-600';
        if (remaining <= total * 0.1) return 'text-yellow-600';
        return 'text-green-600';
    };

    const uniqueSkus = useMemo(() => [...new Set(inventory.map(i => i.sku))], [inventory]);
    const uniqueCategoriesForDatalist = useMemo(() => [...new Set(inventory.map(i => i.category))], [inventory]);
    const uniqueWarehousesForDatalist = useMemo(() => [...new Set(inventory.map(i => i.warehouseAllocation))], [inventory]);

    return (
        <div className="space-y-8 animate-fadeInUp">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                 <div>
                    <h2 className="text-3xl font-bold text-dark-text font-poppins">Inventory</h2>
                    <p className="text-gray-500 mt-1">Track and manage your product stock grouped by SKU.</p>
                </div>
                <button onClick={showForm ? handleCancel : handleAddNewClick} className="btn-primary text-white font-semibold py-3 px-5 rounded-lg flex items-center justify-center sm:justify-start space-x-2 shadow-lg shadow-blue-500/20 hover:shadow-xl hover:shadow-blue-500/30 transition-shadow">
                    <PlusCircleIcon className="h-6 w-6" />
                    <span>{showForm ? 'Cancel' : 'Add Production Entry'}</span>
                </button>
            </div>
            
            {!showForm && !viewingLogsForSku && (
                <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="relative md:col-span-2 lg:col-span-1">
                            <label htmlFor="search-inventory" className="text-sm font-medium text-gray-text block mb-1">Search Name/SKU</label>
                            <div className="absolute inset-y-0 top-6 left-0 pl-3 flex items-center pointer-events-none">
                                <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                            </div>
                            <input 
                                id="search-inventory"
                                type="text"
                                placeholder="Search..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className="w-full p-2 pl-10 border border-gray-300 rounded-md focus:ring-primary-blue focus:border-primary-blue transition"
                            />
                        </div>
                        <div>
                            <label htmlFor="category-filter" className="text-sm font-medium text-gray-text block mb-1">Category</label>
                            <select
                                id="category-filter"
                                value={selectedCategory}
                                onChange={e => setSelectedCategory(e.target.value)}
                                className="w-full p-2 border border-gray-300 rounded-md focus:ring-primary-blue focus:border-primary-blue transition"
                            >
                                {categories.map(cat => <option key={cat} value={cat}>{cat === 'All' ? 'All Categories' : cat}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="warehouse-filter" className="text-sm font-medium text-gray-text block mb-1">Warehouse</label>
                            <select
                                id="warehouse-filter"
                                value={selectedWarehouse}
                                onChange={e => setSelectedWarehouse(e.target.value)}
                                className="w-full p-2 border border-gray-300 rounded-md focus:ring-primary-blue focus:border-primary-blue transition"
                            >
                               {warehouses.map(w => <option key={w} value={w}>{w === 'All' ? 'All Warehouses' : w}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="date-filter" className="text-sm font-medium text-gray-text block mb-1">Production Date</label>
                            <input
                                id="date-filter"
                                type="date"
                                value={selectedDate}
                                onChange={e => setSelectedDate(e.target.value)}
                                className="w-full p-2 border border-gray-300 rounded-md focus:ring-primary-blue focus:border-primary-blue transition"
                            />
                        </div>
                    </div>
                    {filtersApplied && (
                        <div className="flex justify-end pt-2">
                            <button 
                                onClick={handleClearFilters}
                                className="text-sm font-semibold text-primary-blue hover:underline"
                            >
                                Clear All Filters
                            </button>
                        </div>
                    )}
                </div>
            )}

            {showForm && (
                <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100">
                    <datalist id="inventory-skus">
                        {uniqueSkus.map(sku => <option key={sku} value={sku} />)}
                    </datalist>
                    <datalist id="inventory-categories">
                        {uniqueCategoriesForDatalist.map(cat => <option key={cat} value={cat} />)}
                    </datalist>
                    <datalist id="inventory-warehouses">
                        {uniqueWarehousesForDatalist.map(w => <option key={w} value={w} />)}
                    </datalist>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <h3 className="text-2xl font-bold text-dark-text mb-6 font-poppins">{editingItem ? 'Edit Log Entry' : 'New Production Entry'}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-text mb-1">SKU (Stock Keeping Unit)</label>
                                <input list="inventory-skus" type="text" placeholder="e.g. WM-102" value={formData.sku} onChange={handleSkuChange} required className="w-full p-2 border border-gray-300 rounded-md" readOnly={!!editingItem}/>
                            </div>
                             <div>
                                <label className="block text-sm font-medium text-gray-text mb-1">Item Name</label>
                                <input type="text" placeholder="e.g. Wireless Mouse" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required className="w-full p-2 border border-gray-300 rounded-md" readOnly={isExistingSku && !editingItem}/>
                            </div>
                             <div>
                                <label className="block text-sm font-medium text-gray-text mb-1">Category</label>
                                <input list="inventory-categories" type="text" placeholder="e.g. Electronics" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} required className="w-full p-2 border border-gray-300 rounded-md" readOnly={isExistingSku && !editingItem}/>
                            </div>
                             <div>
                                <label className="block text-sm font-medium text-gray-text mb-1">Date</label>
                                <input type="date" value={formData.dateOfProduction} onChange={e => setFormData({...formData, dateOfProduction: e.target.value})} required className="w-full p-2 border border-gray-300 rounded-md"/>
                            </div>
                             <div className="lg:col-span-2">
                                <label className="block text-sm font-medium text-gray-text mb-1">Warehouse Allocation</label>
                                <input list="inventory-warehouses" type="text" placeholder="e.g. Warehouse A, Shelf 3" value={formData.warehouseAllocation} onChange={e => setFormData({...formData, warehouseAllocation: e.target.value})} required className="w-full p-2 border border-gray-300 rounded-md"/>
                            </div>
                            
                            <fieldset className="md:col-span-3 lg:col-span-3 border p-4 rounded-md">
                                <legend className="text-sm font-medium text-gray-text px-2">Log Entry Type</legend>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-medium text-gray-500 mb-1">Production (Pieces / Units)</label>
                                        <input type="number" placeholder="0" value={formData.productionPieces ?? ''} min="0" onChange={e => { const val = parseInt(e.target.value, 10); setFormData({...formData, productionPieces: isNaN(val) ? undefined : val }); }} className="w-full p-2 border border-gray-300 rounded-md"/>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-gray-500 mb-1">Production (Kg)</label>
                                        <input type="number" placeholder="0.00" value={formData.productionKg ?? ''} min="0" step="0.01" onChange={e => { const val = parseFloat(e.target.value); setFormData({...formData, productionKg: isNaN(val) ? undefined : val }); }} className="w-full p-2 border border-gray-300 rounded-md"/>
                                    </div>
                                     <div>
                                        <label className="block text-xs font-medium text-gray-500 mb-1">Sales (Pieces / Units)</label>
                                        <input type="number" placeholder="0" value={formData.salesPieces ?? ''} min="0" onChange={e => { const val = parseInt(e.target.value, 10); setFormData({...formData, salesPieces: isNaN(val) ? undefined : val }); }} className="w-full p-2 border border-gray-300 rounded-md"/>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-gray-500 mb-1">Sales (Kg)</label>
                                        <input type="number" placeholder="0.00" value={formData.salesKg ?? ''} min="0" step="0.01" onChange={e => { const val = parseFloat(e.target.value); setFormData({...formData, salesKg: isNaN(val) ? undefined : val }); }} className="w-full p-2 border border-gray-300 rounded-md"/>
                                    </div>
                                </div>
                            </fieldset>
                            
                            <div className="lg:col-span-3">
                                <label className="block text-sm font-medium text-gray-text mb-1">Item Image (Optional)</label>
                                <div className="mt-1 flex items-center space-x-4 p-4 border-2 border-dashed rounded-md">
                                    {formData.image ? (
                                        <img src={formData.image} alt="Item preview" className="h-20 w-20 object-cover rounded-md" />
                                    ) : (
                                        <div className="h-20 w-20 bg-gray-100 rounded-md flex items-center justify-center">
                                            <PhotoIcon className="h-10 w-10 text-gray-400" />
                                        </div>
                                    )}
                                    <div className="flex-grow">
                                        <input type="file" accept="image/png, image/jpeg" onChange={handleImageUpload} className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-primary-blue hover:file:bg-blue-100" disabled={isExistingSku && !editingItem}/>
                                        <p className="text-xs text-gray-500 mt-1">PNG, JPG up to 1MB. {isExistingSku && !editingItem && "Image is locked for existing SKUs."}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="pt-4 flex justify-end">
                            <button type="submit" disabled={loading} className="btn-primary text-white font-semibold py-2 px-6 rounded-lg flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed">
                                 {loading ? 'Saving...' : editingItem ? 'Save Changes' : 'Add Entry'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
            
            {!showForm && !viewingLogsForSku && (
                <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {filteredInventory.map(group => (
                        <div key={group.sku} className="bg-white rounded-xl shadow-sm border border-gray-100 card-hover-effect flex flex-col overflow-hidden">
                            <div className="h-40 bg-gray-100 flex items-center justify-center cursor-pointer" onClick={() => group.image && setSelectedImage(group.image)}>
                                {group.image ? (
                                    <img src={group.image} alt={group.name} className="h-full w-full object-cover"/>
                                ) : (
                                    <PhotoIcon className="h-16 w-16 text-gray-300"/>
                                )}
                            </div>
                            <div className="p-4 flex flex-col flex-grow">
                                <div className="flex-grow">
                                    <p className="text-sm text-gray-500">{group.category}</p>
                                    <h4 className="text-lg font-bold text-dark-text font-poppins truncate">{group.name}</h4>
                                    <p className="text-xs text-gray-400 font-mono">SKU: {group.sku}</p>
                                    
                                    <div className="mt-3 bg-gray-50 p-3 rounded-md space-y-2 text-sm">
                                        <div className="flex justify-between items-center font-bold">
                                            <span className="text-gray-700">Remaining Pieces:</span>
                                            <span className={getStockLevelColor(group.remainingPieces, group.totalProductionPieces)}>
                                                {group.remainingPieces}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center font-bold">
                                            <span className="text-gray-700">Remaining Kg:</span>
                                            <span className={getStockLevelColor(group.remainingKg, group.totalProductionKg)}>
                                                {group.remainingKg.toFixed(2)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="mt-4 pt-3 border-t border-gray-200/80 flex items-center justify-between">
                                    <button onClick={() => setViewingLogsForSku(group.sku)} className="flex items-center space-x-2 text-sm font-semibold text-primary-blue hover:underline">
                                        <ClipboardDocumentListIcon className="h-5 w-5"/>
                                        <span>View Audit Log ({group.logs.length})</span>
                                    </button>
                                    <div>
                                        <button onClick={() => handleDeleteGroup(group)} className="p-2 rounded-full text-gray-400 hover:text-red-500 hover:bg-gray-100" title="Delete item and all logs"><TrashIcon className="h-5 w-5"/></button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {filteredInventory.length === 0 && (
                    <div className="text-center py-16 px-6 bg-white rounded-2xl border border-dashed">
                        <CubeIcon className="mx-auto h-16 w-16 text-gray-300"/>
                        <h3 className="mt-4 text-lg font-semibold text-dark-text">No inventory items found</h3>
                        {inventory.length > 0 ? (
                            <p className="mt-2 text-gray-500">Try adjusting your search or filters.</p>
                        ): (
                            <p className="mt-2 text-gray-500">Get started by adding your first production entry.</p>
                        )}
                    </div>
                )}
                </>
            )}

            {viewingLogsFor && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fadeInUp" onClick={() => setViewingLogsForSku(null)}>
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-7xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                        <div className="p-4 border-b flex justify-between items-center flex-shrink-0">
                            <h3 className="text-2xl font-bold text-dark-text">Audit Log: {viewingLogsFor.name} <span className="font-mono text-sm text-gray-500">({viewingLogsFor.sku})</span></h3>
                        </div>
                        
                        <div className="p-4 bg-gray-50 border-b grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <p className="text-sm text-gray-500 font-medium">Total Production</p>
                                <p className="text-lg font-bold text-green-600">{viewingLogsFor.totalProductionPieces} pcs / {viewingLogsFor.totalProductionKg.toFixed(2)} kg</p>
                            </div>
                             <div>
                                <p className="text-sm text-gray-500 font-medium">Total Sales</p>
                                <p className="text-lg font-bold text-red-600">{viewingLogsFor.totalSalesPieces} pcs / {viewingLogsFor.totalSalesKg.toFixed(2)} kg</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500 font-medium">Current Stock</p>
                                <p className="text-lg font-bold text-primary-blue">{viewingLogsFor.remainingPieces} pcs / {viewingLogsFor.remainingKg.toFixed(2)} kg</p>
                            </div>
                        </div>

                        <div className="overflow-y-auto flex-grow">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-100 text-slate-600 uppercase text-xs font-semibold sticky top-0">
                                    <tr>
                                        <th className="p-3 text-left cursor-pointer hover:bg-slate-200 transition-colors" onClick={() => requestSort('dateOfProduction')}>
                                            <div className="flex items-center">Date {getSortIndicator('dateOfProduction')}</div>
                                        </th>
                                        <th className="p-3 text-left cursor-pointer hover:bg-slate-200 transition-colors" onClick={() => requestSort('warehouseAllocation')}>
                                            <div className="flex items-center">Warehouse {getSortIndicator('warehouseAllocation')}</div>
                                        </th>
                                        <th className="p-3 text-right cursor-pointer hover:bg-slate-200 transition-colors" onClick={() => requestSort('productionPieces')}>
                                            <div className="flex items-center justify-end">Prod. Pieces {getSortIndicator('productionPieces')}</div>
                                        </th>
                                        <th className="p-3 text-right cursor-pointer hover:bg-slate-200 transition-colors" onClick={() => requestSort('productionKg')}>
                                            <div className="flex items-center justify-end">Prod. Kg {getSortIndicator('productionKg')}</div>
                                        </th>
                                        <th className="p-3 text-right cursor-pointer hover:bg-slate-200 transition-colors" onClick={() => requestSort('salesPieces')}>
                                            <div className="flex items-center justify-end">Sales Pieces {getSortIndicator('salesPieces')}</div>
                                        </th>
                                        <th className="p-3 text-right cursor-pointer hover:bg-slate-200 transition-colors" onClick={() => requestSort('salesKg')}>
                                            <div className="flex items-center justify-end">Sales Kg {getSortIndicator('salesKg')}</div>
                                        </th>
                                        <th className="p-3 text-center">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200/80">
                                    {sortedLogs.map(log => (
                                        <tr key={log.id} className="hover:bg-gray-50">
                                            <td className="p-3 font-medium text-gray-700 whitespace-nowrap">{new Date(`${log.dateOfProduction}T00:00:00`).toLocaleDateString('en-GB')}</td>
                                            <td className="p-3 text-gray-600">{log.warehouseAllocation}</td>
                                            <td className="p-3 text-right text-green-600 font-medium">{log.productionPieces || '-'}</td>
                                            <td className="p-3 text-right text-green-600 font-medium">{log.productionKg ? log.productionKg.toFixed(2) : '-'}</td>
                                            <td className="p-3 text-right text-red-600 font-medium">{log.salesPieces || '-'}</td>
                                            <td className="p-3 text-right text-red-600 font-medium">{log.salesKg ? log.salesKg.toFixed(2) : '-'}</td>
                                            <td className="p-3 text-center">
                                                <button onClick={() => handleEditClick(log)} className="p-1 rounded-full text-gray-400 hover:text-primary-blue" aria-label="Edit log entry"><PencilIcon className="h-4 w-4"/></button>
                                                <button onClick={() => handleDeleteLogEntry(log.id)} className="p-1 rounded-full text-gray-400 hover:text-red-500" aria-label="Delete log entry"><TrashIcon className="h-4 w-4"/></button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="p-4 border-t flex justify-end flex-shrink-0">
                            <button
                                onClick={() => setViewingLogsForSku(null)}
                                className="bg-gray-200 text-gray-800 font-semibold py-2 px-4 rounded-lg flex items-center space-x-2 hover:bg-gray-300 transition-colors"
                            >
                                <ChevronLeftIcon className="h-5 w-5" />
                                <span>Back to Inventory</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {selectedImage && (
                <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setSelectedImage(null)}>
                    <div className="relative bg-white rounded-lg shadow-2xl p-2 max-w-3xl max-h-[90vh] w-full" onClick={(e) => e.stopPropagation()}>
                        <img src={selectedImage} alt="Inventory item" className="w-full h-full object-contain rounded" />
                        <button onClick={() => setSelectedImage(null)} className="absolute top-3 right-3 bg-white/70 p-1.5 rounded-full text-gray-800 hover:bg-white" aria-label="Close image viewer">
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
                    <h3 id="activity-log-title" className="text-xl font-bold text-dark-text">Inventory Activity Log</h3>
                    <button onClick={() => setIsActivityLogOpen(false)} className="p-2 text-gray-500 hover:text-dark-text rounded-full hover:bg-gray-100" aria-label="Close activity log">
                         <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                <div className="flex-grow overflow-y-auto p-4">
                    <ul className="space-y-4">
                        {inventoryActivity.length > 0 ? inventoryActivity.map((event) => (
                            <li key={event.id} className="flex space-x-3">
                                <div className="flex-shrink-0 bg-gray-100 rounded-full h-8 w-8 flex items-center justify-center ring-4 ring-white">
                                    {renderActivityIcon(event.type)}
                                </div>
                                <div className="flex-1">
                                    {renderActivityText(event)}
                                    <p className="text-xs text-gray-400 mt-0.5">{formatRelativeTime(event.date)}</p>
                                </div>
                            </li>
                        )) : (
                            <div className="text-center py-10 text-gray-500">
                                <p>No inventory activity yet.</p>
                            </div>
                        )}
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default Inventory;