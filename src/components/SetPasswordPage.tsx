import React, { useState } from 'react';
import { auth } from '../firebase';
import firebase from 'firebase/compat/app';
import { LockIcon } from './icons';

interface SetPasswordPageProps {
    onComplete: () => void;
}

const SetPasswordPage: React.FC<SetPasswordPageProps> = ({ onComplete }) => {
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }
        if (password.length < 6) {
            setError("Password must be at least 6 characters long.");
            return;
        }

        setLoading(true);
        try {
            const user = auth.currentUser;
            if (!user || !user.email) {
                throw new Error("No user is signed in or user has no email.");
            }
            
            const hasPasswordProvider = user.providerData.some(
                (provider) => provider?.providerId === 'password'
            );

            if (hasPasswordProvider) {
                setError("An email/password account is already linked.");
                setTimeout(() => onComplete(), 2000);
                return;
            }

            const credential = firebase.auth.EmailAuthProvider.credential(user.email, password);
            await user.linkWithCredential(credential);
            
            onComplete();

        } catch (err: any) {
            if (err.code === 'auth/credential-already-in-use') {
                 setError('This email is already associated with another account. Please contact support.');
            } else {
                 setError(err.message || 'An error occurred. Please try again.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center font-sans bg-gray-50 p-4">
            <div className="w-full max-w-md bg-white shadow-xl rounded-2xl overflow-hidden">
                <div className="p-8 lg:p-10">
                    <div className="text-center mb-8">
                        <a href="#" className="flex items-center justify-center space-x-3 mb-6">
                            <svg className="h-9 w-9" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <rect width="100" height="100" rx="20" fill="url(#paint0_linear_setpass)"/>
                                <path fillRule="evenodd" clipRule="evenodd" d="M30 30H45V70H30V30ZM55 30H70V70H55V30Z" fill="white"/>
                                <defs>
                                <linearGradient id="paint0_linear_setpass" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
                                    <stop stopColor="#4A67FF"/>
                                    <stop offset="1" stopColor="#2C47D8"/>
                                </linearGradient>
                                </defs>
                            </svg>
                            <span className="font-poppins text-2xl font-bold text-dark-text">myBillBook</span>
                        </a>
                        <h2 className="text-3xl font-bold text-dark-text font-poppins">Secure Your Account</h2>
                        <p className="text-gray-text mt-2">You've signed up with Google. For added flexibility, create a password to sign in with your email directly.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="relative">
                            <LockIcon className="h-5 w-5 text-gray-400 absolute top-1/2 left-4 -translate-y-1/2"/>
                            <input 
                                type="password" 
                                placeholder="New Password" 
                                value={password}
                                onChange={e => setPassword(e.target.value)} 
                                required 
                                className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-blue focus:outline-none transition"
                            />
                        </div>
                        <div className="relative">
                            <LockIcon className="h-5 w-5 text-gray-400 absolute top-1/2 left-4 -translate-y-1/2"/>
                            <input 
                                type="password" 
                                placeholder="Confirm New Password" 
                                value={confirmPassword}
                                onChange={e => setConfirmPassword(e.target.value)} 
                                required 
                                className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-blue focus:outline-none transition"
                            />
                        </div>
                        
                        {error && <p className="text-red-500 text-sm text-center">{error}</p>}

                        <button 
                            type="submit" 
                            disabled={loading} 
                            className="w-full btn-primary text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed mt-2"
                        >
                            {loading ? (
                                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            ) : 'Set Password & Continue'}
                        </button>

                        <div className="text-center">
                            <button 
                                type="button" 
                                onClick={onComplete}
                                className="font-semibold text-gray-text hover:text-primary-blue transition-colors text-sm"
                            >
                                Skip for Now
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default SetPasswordPage;