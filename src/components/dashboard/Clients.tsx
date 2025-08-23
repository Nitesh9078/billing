import React, { useState, useRef, useMemo, useEffect } from 'react';
import type { Client } from '../../types';
import { UserIcon, EmailIcon, PhoneIcon, HomeIcon, PlusCircleIcon, HashIcon, PencilIcon, ArrowUpTrayIcon, DocumentDuplicateIcon, TrashIcon, ClipboardDocumentListIcon } from '../icons';
import firebase, { db } from '../../firebase';

interface ClientsProps {
    user: firebase.User;
    clients: Client[];
}

const initialFormState: Omit<Client, 'id' | 'createdAt'> = { name: '', email: '', phone: '', address: '', gstin: '', companyLogo: '', legalDocument: undefined };

const Clients: React.FC<ClientsProps> = ({ user, clients }) => {
    const [formData, setFormData] = useState<Omit<Client, 'id' | 'createdAt'>>(initialFormState);
    const [editingClient, setEditingClient] = useState<Client | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(false);
    const legalDocInputRef = useRef<HTMLInputElement>(null);
    
    const [searchTerm, setSearchTerm] = useState('');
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

    const sortedClients = useMemo(() => {
        return [...clients]
            .sort((a, b) => (b.createdAt?.toDate?.() || 0) - (a.createdAt?.toDate?.() || 0));
    }, [clients]);

    const filteredClients = useMemo(() => {
        return sortedClients.filter(client => {
            const searchLower = searchTerm.toLowerCase();
            return searchLower === '' ||
                client.name.toLowerCase().includes(searchLower) ||
                client.email.toLowerCase().includes(searchLower) ||
                client.phone.toLowerCase().includes(searchLower);
        });
    }, [sortedClients, searchTerm]);

    const activityLog = useMemo(() => {
        return sortedClients.map(client => ({
            type: 'added',
            date: client.createdAt?.toDate?.() || null,
            clientName: client.name,
        }));
    }, [sortedClients]);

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
        setEditingClient(null);
        setFormData(initialFormState);
        setShowForm(true);
    };

    const handleEditClick = (client: Client) => {
        setEditingClient(client);
        setFormData({
            name: client.name,
            email: client.email,
            phone: client.phone,
            address: client.address,
            gstin: client.gstin,
            companyLogo: client.companyLogo,
            legalDocument: client.legalDocument,
        });
        setShowForm(true);
    };

    const handleCancel = () => {
        setShowForm(false);
        setEditingClient(null);
        setFormData(initialFormState);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!editingClient && !formData.legalDocument) {
            alert("Please upload the company's registration or legal document. This is mandatory for new clients.");
            return;
        }

        setLoading(true);
        try {
            if (editingClient) {
                const updatePayload = { ...formData };
                if (updatePayload.legalDocument === undefined) {
                    (updatePayload as any).legalDocument = firebase.firestore.FieldValue.delete();
                }
                await db.collection('users').doc(user.uid).collection('clients').doc(editingClient.id).update(updatePayload);
            } else {
                await db.collection('users').doc(user.uid).collection('clients').add({
                    ...formData,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            }
            handleCancel();
        } catch (error) {
            console.error("Error saving client: ", error);
        } finally {
            setLoading(false);
        }
    };

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData(prev => ({ ...prev, companyLogo: reader.result as string }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleLegalDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) { // 2MB limit
                alert("File size cannot exceed 2MB.");
                e.target.value = '';
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData(prev => ({ 
                    ...prev, 
                    legalDocument: {
                        name: file.name,
                        data: reader.result as string,
                        type: file.type,
                    }
                }));
            };
            reader.readAsDataURL(file);
        }
    };
    
    const removeLegalDoc = () => {
        setFormData(prev => ({...prev, legalDocument: undefined}));
        if(legalDocInputRef.current) {
            legalDocInputRef.current.value = "";
        }
    };

    return (
        <div className="space-y-8 animate-fadeInUp">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold text-dark-text font-poppins">Clients</h2>
                <button onClick={showForm ? handleCancel : handleAddNewClick} className="btn-primary text-white font-semibold py-3 px-5 rounded-lg flex items-center space-x-2">
                    <PlusCircleIcon className="h-6 w-6" />
                    <span>{showForm ? 'Cancel' : 'Add New Client'}</span>
                </button>
            </div>

            {showForm && (
                <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <h3 className="text-2xl font-bold text-dark-text mb-6 font-poppins">{editingClient ? 'Edit Client Details' : 'New Client Details'}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                             <div>
                                <label className="block text-sm font-medium text-gray-text mb-1">Full Name</label>
                                <div className="relative">
                                    <UserIcon className="h-5 w-5 text-gray-400 absolute top-1/2 left-3 -translate-y-1/2"/>
                                    <input type="text" placeholder="e.g. Rohan Sharma" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:ring-primary-blue focus:border-primary-blue"/>
                                </div>
                            </div>
                             <div>
                                <label className="block text-sm font-medium text-gray-text mb-1">Email Address</label>
                                <div className="relative">
                                    <EmailIcon className="h-5 w-5 text-gray-400 absolute top-1/2 left-3 -translate-y-1/2"/>
                                    <input type="email" placeholder="e.g. rohan@example.com" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md"/>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-text mb-1">Phone Number</label>
                                <div className="relative">
                                    <PhoneIcon className="h-5 w-5 text-gray-400 absolute top-1/2 left-3 -translate-y-1/2"/>
                                    <input type="tel" placeholder="e.g. 9876543210" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} required className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md"/>
                                </div>
                            </div>
                             <div>
                                <label className="block text-sm font-medium text-gray-text mb-1">Address</label>
                                <div className="relative">
                                    <HomeIcon className="h-5 w-5 text-gray-400 absolute top-1/2 left-3 -translate-y-1/2"/>
                                    <input type="text" placeholder="e.g. 123, Main Street, Mumbai" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} required className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md"/>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-text mb-1">GSTIN (Optional)</label>
                                <div className="relative">
                                    <HashIcon className="h-5 w-5 text-gray-400 absolute top-1/2 left-3 -translate-y-1/2"/>
                                    <input type="text" placeholder="e.g. 29ABCDE1234F1Z5" value={formData.gstin || ''} onChange={e => setFormData({...formData, gstin: e.target.value})} className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md"/>
                                </div>
                            </div>
                             <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-text mb-1">Company Logo (Optional)</label>
                                <div className="mt-1 flex items-center space-x-4">
                                    <span className="inline-block h-12 w-12 rounded-full overflow-hidden bg-gray-100 border">
                                        {formData.companyLogo ? 
                                            <img src={formData.companyLogo} alt="Company logo preview" className="h-full w-full object-cover" /> :
                                            <UserIcon className="h-full w-full text-gray-300 p-2" />
                                        }
                                    </span>
                                    <input type="file" accept="image/png, image/jpeg" onChange={handleLogoUpload} className="w-full text-sm text-gray-500 file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-primary-blue hover:file:bg-blue-100"/>
                                </div>
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-text mb-1">
                                    Company Registration/Legal Document { !editingClient && <span className="text-red-500">*</span> }
                                </label>
                                {formData.legalDocument ? (
                                    <div className="flex items-center justify-between p-2 rounded-md bg-gray-50 border">
                                        <div className="flex items-center space-x-3">
                                            <DocumentDuplicateIcon className="h-6 w-6 text-gray-500" />
                                            <span className="text-sm font-medium text-dark-text truncate">{formData.legalDocument.name}</span>
                                        </div>
                                        <button type="button" onClick={removeLegalDoc} className="p-1 text-red-500 hover:text-red-700 rounded-full hover:bg-red-100">
                                            <TrashIcon className="h-5 w-5" />
                                        </button>
                                    </div>
                                ) : (
                                    <div 
                                        onClick={() => legalDocInputRef.current?.click()}
                                        className="mt-1 flex justify-center px-6 py-4 border-2 border-gray-300 border-dashed rounded-md cursor-pointer hover:border-primary-blue"
                                    >
                                        <div className="space-y-1 text-center">
                                            <ArrowUpTrayIcon className="mx-auto h-8 w-8 text-gray-400" />
                                            <div className="flex text-sm text-gray-600">
                                                <p className="pl-1">Upload a file</p>
                                            </div>
                                            <p className="text-xs text-gray-500">PDF, PNG, JPG up to 2MB</p>
                                        </div>
                                        <input 
                                            ref={legalDocInputRef}
                                            type="file" 
                                            onChange={handleLegalDocUpload}
                                            accept=".pdf,.png,.jpg,.jpeg"
                                            className="hidden" 
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="pt-4 flex justify-end">
                            <button type="submit" disabled={loading} className="btn-primary text-white font-semibold py-2 px-6 rounded-lg flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed">
                                {loading ? (
                                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                ) : editingClient ? 'Save Changes' : 'Add Client'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
            
            {!showForm && (
                <>
                    <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <label htmlFor="search-clients" className="text-sm font-medium text-gray-text block mb-1">Search by Name, Email, or Phone</label>
                        <input
                            id="search-clients"
                            type="text"
                            placeholder="Start typing to search..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-md focus:ring-primary-blue focus:border-primary-blue transition"
                        />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredClients.map(client => (
                            <div key={client.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 card-hover-effect relative group flex flex-col">
                                <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => handleEditClick(client)} className="p-2 rounded-full bg-gray-100 hover:bg-blue-100 text-gray-500 hover:text-primary-blue" aria-label="Edit Client">
                                        <PencilIcon className="h-5 w-5" />
                                    </button>
                                </div>
                                <div className="flex-grow">
                                    <div className="flex items-start justify-between">
                                        <h4 className="text-xl font-bold text-dark-text font-poppins pr-4">{client.name}</h4>
                                        {client.companyLogo && <img src={client.companyLogo} alt={client.name} className="h-10 w-10 object-contain rounded-full border flex-shrink-0" />}
                                    </div>
                                    <p className="text-gray-text mt-2 flex items-center space-x-2"><EmailIcon className="h-4 w-4"/><span>{client.email}</span></p>
                                    <p className="text-gray-text mt-1 flex items-center space-x-2"><PhoneIcon className="h-4 w-4"/><span>{client.phone}</span></p>
                                    <p className="text-gray-text mt-1 flex items-center space-x-2"><HomeIcon className="h-4 w-4"/><span>{client.address}</span></p>
                                    {client.gstin && (
                                        <p className="text-gray-text mt-1 flex items-center space-x-2"><HashIcon className="h-4 w-4"/><span>{client.gstin}</span></p>
                                    )}
                                </div>
                                {client.legalDocument && (
                                    <a
                                        href={client.legalDocument.data}
                                        download={client.legalDocument.name}
                                        onClick={(e) => e.stopPropagation()}
                                        className="text-gray-text mt-4 pt-3 border-t flex items-center space-x-2 text-sm font-medium hover:text-primary-blue transition-colors"
                                    >
                                        <DocumentDuplicateIcon className="h-5 w-5"/>
                                        <span>View Registration Doc</span>
                                    </a>
                                )}
                            </div>
                        ))}
                    </div>
                    {filteredClients.length === 0 && (
                        <div className="text-center py-12 bg-white rounded-2xl border border-dashed">
                            <h3 className="text-xl font-semibold text-dark-text">No clients found.</h3>
                            <p className="text-gray-text mt-2">{clients.length > 0 ? "Try adjusting your search term." : "Add your first client to get started!"}</p>
                        </div>
                    )}
                </>
            )}

            <button
                onClick={() => setIsActivityLogOpen(true)}
                className="fixed top-1/2 right-0 transform -translate-y-1/2 bg-white text-dark-text p-3 rounded-l-full shadow-lg border-t border-l border-b border-gray-200 z-30 hover:bg-gray-50 transition-colors"
                title="Activity Log"
                aria-label="Open activity log"
            >
                <ClipboardDocumentListIcon className="h-6 w-6 text-primary-blue" />
            </button>
            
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
            >
                <div className="p-4 border-b flex justify-between items-center flex-shrink-0">
                    <h3 className="text-xl font-bold text-dark-text">Client Activity</h3>
                    <button onClick={() => setIsActivityLogOpen(false)} className="p-2 text-gray-500 hover:text-dark-text rounded-full hover:bg-gray-100" aria-label="Close activity log">
                         <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                <div className="flex-grow overflow-y-auto p-4">
                    <ul className="space-y-4">
                        {activityLog.map((event, index) => (
                            <li key={index} className="flex space-x-3">
                                <div className="flex-shrink-0 bg-gray-100 rounded-full h-8 w-8 flex items-center justify-center ring-4 ring-white">
                                    <UserIcon className="h-5 w-5 text-blue-500" />
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm text-gray-600">Client <span className="font-semibold text-dark-text">{event.clientName}</span> was added.</p>
                                    <p className="text-xs text-gray-400 mt-0.5">{formatRelativeTime(event.date)}</p>
                                </div>
                            </li>
                        ))}
                        {activityLog.length === 0 && <p className="text-center text-gray-500 py-10">No client activity yet.</p>}
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default Clients;