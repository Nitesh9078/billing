import React, { useState, useRef, useMemo, useEffect } from 'react';
import type { Invoice, Client, InvoiceItem, InvoiceTemplate, UserProfile, SavedInvoiceItem } from '../../types';
import SignaturePadWrapper, { type SignaturePadRef } from './SignaturePadWrapper';
import { GoogleGenAI, Type } from '@google/genai';
import { PlusIcon, TrashIcon, HashIcon, UserIcon, SparklesIcon } from '../icons';
// @ts-ignore
const { jsPDF } = window.jspdf;

interface CreateInvoicePageProps {
    clients: Client[];
    onSaveInvoice: (invoice: Omit<Invoice, 'id' | 'status'>, id?: string) => void;
    onCancel: () => void;
    templates: InvoiceTemplate[];
    setTemplates: React.Dispatch<React.SetStateAction<InvoiceTemplate[]>>;
    userProfile: UserProfile | null;
    invoiceToEdit?: Invoice | null;
    savedItems: SavedInvoiceItem[];
}

const CreateInvoicePage: React.FC<CreateInvoicePageProps> = ({ clients, onSaveInvoice, onCancel, templates, setTemplates, userProfile, invoiceToEdit, savedItems }) => {
    const isEditing = !!invoiceToEdit;

    const [newInvoice, setNewInvoice] = useState<Omit<Invoice, 'id' | 'status'>>({
        client: clients[0] || { id: '', name: 'Select a Client', email: '', phone: '', address: '', gstin: '', companyLogo: '', createdAt: null },
        invoiceNumber: `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
        issueDate: new Date().toISOString().split('T')[0],
        dueDate: new Date(new Date().setDate(new Date().getDate() + 15)).toISOString().split('T')[0],
        items: [{ description: '', quantity: 1, unit: 'pcs', price: 0 }],
        notes: '',
        signature: '',
        taxRate: 18,
        termsAndConditions: 'Thank you for your business. Please make payments to the provided account within 15 days.',
        templateId: 'default',
    });
    
    const [fromCompany, setFromCompany] = useState({
        name: 'Your Company LLC',
        address: '123 Business Rd, Suite 100\nBusiness City, 54321',
        email: 'contact@yourcompany.com',
        phone: '(123) 456-7890',
        gstin: '',
    });

    const [isSignatureModalOpen, setIsSignatureModalOpen] = useState(false);
    const [aiPrompt, setAiPrompt] = useState('');
    const [aiSuggestions, setAiSuggestions] = useState<Omit<InvoiceItem, 'unit'>[]>([]);
    const [isGenerating, setIsGenerating] = useState(false);
    const [aiError, setAiError] = useState<string | null>(null);

    useEffect(() => {
        if (userProfile) {
            setFromCompany({
                name: userProfile.displayName || `${userProfile.firstName} ${userProfile.lastName}`,
                address: userProfile.address || '',
                email: userProfile.email || '',
                phone: userProfile.phone || '',
                gstin: userProfile.gstin || '',
            });
            if (!isEditing) { // Only apply profile signature if creating a new invoice
                setNewInvoice(prev => ({...prev, signature: userProfile.signature || ''}));
            }
        }
    }, [userProfile, isEditing]);

    useEffect(() => {
        if (isEditing && invoiceToEdit) {
            setNewInvoice({
                client: invoiceToEdit.client,
                invoiceNumber: invoiceToEdit.invoiceNumber,
                issueDate: invoiceToEdit.issueDate,
                dueDate: invoiceToEdit.dueDate,
                items: invoiceToEdit.items.map(item => ({...item, unit: item.unit || 'pcs'})),
                notes: invoiceToEdit.notes,
                signature: invoiceToEdit.signature,
                taxRate: invoiceToEdit.taxRate,
                termsAndConditions: invoiceToEdit.termsAndConditions,
                templateId: invoiceToEdit.templateId,
            });
        }
    }, [invoiceToEdit, isEditing]);

    const sigPadRef = useRef<SignaturePadRef>(null);
    const invoicePreviewRef = useRef<HTMLDivElement>(null);
    const templateUploadRef = useRef<HTMLInputElement>(null);

    const handleAddItem = () => {
        if (newInvoice.items.length >= 10) return;
        setNewInvoice(prev => ({ ...prev, items: [...prev.items, { description: '', quantity: 1, unit: 'pcs', price: 0 }] }));
    };

    const handleRemoveItem = (index: number) => {
        setNewInvoice(prev => ({...prev, items: prev.items.filter((_, i) => i !== index)}));
    };

    const handleItemChange = (index: number, field: keyof InvoiceItem, value: string | number) => {
        const updatedItems = [...newInvoice.items];
        const currentItem = { ...updatedItems[index] };

        if (field === 'description' || field === 'unit') {
            // @ts-ignore
            currentItem[field] = String(value);
        } else { // quantity or price
            const numValue = parseFloat(String(value));
            if (field === 'quantity') {
                currentItem.quantity = isNaN(numValue) || numValue < 0 ? 0 : numValue;
            } else if (field === 'price') {
                currentItem.price = isNaN(numValue) || numValue < 0 ? 0 : numValue;
            }
        }
    
        updatedItems[index] = currentItem;
        setNewInvoice(prev => ({ ...prev, items: updatedItems }));
    };
    
    const subtotal = useMemo(() => newInvoice.items.reduce((acc, item) => acc + (item.quantity * item.price), 0), [newInvoice.items]);
    const taxAmount = useMemo(() => subtotal * (newInvoice.taxRate / 100), [subtotal, newInvoice.taxRate]);
    const total = useMemo(() => subtotal + taxAmount, [subtotal, taxAmount]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isEditing) {
            onSaveInvoice(newInvoice, invoiceToEdit.id);
        } else {
            onSaveInvoice(newInvoice);
        }
    };

    const handleTemplateUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const name = prompt("Enter a name for this template:", file.name.replace(/\.[^/.]+$/, ""));
            if (name) {
                const reader = new FileReader();
                reader.onloadend = () => {
                    const newTemplate: InvoiceTemplate = {
                        id: `template-${Date.now()}`,
                        name,
                        background: reader.result as string,
                    };
                    setTemplates(prev => [...prev, newTemplate]);
                    setNewInvoice(prev => ({ ...prev, templateId: newTemplate.id }));
                };
                reader.readAsDataURL(file);
            }
        }
    };

    const downloadPdf = () => {
        const input = invoicePreviewRef.current;
        if (!input) return;
    
        // @ts-ignore
        html2canvas(input, { scale: 2, useCORS: true }).then((canvas) => {
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            
            const canvasWidth = canvas.width;
            const canvasHeight = canvas.height;
            
            const imgHeightInPdf = canvasHeight * pdfWidth / canvasWidth;
            let heightLeft = imgHeightInPdf;
            let position = 0;
            
            pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeightInPdf, undefined, 'FAST');
            heightLeft -= pdf.internal.pageSize.getHeight();
    
            while (heightLeft > 0) {
                position = position - pdf.internal.pageSize.getHeight();
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeightInPdf, undefined, 'FAST');
                heightLeft -= pdf.internal.pageSize.getHeight();
            }
    
            pdf.save(`invoice-${newInvoice.invoiceNumber || 'new'}.pdf`);
        });
    };
    
    const addSuggestedItem = (suggestion: Omit<InvoiceItem, 'unit'>) => {
        if (newInvoice.items.length >= 10) {
             alert("Cannot add item: You've reached the 10-item limit. For more items, please create a new invoice.");
             return;
        }
        setNewInvoice(prev => {
            const newItems = [...prev.items];
            const emptyItemIndex = newItems.findIndex(item => !item.description && item.price === 0 && item.quantity === 1);
    
            if (emptyItemIndex !== -1) {
                newItems[emptyItemIndex] = { ...suggestion, unit: 'pcs' };
            } else {
                newItems.push({ ...suggestion, unit: 'pcs' });
            }
            return { ...prev, items: newItems };
        });
        setAiSuggestions(prev => prev.filter(s => s.description !== suggestion.description));
    };

    const handleGenerateItems = async () => {
        if (!aiPrompt) return;
        setIsGenerating(true);
        setAiError(null);
        setAiSuggestions([]);

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

            const systemInstruction = `You are an intelligent assistant for an invoicing application. Your primary function is to parse a user's natural language input and extract distinct line items suitable for an invoice.

            **Instructions:**
            1.  Analyze the user's text to identify separate services or products.
            2.  For each item, determine a concise 'description', a 'quantity', and estimate a reasonable 'price' in Indian Rupees (INR).
            3.  If the user mentions a specific price, use that. Otherwise, base your price estimate on standard industry rates for the described service/product in India.
            4.  The 'quantity' should be a number.
            5.  The 'price' should be a number representing the cost per unit quantity.
            6.  Return the response *only* as a JSON array of objects, strictly adhering to the provided schema. Do not include any introductory text, explanations, or markdown formatting.`;

            const responseSchema = {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    description: {
                      type: Type.STRING,
                      description: "The description of the invoice item.",
                    },
                    quantity: {
                      type: Type.NUMBER,
                      description: "The quantity of the item.",
                    },
                    price: {
                      type: Type.NUMBER,
                      description: "The price per unit of the item in INR.",
                    },
                  },
                  required: ["description", "quantity", "price"],
                },
            };

            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: aiPrompt,
                config: {
                    systemInstruction,
                    responseMimeType: "application/json",
                    responseSchema: responseSchema,
                },
            });

            const jsonText = response.text ? response.text.trim() : '';
            if (!jsonText) {
                throw new Error("AI response was empty or invalid.");
            }
            const suggestions = JSON.parse(jsonText);
            setAiSuggestions(suggestions);

        } catch (error) {
            console.error("Error generating items:", error);
            setAiError("Sorry, I couldn't generate items from that description. Please try rephrasing or be more specific.");
        } finally {
            setIsGenerating(false);
        }
    };

    const selectedTemplate = useMemo(() => templates.find(t => t.id === newInvoice.templateId), [templates, newInvoice.templateId]);
    const invoicePreviewStyle: React.CSSProperties = {
        backgroundImage: selectedTemplate ? `url(${selectedTemplate.background})` : 'none',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        minHeight: '1123px', // A4 paper height in pixels at 96 DPI
    };


    return (
        <>
            <datalist id="item-descriptions-list">
                {savedItems.map((item) => (
                    <option key={item.id} value={item.description} />
                ))}
            </datalist>
            <div className="min-h-screen bg-gray-50 font-sans">
                <header className="bg-white shadow-sm sticky top-0 z-20">
                    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
                        <h1 className="text-2xl font-bold text-dark-text font-poppins">{isEditing ? 'Edit Invoice' : 'Create New Invoice'}</h1>
                        <div className="flex items-center space-x-3">
                            <button type="button" onClick={onCancel} className="bg-gray-200 text-gray-800 font-semibold py-2 px-4 rounded-lg hover:bg-gray-300 transition-colors">Cancel</button>
                            <button type="button" onClick={downloadPdf} className="bg-blue-100 text-primary-blue font-semibold py-2 px-4 rounded-lg hover:bg-blue-200 transition-colors">Download PDF</button>
                            <button type="button" onClick={handleSubmit} className="btn-primary text-white font-semibold py-2 px-4 rounded-lg">{isEditing ? 'Update Invoice' : 'Save Invoice'}</button>
                        </div>
                    </div>
                </header>

                <main className="max-w-screen-2xl mx-auto p-4 sm:p-6 lg:p-8">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                        {/* Form Section */}
                        <div className="bg-white p-6 rounded-xl shadow-md border border-gray-200/80 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <FormControl label="Your Company Name">
                                    <input type="text" value={fromCompany.name} onChange={e => setFromCompany(p => ({...p, name: e.target.value}))} className="form-input"/>
                                </FormControl>
                                <FormControl label="Company Email">
                                    <input type="email" value={fromCompany.email} onChange={e => setFromCompany(p => ({...p, email: e.target.value}))} className="form-input"/>
                                </FormControl>
                                <FormControl label="Company Phone">
                                    <input type="tel" value={fromCompany.phone} onChange={e => setFromCompany(p => ({...p, phone: e.target.value}))} className="form-input"/>
                                </FormControl>
                                <FormControl label="Company GSTIN">
                                    <input type="text" value={fromCompany.gstin} onChange={e => setFromCompany(p => ({...p, gstin: e.target.value}))} className="form-input"/>
                                </FormControl>
                                <FormControl label="Company Address" className="md:col-span-2">
                                    <textarea value={fromCompany.address} onChange={e => setFromCompany(p => ({...p, address: e.target.value}))} rows={2} className="form-input"/>
                                </FormControl>
                            </div>

                            <FormSection title="Invoice Details">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <FormControl label="Invoice Number" icon={<HashIcon className="h-5 w-5 text-gray-400" />}>
                                        <input type="text" value={newInvoice.invoiceNumber} onChange={e => setNewInvoice(p => ({...p, invoiceNumber: e.target.value}))} className="form-input" required/>
                                    </FormControl>
                                    <FormControl label="Bill To" icon={<UserIcon className="h-5 w-5 text-gray-400" />}>
                                        <select value={newInvoice.client.id} onChange={(e) => {
                                            const c = clients.find(cl => cl.id === e.target.value);
                                            if(c) setNewInvoice(p => ({...p, client: c}));
                                        }} className="form-input" required>
                                            <option value="" disabled>Select a client</option>
                                            {clients.length > 0 ? clients.map(c => <option key={c.id} value={c.id}>{c.name} ({c.email})</option>) : <option disabled>Please add a client first</option>}
                                        </select>
                                    </FormControl>
                                    <FormControl label="Issue Date">
                                        <input type="date" value={newInvoice.issueDate} onChange={e => setNewInvoice(p => ({...p, issueDate: e.target.value}))} className="form-input" required/>
                                    </FormControl>
                                    <FormControl label="Due Date">
                                        <input type="date" value={newInvoice.dueDate} onChange={e => setNewInvoice(p => ({...p, dueDate: e.target.value}))} className="form-input" required/>
                                    </FormControl>
                                </div>
                            </FormSection>
                            
                            <FormSection title="AI Item Suggester" icon={<SparklesIcon className="h-5 w-5" />}>
                                <div className="space-y-4">
                                    <div>
                                        <label htmlFor="ai-prompt" className="block text-sm font-medium text-gray-text mb-1">
                                            Describe the work you did in plain English.
                                        </label>
                                        <textarea
                                            id="ai-prompt"
                                            rows={3}
                                            value={aiPrompt}
                                            onChange={(e) => setAiPrompt(e.target.value)}
                                            placeholder="e.g., '5 hours of consulting, 2 landing pages designed, and a premium logo pack'"
                                            className="form-input"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleGenerateItems}
                                        disabled={isGenerating || !aiPrompt}
                                        className="btn-primary text-white font-semibold py-2 px-4 rounded-lg flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isGenerating ? (
                                            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                        ) : (
                                            <SparklesIcon className="h-5 w-5" />
                                        )}
                                        <span>{isGenerating ? 'Generating...' : 'Generate Items'}</span>
                                    </button>

                                    {aiError && <p className="text-sm text-red-600">{aiError}</p>}

                                    {aiSuggestions.length > 0 && (
                                        <div className="space-y-2 pt-4">
                                            <h4 className="font-semibold text-dark-text">Suggested Items:</h4>
                                            <ul className="divide-y divide-gray-200 border border-gray-200 rounded-lg">
                                                {aiSuggestions.map((item, index) => (
                                                    <li key={index} className="flex items-center justify-between p-3 hover:bg-gray-50">
                                                        <div className="flex-1">
                                                            <p className="font-medium text-dark-text">{item.description}</p>
                                                            <p className="text-sm text-gray-500">
                                                                {item.quantity} x ₹{item.price.toLocaleString('en-IN')}
                                                            </p>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => addSuggestedItem(item)}
                                                            className="bg-blue-100 text-primary-blue font-semibold py-1 px-3 rounded-lg flex items-center space-x-1 text-sm hover:bg-blue-200"
                                                        >
                                                            <PlusIcon className="h-4 w-4" />
                                                            <span>Add</span>
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            </FormSection>

                            <FormSection title="Line Items">
                               <div className="rounded-lg border border-gray-200">
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full">
                                            <thead className="text-left text-sm text-gray-500 bg-slate-50">
                                                <tr>
                                                    <th className="font-medium p-2 w-[40%]">Item</th>
                                                    <th className="font-medium p-2 w-[10%] text-center">Qty</th>
                                                    <th className="font-medium p-2 w-[15%] text-center">Unit</th>
                                                    <th className="font-medium p-2 w-[15%] text-right">Price</th>
                                                    <th className="font-medium p-2 w-[15%] text-right">Total</th>
                                                    <th className="font-medium p-2 w-[5%]"></th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {newInvoice.items.map((item, index) => {
                                                    const rowTotal = item.quantity * item.price;
                                                    return (
                                                        <tr key={index} className="border-t border-gray-200 even:bg-slate-50/70">
                                                            <td className="p-2 align-top">
                                                                <input type="text" placeholder="Item Description" value={item.description} onChange={e => handleItemChange(index, 'description', e.target.value)} className="table-input" required list="item-descriptions-list"/>
                                                            </td>
                                                            <td className="p-2 align-top">
                                                                <input type="number" placeholder="1" min="0" step="any" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', e.target.value)} className="table-input text-center" required/>
                                                            </td>
                                                            <td className="p-2 align-top">
                                                                <select value={item.unit} onChange={e => handleItemChange(index, 'unit', e.target.value)} className="table-input text-center">
                                                                    <option value="pcs">pcs</option>
                                                                    <option value="kg">kg</option>
                                                                    <option value="g">g</option>
                                                                    <option value="ltr">ltr</option>
                                                                    <option value="ml">ml</option>
                                                                    <option value="mtr">mtr</option>
                                                                    <option value="cm">cm</option>
                                                                    <option value="box">box</option>
                                                                    <option value="set">set</option>
                                                                    <option value="dozen">dozen</option>
                                                                </select>
                                                            </td>
                                                            <td className="p-2 align-top">
                                                                <input type="number" placeholder="0.00" min="0" step="0.01" value={item.price} onChange={e => handleItemChange(index, 'price', e.target.value)} className="table-input text-right" required/>
                                                            </td>
                                                            <td className="p-2 text-right align-middle">
                                                                <span className="font-medium text-dark-text pt-2 block">₹{rowTotal.toFixed(2)}</span>
                                                            </td>
                                                            <td className="p-2 text-center align-middle">
                                                                <button type="button" onClick={() => handleRemoveItem(index)} className="text-gray-400 hover:text-red-500 p-2">
                                                                    <TrashIcon className="h-5 w-5"/>
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                    <div className="m-2 flex items-center">
                                        <button
                                            type="button"
                                            onClick={handleAddItem}
                                            disabled={newInvoice.items.length >= 10}
                                            className="text-primary-blue font-semibold flex items-center space-x-1 hover:underline p-2 disabled:text-gray-400 disabled:cursor-not-allowed disabled:no-underline"
                                        >
                                            <PlusIcon className="h-4 w-4" />
                                            <span>Add Item</span>
                                        </button>
                                        {newInvoice.items.length >= 10 && (
                                            <p className="ml-4 text-sm font-medium text-red-600 animate-pulse">
                                                Line item limit (10) reached. Please create another invoice for more items.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </FormSection>

                            <FormSection title="Customization & Terms">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <FormControl label="Tax Rate (%)">
                                        <input type="number" value={newInvoice.taxRate} onChange={e => setNewInvoice(p => ({...p, taxRate: parseFloat(e.target.value) || 0}))} min="0" step="0.01" className="form-input"/>
                                    </FormControl>
                                    <FormControl label="Invoice Template">
                                        <div>
                                            <select value={newInvoice.templateId} onChange={e => setNewInvoice(p => ({...p, templateId: e.target.value}))} className="form-input">
                                                <option value="default">Default Template</option>
                                                {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                                            </select>
                                            <input type="file" accept="image/*" ref={templateUploadRef} onChange={handleTemplateUpload} className="hidden"/>
                                            <button type="button" onClick={() => templateUploadRef.current?.click()} className="text-sm text-primary-blue hover:underline mt-1">Upload new template</button>
                                        </div>
                                    </FormControl>
                                    <FormControl label="Signature">
                                        <div className="flex items-center space-x-4">
                                            {newInvoice.signature ? <img src={newInvoice.signature} className="h-12 w-24 object-contain rounded-md border" /> : <div className="h-12 w-24 bg-gray-100 rounded-md flex items-center justify-center text-sm text-gray-400">No Signature</div>}
                                            <button type="button" onClick={() => setIsSignatureModalOpen(true)} className="font-semibold text-primary-blue hover:underline">{newInvoice.signature ? 'Change' : 'Add'} Signature</button>
                                        </div>
                                    </FormControl>
                                    <FormControl label="Terms & Conditions" className="md:col-span-2">
                                        <textarea value={newInvoice.termsAndConditions} onChange={e => setNewInvoice(p => ({...p, termsAndConditions: e.target.value}))} rows={3} className="form-input"/>
                                    </FormControl>
                                </div>
                            </FormSection>
                        </div>

                        {/* Preview Section */}
                        <div className="sticky top-24">
                            <div ref={invoicePreviewRef} style={invoicePreviewStyle} className="bg-white rounded-lg shadow-lg border border-gray-200 p-8 relative font-sans text-gray-800 text-sm">
                                {selectedTemplate && <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-0"></div>}
                                <div className="relative z-10 flex flex-col" style={{minHeight: '1050px'}}>
                                    {/* Header */}
                                    <header className="flex justify-end items-start pb-6">
                                        <div className="text-right">
                                            <h2 className="text-4xl font-extrabold text-gray-300 uppercase tracking-wider">Invoice</h2>
                                            <div className="mt-2 text-sm text-gray-600 space-y-1">
                                                <p><span className="font-semibold text-gray-800">Invoice Number:</span> {newInvoice.invoiceNumber || 'INV-XXXX'}</p>
                                                <p><span className="font-semibold text-gray-800">Issue Date:</span> {new Date(`${newInvoice.issueDate}T00:00:00`).toLocaleDateString('en-GB')}</p>
                                                <p><span className="font-semibold text-gray-800">Due Date:</span> {new Date(`${newInvoice.dueDate}T00:00:00`).toLocaleDateString('en-GB')}</p>
                                            </div>
                                        </div>
                                    </header>

                                    {/* From/To Details */}
                                    <section className="grid grid-cols-2 gap-8 py-6 border-y border-gray-200">
                                        <div>
                                            <h3 className="font-semibold text-gray-800 mb-1">From:</h3>
                                            <p className="font-bold text-gray-900">{fromCompany.name}</p>
                                            {fromCompany.address && fromCompany.address.split('\n').map((line, i) => <p key={i} className="text-gray-600 leading-snug">{line}</p>)}
                                            <p className="text-gray-600">{fromCompany.phone}</p>
                                            <p className="text-gray-600">{fromCompany.email}</p>
                                            {fromCompany.gstin && <p className="text-gray-600 mt-1"><span className="font-semibold">GSTIN:</span> {fromCompany.gstin}</p>}
                                        </div>
                                        <div className="text-right">
                                            <h3 className="font-semibold text-gray-800 mb-1">Bill To:</h3>
                                            <p className="font-bold text-gray-900">{newInvoice.client.name}</p>
                                            <p className="text-gray-600">{newInvoice.client.address}</p>
                                            <p className="text-gray-600">{newInvoice.client.email}</p>
                                            {newInvoice.client.gstin && <p className="text-gray-600 mt-1"><span className="font-semibold">GSTIN:</span> {newInvoice.client.gstin}</p>}
                                        </div>
                                    </section>
                                    
                                    {/* Items Table */}
                                    <section className="mt-8 flex-grow">
                                        <h3 className="text-lg font-semibold text-gray-800 mb-2">ITEM DESCRIPTIONS</h3>
                                        <table className="w-full text-left">
                                            <thead className="bg-gray-800 text-white text-xs uppercase">
                                                <tr>
                                                    <th className="p-3 text-left w-10">#</th>
                                                    <th className="p-3 text-left">Item</th>
                                                    <th className="p-3 text-center">Qty</th>
                                                    <th className="p-3 text-right">Unit Price</th>
                                                    <th className="p-3 text-right">Amount</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {newInvoice.items.map((item, index) => (
                                                    <tr key={index} className="border-b border-gray-100 last:border-b-0 even:bg-gray-50/70">
                                                        <td className="p-3 font-medium">{index + 1}</td>
                                                        <td className="p-3">
                                                            <p className="font-semibold text-gray-900">{item.description || '...'}</p>
                                                        </td>
                                                        <td className="p-3 text-center text-gray-900">{item.quantity}</td>
                                                        <td className="p-3 text-right text-gray-900">₹{item.price.toFixed(2)}</td>
                                                        <td className="p-3 text-right font-medium text-gray-900">₹{(item.quantity * item.price).toFixed(2)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                             {newInvoice.items.length >= 10 && (
                                                <tfoot className="bg-red-50">
                                                    <tr>
                                                        <td colSpan={5} className="p-2 text-center text-xs text-red-600 font-semibold">
                                                            -- Maximum items reached for this invoice --
                                                        </td>
                                                    </tr>
                                                </tfoot>
                                            )}
                                        </table>
                                    </section>

                                    {/* Footer */}
                                    <footer className="pt-8 mt-auto">
                                        <div className="flex justify-end">
                                            <div className="w-full max-w-xs space-y-1">
                                                <div className="flex justify-between text-gray-600 py-1"><p>Subtotal:</p> <p>₹{subtotal.toFixed(2)}</p></div>
                                                <div className="flex justify-between text-gray-600 py-1"><p>Tax ({newInvoice.taxRate}%):</p> <p>₹{taxAmount.toFixed(2)}</p></div>
                                                <div className="flex justify-between font-bold text-lg text-gray-900 py-2 px-3 bg-gray-100 rounded-lg mt-2"><p>Total:</p> <p>₹{total.toFixed(2)}</p></div>
                                            </div>
                                        </div>

                                        <div className="flex items-end justify-between mt-12 border-t border-gray-200 pt-6">
                                            <div className="text-xs text-gray-600 w-1/2">
                                                <h4 className="font-semibold text-gray-800 mb-1">Terms & Conditions</h4>
                                                <p>{newInvoice.termsAndConditions}</p>
                                            </div>
                                            <div className="w-1/3 text-center">
                                                {newInvoice.signature ? (
                                                     <img src={newInvoice.signature} alt="Signature" className="h-16 w-auto mx-auto" />
                                                ) : <div className="h-16"></div>}
                                                <div className="border-t border-gray-400 mt-2 pt-1">
                                                    <p className="text-xs text-gray-600">Authorized Signature</p>
                                                </div>
                                            </div>
                                        </div>
                                    </footer>
                                </div>
                            </div>
                        </div>
                    </div>
                </main>

                {/* Signature Modal */}
                {isSignatureModalOpen && (
                    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-lg shadow-2xl p-6 w-full max-w-lg">
                            <h3 className="text-xl font-bold text-dark-text mb-4">Draw Your Signature</h3>
                            <div className="border border-gray-300 rounded-md aspect-video">
                            <SignaturePadWrapper ref={sigPadRef} canvasProps={{ className: 'rounded-md' }} />
                            </div>
                            <div className="flex justify-end space-x-3 mt-4">
                                <button onClick={() => sigPadRef.current?.clear()} className="bg-gray-200 text-gray-800 font-semibold py-2 px-4 rounded-lg">Clear</button>
                                <button onClick={() => setIsSignatureModalOpen(false)} className="bg-gray-200 text-gray-800 font-semibold py-2 px-4 rounded-lg">Cancel</button>
                                <button onClick={() => {
                                    if(!sigPadRef.current?.isEmpty()){
                                        setNewInvoice(p => ({...p, signature: sigPadRef.current?.toDataURL() || ''}));
                                    }
                                    setIsSignatureModalOpen(false);
                                }} className="btn-primary text-white font-semibold py-2 px-4 rounded-lg">Save</button>
                            </div>
                        </div>
                    </div>
                )}

                
                <style>{`
                .form-input {
                    width: 100%;
                    padding: 0.75rem 0.75rem;
                    border: 1px solid #d1d5db;
                    border-radius: 0.5rem;
                    transition: border-color 0.2s, box-shadow 0.2s;
                }
                .form-input:focus {
                    outline: none;
                    border-color: var(--primary-blue);
                    box-shadow: 0 0 0 2px var(--primary-glow);
                }
                .table-input {
                    width: 100%;
                    padding: 0.5rem;
                    border: 1px solid transparent;
                    border-radius: 0.375rem;
                    transition: border-color 0.2s, box-shadow 0.2s, background-color 0.2s;
                    background-color: transparent;
                    color: #1e293b; /* slate-800, darkened for better contrast */
                }
                .table-input::placeholder {
                    color: #64748b; /* slate-500, darkened placeholder for better contrast */
                }
                .table-input:hover {
                    background-color: rgba(255, 255, 255, 0.7);
                    border-color: #d1d5db;
                }
                .table-input:focus {
                    outline: none;
                    border-color: var(--primary-blue);
                    box-shadow: 0 0 0 1px var(--primary-blue);
                    background-color: white;
                }
                `}</style>
            </div>
        </>
    );
};

const FormSection: React.FC<{title: string, children: React.ReactNode, icon?: React.ReactNode}> = ({title, children, icon}) => (
    <div className="border-t border-gray-200 pt-6">
        <div className="flex items-center space-x-2 mb-4">
            {icon && <span className="text-yellow-500">{icon}</span>}
            <h3 className="text-lg font-semibold text-dark-text font-poppins">{title}</h3>
        </div>
        {children}
    </div>
);

const FormControl: React.FC<{
    label: string, 
    children: React.ReactElement<{ className?: string }>, 
    className?: string,
    icon?: React.ReactNode
}> = ({label, children, className, icon}) => (
    <div className={className}>
        <label className="block text-sm font-medium text-gray-text mb-1">{label}</label>
        {icon ? (
            <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    {icon}
                </div>
                {React.cloneElement(children, { className: `${children.props.className || ''} pl-10` })}
            </div>
        ) : children}
    </div>
);


export default CreateInvoicePage;