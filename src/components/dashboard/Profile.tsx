import React, { useState, useEffect, useRef } from 'react';
import type { UserProfile } from '../../types';
import firebase, { db } from '../../firebase';
import { UserIcon, EmailIcon, PhoneIcon, HashIcon, HomeIcon, PhotoIcon, TrashIcon, ArrowUpTrayIcon, DocumentDuplicateIcon } from '../icons';
import SignaturePadWrapper, { type SignaturePadRef } from '../invoice-creation/SignaturePadWrapper';


interface ProfileProps {
    user: firebase.User;
    userProfile: UserProfile | null;
}

const Profile: React.FC<ProfileProps> = ({ user, userProfile }) => {
    const [profileData, setProfileData] = useState<Partial<UserProfile>>({
        firstName: '',
        lastName: '',
        phone: '',
        gstin: '',
        companyLogo: '',
        address: '',
        slogan: '',
        signature: '',
        legalDocuments: [],
    });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [isSignatureModalOpen, setIsSignatureModalOpen] = useState(false);
    const [signatureMode, setSignatureMode] = useState<'draw' | 'upload'>('draw');
    
    const logoInputRef = useRef<HTMLInputElement>(null);
    const legalDocInputRef = useRef<HTMLInputElement>(null);
    const signatureInputRef = useRef<HTMLInputElement>(null);
    const sigPadRef = useRef<SignaturePadRef>(null);


    useEffect(() => {
        if (userProfile) {
            setProfileData({
                firstName: userProfile.firstName || '',
                lastName: userProfile.lastName || '',
                phone: userProfile.phone || '',
                gstin: userProfile.gstin || '',
                companyLogo: userProfile.companyLogo || '',
                address: userProfile.address || '',
                slogan: userProfile.slogan || '',
                signature: userProfile.signature || '',
                legalDocuments: userProfile.legalDocuments || [],
            });
        }
    }, [userProfile]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setProfileData(prev => ({ ...prev, [name]: value }));
    };

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setProfileData(prev => ({ ...prev, companyLogo: reader.result as string }));
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 1 * 1024 * 1024) { // 1MB limit
                setMessage({ type: 'error', text: 'Signature image size cannot exceed 1MB.' });
                setTimeout(() => setMessage(null), 3000);
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setProfileData(prev => ({ ...prev, signature: reader.result as string }));
                setIsSignatureModalOpen(false);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleLegalDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) { // 2MB limit
                setMessage({ type: 'error', text: 'File size cannot exceed 2MB.' });
                setTimeout(() => setMessage(null), 3000);
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                const newDoc = {
                    name: file.name,
                    type: file.type,
                    data: reader.result as string,
                };
                setProfileData(prev => ({ ...prev, legalDocuments: [...(prev.legalDocuments || []), newDoc] }));
            };
            reader.readAsDataURL(file);
        }
    };

    const removeLegalDoc = (index: number) => {
        setProfileData(prev => ({
            ...prev,
            legalDocuments: prev.legalDocuments?.filter((_, i) => i !== index),
        }));
    };


    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);

        try {
            const userDocRef = db.collection('users').doc(user.uid);
            const updatedProfile = {
                ...profileData,
                displayName: `${profileData.firstName} ${profileData.lastName}`.trim(),
            };

            await userDocRef.update(updatedProfile);
            
            await user.updateProfile({
                displayName: updatedProfile.displayName,
            });

            setMessage({ type: 'success', text: 'Profile updated successfully!' });
        } catch (error) {
            console.error("Error updating profile:", error);
            setMessage({ type: 'error', text: 'Failed to update profile. Please try again.' });
        } finally {
            setLoading(false);
            setTimeout(() => setMessage(null), 3000);
        }
    };

    if (!userProfile) {
        return <div>Loading profile...</div>;
    }

    return (
        <div className="space-y-8 animate-fadeInUp">
            <h2 className="text-3xl font-bold text-dark-text font-poppins">My Profile</h2>
            <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100 max-w-4xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="flex items-center space-x-6 pb-6 border-b">
                         <div className="relative group">
                            <div className="flex items-center justify-center h-24 w-24 rounded-full bg-gray-100 border-2 border-dashed text-primary-blue font-bold text-4xl flex-shrink-0 overflow-hidden">
                                {profileData.companyLogo ? (
                                    <img src={profileData.companyLogo} alt="Company Logo" className="h-full w-full object-cover" />
                                ) : (
                                    <PhotoIcon className="h-10 w-10 text-gray-400" />
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => logoInputRef.current?.click()}
                                className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                Change
                            </button>
                            <input
                                type="file"
                                ref={logoInputRef}
                                onChange={handleLogoUpload}
                                accept="image/png, image/jpeg"
                                className="hidden"
                            />
                        </div>
                        <div>
                            <h3 className="text-2xl font-bold text-dark-text">{userProfile.displayName}</h3>
                            <p className="text-gray-500">{userProfile.email}</p>
                            <FormControl label="" icon={<UserIcon className="h-5 w-5 text-gray-400"/>} className="mt-2">
                                <input type="text" name="slogan" placeholder="Company Slogan or Moto" value={profileData.slogan} onChange={handleChange} className="form-input italic" />
                             </FormControl>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormControl label="First Name" icon={<UserIcon className="h-5 w-5 text-gray-400"/>}>
                            <input type="text" name="firstName" value={profileData.firstName} onChange={handleChange} className="form-input" required />
                        </FormControl>
                        <FormControl label="Last Name" icon={<UserIcon className="h-5 w-5 text-gray-400"/>}>
                            <input type="text" name="lastName" value={profileData.lastName} onChange={handleChange} className="form-input" required />
                        </FormControl>
                         <FormControl label="Email Address" icon={<EmailIcon className="h-5 w-5 text-gray-400"/>} >
                            <input type="email" value={userProfile.email} className="form-input bg-gray-100 cursor-not-allowed" readOnly />
                        </FormControl>
                        <FormControl label="Phone Number" icon={<PhoneIcon className="h-5 w-5 text-gray-400"/>}>
                            <input type="tel" name="phone" value={profileData.phone} onChange={handleChange} className="form-input" />
                        </FormControl>
                         <FormControl label="GSTIN" icon={<HashIcon className="h-5 w-5 text-gray-400"/>}>
                            <input type="text" name="gstin" value={profileData.gstin} onChange={handleChange} className="form-input" />
                        </FormControl>
                        <FormControl label="Company Address" icon={<HomeIcon className="h-5 w-5 text-gray-400"/>}>
                           <textarea name="address" value={profileData.address} onChange={handleChange} rows={3} className="form-input"></textarea>
                        </FormControl>
                    </div>

                    {/* Signature Section */}
                    <div className="pt-6 border-t mt-6">
                        <label className="block text-sm font-medium text-gray-text mb-2">Signature</label>
                        <div className="flex items-center space-x-4">
                            {profileData.signature ? 
                                <img src={profileData.signature} className="h-16 w-32 object-contain rounded-md border p-1 bg-white" alt="Signature" /> : 
                                <div className="h-16 w-32 bg-gray-100 rounded-md flex items-center justify-center text-sm text-gray-400">No Signature</div>
                            }
                            <button type="button" onClick={() => { setSignatureMode('draw'); setIsSignatureModalOpen(true); }} className="font-semibold text-primary-blue hover:underline">
                                {profileData.signature ? 'Change Signature' : 'Add Signature'}
                            </button>
                        </div>
                    </div>

                    {/* Legal Docs Section */}
                    <div className="pt-6 border-t mt-6">
                        <label className="block text-sm font-medium text-gray-text mb-2">Legal Company Documents</label>
                        <div className="space-y-3">
                            {profileData.legalDocuments && profileData.legalDocuments.map((doc, index) => (
                                <div key={index} className="flex items-center justify-between p-2 rounded-md bg-gray-50 border">
                                    <div className="flex items-center space-x-3">
                                        <DocumentDuplicateIcon className="h-6 w-6 text-gray-500" />
                                        <span className="text-sm font-medium text-dark-text truncate">{doc.name}</span>
                                    </div>
                                    <button type="button" onClick={() => removeLegalDoc(index)} className="p-1 text-red-500 hover:text-red-700 rounded-full hover:bg-red-100">
                                        <TrashIcon className="h-5 w-5" />
                                    </button>
                                </div>
                            ))}
                        </div>
                        <div 
                            onClick={() => legalDocInputRef.current?.click()}
                            className="mt-4 flex justify-center px-6 py-4 border-2 border-gray-300 border-dashed rounded-md cursor-pointer hover:border-primary-blue"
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
                    </div>


                    {message && (
                        <p className={`text-sm mt-4 text-center ${message.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                            {message.text}
                        </p>
                    )}

                    <div className="pt-4 flex justify-end">
                        <button type="submit" disabled={loading} className="btn-primary text-white font-semibold py-3 px-6 rounded-lg flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed w-40">
                           {loading ? (
                                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            ) : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>
            {isSignatureModalOpen && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg shadow-2xl p-6 w-full max-w-lg">
                        <h3 className="text-xl font-bold text-dark-text mb-4">Add Your Signature</h3>
                        
                        {/* Tabs */}
                        <div className="flex border-b mb-4">
                            <button 
                                onClick={() => setSignatureMode('draw')} 
                                className={`py-2 px-4 font-semibold ${signatureMode === 'draw' ? 'border-b-2 border-primary-blue text-primary-blue' : 'text-gray-500 hover:text-primary-blue/80'}`}
                            >
                                Draw
                            </button>
                            <button 
                                onClick={() => setSignatureMode('upload')} 
                                className={`py-2 px-4 font-semibold ${signatureMode === 'upload' ? 'border-b-2 border-primary-blue text-primary-blue' : 'text-gray-500 hover:text-primary-blue/80'}`}
                            >
                                Upload
                            </button>
                        </div>
            
                        {/* Content for tabs */}
                        {signatureMode === 'draw' && (
                            <div>
                                <p className="text-sm text-gray-500 mb-2">Draw your signature in the box below.</p>
                                <div className="border border-gray-300 rounded-md aspect-video">
                                    <SignaturePadWrapper ref={sigPadRef} canvasProps={{ className: 'rounded-md' }} />
                                </div>
                                <div className="flex justify-end space-x-3 mt-4">
                                    <button type="button" onClick={() => sigPadRef.current?.clear()} className="bg-gray-200 text-gray-800 font-semibold py-2 px-4 rounded-lg">Clear</button>
                                    <button type="button" onClick={() => setIsSignatureModalOpen(false)} className="bg-gray-200 text-gray-800 font-semibold py-2 px-4 rounded-lg">Cancel</button>
                                    <button type="button" onClick={() => {
                                        if(!sigPadRef.current?.isEmpty()){
                                            setProfileData(p => ({...p, signature: sigPadRef.current?.toDataURL() || ''}));
                                        }
                                        setIsSignatureModalOpen(false);
                                    }} className="btn-primary text-white font-semibold py-2 px-4 rounded-lg">Save Signature</button>
                                </div>
                            </div>
                        )}
            
                        {signatureMode === 'upload' && (
                            <div>
                                <input 
                                    ref={signatureInputRef}
                                    type="file" 
                                    onChange={handleSignatureUpload}
                                    accept=".png,.jpg,.jpeg"
                                    className="hidden" 
                                />
                                <div 
                                    onClick={() => signatureInputRef.current?.click()}
                                    className="flex flex-col items-center justify-center px-6 py-10 border-2 border-gray-300 border-dashed rounded-md cursor-pointer hover:border-primary-blue bg-gray-50 hover:bg-blue-50/50"
                                >
                                    <ArrowUpTrayIcon className="mx-auto h-12 w-12 text-gray-400" />
                                    <span className="mt-2 text-sm font-medium text-dark-text">Click to upload signature</span>
                                    <span className="text-xs text-gray-500">PNG or JPG (max 1MB)</span>
                                </div>
                                <div className="flex justify-end mt-4">
                                     <button type="button" onClick={() => setIsSignatureModalOpen(false)} className="bg-gray-200 text-gray-800 font-semibold py-2 px-4 rounded-lg">Cancel</button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
             <style>{`.form-input { width: 100%; padding-left: 2.5rem; padding-right: 0.75rem; padding-top: 0.75rem; padding-bottom: 0.75rem; border: 1px solid #d1d5db; border-radius: 0.5rem; } .form-input:focus { outline: none; border-color: var(--primary-blue); box-shadow: 0 0 0 2px var(--primary-glow); }`}</style>
        </div>
    );
};

const FormControl: React.FC<{label: string, icon: React.ReactNode, children: React.ReactNode, className?: string}> = ({label, icon, children, className}) => (
    <div className={className}>
        {label && <label className="block text-sm font-medium text-gray-text mb-1">{label}</label>}
        <div className="relative">
            <div className="absolute top-1/2 left-3 -translate-y-1/2 pointer-events-none">
                {icon}
            </div>
            {children}
        </div>
    </div>
);

export default Profile;