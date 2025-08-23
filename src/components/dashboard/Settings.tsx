import React, { useState, useMemo } from 'react';
import type { UserProfile } from '../../types';
import firebase, { auth } from '../../firebase';
import { LockIcon } from '../icons';

interface SettingsProps {
    user: firebase.User;
    userProfile: UserProfile | null;
}

const Settings: React.FC<SettingsProps> = ({ user, userProfile }) => {
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [showPasswordForm, setShowPasswordForm] = useState(false);

    const canSetPassword = useMemo(() => {
        if (!user?.providerData) return false;
        const providerIds = user.providerData.map(p => p?.providerId);
        return providerIds.includes('google.com') && !providerIds.includes('password');
    }, [user]);

    const handleSetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setMessage(null);

        if (newPassword !== confirmPassword) {
            setMessage({ type: 'error', text: "Passwords do not match." });
            return;
        }
        if (newPassword.length < 6) {
            setMessage({ type: 'error', text: "Password must be at least 6 characters long." });
            return;
        }

        setLoading(true);
        try {
            const currentUser = auth.currentUser;
            if (!currentUser || !currentUser.email) {
                throw new Error("No user is signed in or user has no email.");
            }
            const credential = firebase.auth.EmailAuthProvider.credential(currentUser.email, newPassword);
            await currentUser.linkWithCredential(credential);
            setMessage({ type: 'success', text: 'Password created successfully!' });
            setShowPasswordForm(false);
            setNewPassword('');
            setConfirmPassword('');
            setTimeout(() => setMessage(null), 4000);
        } catch (err: any) {
            setMessage({ type: 'error', text: err.message || 'An error occurred.' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-8 animate-fadeInUp">
            <h2 className="text-3xl font-bold text-dark-text font-poppins">Settings</h2>
            
            <div className="max-w-4xl mx-auto space-y-12">
                <SettingsSection title="Account" description="Manage your account details and password.">
                    <SettingsRow label="Email Address">
                        <p className="text-gray-500">{userProfile?.email}</p>
                    </SettingsRow>
                    
                    {!showPasswordForm && (
                        <SettingsRow label={canSetPassword ? "Set Account Password" : "Password"}>
                            {canSetPassword ? (
                                <div className="text-right">
                                    <button onClick={() => { setShowPasswordForm(true); setMessage(null); }} className="font-semibold text-primary-blue hover:underline">
                                        Set Password
                                    </button>
                                    <p className="text-xs text-gray-400 mt-1">For direct email sign-in.</p>
                                </div>
                            ) : (
                                <button className="font-semibold text-primary-blue hover:underline">Change Password</button>
                            )}
                        </SettingsRow>
                    )}

                    {showPasswordForm && canSetPassword && (
                        <div className="pt-4 border-t">
                            <form onSubmit={handleSetPassword} className="space-y-4 bg-gray-50 p-4 rounded-lg">
                                <h4 className="font-semibold text-dark-text">Create a Password</h4>
                                <div className="relative">
                                    <LockIcon className="h-5 w-5 text-gray-400 absolute top-1/2 left-3 -translate-y-1/2"/>
                                    <input type="password" placeholder="New Password (min. 6 characters)" value={newPassword} onChange={e => setNewPassword(e.target.value)} required className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md"/>
                                </div>
                                <div className="relative">
                                    <LockIcon className="h-5 w-5 text-gray-400 absolute top-1/2 left-3 -translate-y-1/2"/>
                                    <input type="password" placeholder="Confirm New Password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md"/>
                                </div>
                                <div className="flex justify-end items-center gap-4">
                                    <button type="button" onClick={() => setShowPasswordForm(false)} className="text-sm font-semibold text-gray-600 hover:underline">Cancel</button>
                                    <button type="submit" disabled={loading} className="btn-primary text-white font-semibold py-2 px-4 rounded-lg flex items-center justify-center disabled:opacity-50 min-w-[120px]">
                                        {loading ? "Saving..." : "Save Password"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {message && (
                        <div className={`text-sm text-center py-2 rounded-md mt-4 ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                           {message.text}
                        </div>
                    )}
                    
                    <SettingsRow label="Deactivate Account" danger>
                        <button className="font-semibold text-red-600 hover:underline">Deactivate</button>
                    </SettingsRow>
                </SettingsSection>
                
                <SettingsSection title="Notifications" description="Choose how you want to be notified.">
                    <SettingsRow label="Email Notifications">
                        <ToggleSwitch enabled={true} />
                    </SettingsRow>
                     <SettingsRow label="Push Notifications">
                        <ToggleSwitch enabled={true} />
                    </SettingsRow>
                     <SettingsRow label="Monthly Reports">
                        <ToggleSwitch enabled={true} />
                    </SettingsRow>
                </SettingsSection>

                <SettingsSection title="Appearance" description="Customize the look and feel of the app.">
                     <SettingsRow label="Theme">
                        <div className="flex items-center space-x-2">
                           <button className="px-4 py-2 rounded-lg bg-primary-blue text-white font-semibold">Light</button>
                           <button className="px-4 py-2 rounded-lg bg-gray-100 text-gray-800 font-semibold">Dark</button>
                        </div>
                    </SettingsRow>
                </SettingsSection>
            </div>
        </div>
    );
};

const SettingsSection: React.FC<{title: string, description: string, children: React.ReactNode}> = ({ title, description, children }) => (
    <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100">
        <h3 className="text-xl font-bold text-dark-text">{title}</h3>
        <p className="text-gray-500 mt-1 mb-6">{description}</p>
        <div className="space-y-4 divide-y divide-gray-200">
            {children}
        </div>
    </div>
);

const SettingsRow: React.FC<{label: string, children: React.ReactNode, danger?: boolean}> = ({ label, children, danger }) => (
    <div className="flex justify-between items-center pt-4 first:pt-0">
        <div>
            <p className={`font-medium ${danger ? 'text-red-700' : 'text-dark-text'}`}>{label}</p>
        </div>
        <div>
            {children}
        </div>
    </div>
);

const ToggleSwitch: React.FC<{enabled: boolean}> = ({ enabled }) => {
    // Basic state for visual purposes, not functional
    const [isEnabled, setIsEnabled] = React.useState(enabled);
    return (
        <label className="relative inline-flex items-center cursor-pointer">
            <input type="checkbox" checked={isEnabled} onChange={() => setIsEnabled(!isEnabled)} className="sr-only peer" />
            <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-blue"></div>
        </label>
    );
};

export default Settings;