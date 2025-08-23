import React, { useState, useMemo, useEffect, useRef } from 'react';
import { auth, db, googleProvider } from '../firebase';
import firebase from '../firebase';
import { EmailIcon, LockIcon, UserIcon, PhoneIcon, HashIcon, ChevronDownIcon } from './icons';
import { countries, type Country } from '../data/countries';

interface AuthPageProps {
  onNavigate: () => void;
}

const motivationalQuotes = [
    "The secret of getting ahead is getting started.",
    "Your limitation is only your imagination.",
    "The best way to predict the future is to create it.",
    "Success is not final, failure is not fatal: it is the courage to continue that counts.",
    "Believe you can and you're halfway there."
];

const AuthPage: React.FC<AuthPageProps> = ({ onNavigate }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');

  // New state for signup
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<Country>(countries.find(c => c.code === 'IN')!);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [gstin, setGstin] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');
  const [captcha, setCaptcha] = useState({ num1: 0, num2: 0 });

  const quote = useMemo(() => motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)], []);

  const generateCaptcha = () => {
    const num1 = Math.floor(Math.random() * 10) + 1;
    const num2 = Math.floor(Math.random() * 10) + 1;
    setCaptcha({ num1, num2 });
  };
  
  useEffect(() => {
    generateCaptcha();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const filteredCountries = useMemo(() => {
    return countries.filter(c => 
      c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
      c.dial_code.includes(countrySearch)
    );
  }, [countrySearch]);


  const resetFormFields = () => {
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setFirstName('');
    setLastName('');
    setPhone('');
    setSelectedCountry(countries.find(c => c.code === 'IN')!);
    setGstin('');
    setCaptchaInput('');
  };

  const toggleForm = (loginState: boolean) => {
    setIsLogin(loginState);
    setError('');
    setSuccess('');
    resetFormFields();
    if (!loginState) {
        generateCaptcha();
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
        const result = await auth.signInWithPopup(googleProvider);
        const user = result.user;
        if (user) {
            // Check if this is a new user
            const userDocRef = db.collection('users').doc(user.uid);
            const userDoc = await userDocRef.get();

            if (!userDoc.exists) {
                // If it's a new user, create their profile in Firestore
                const [firstName, ...lastNameParts] = (user.displayName || ' ').split(' ');
                const lastName = lastNameParts.join(' ');

                await userDocRef.set({
                    uid: user.uid,
                    firstName: firstName || 'User',
                    lastName: lastName || '',
                    displayName: user.displayName || 'User',
                    email: user.email,
                    phone: user.phoneNumber || '',
                    countryCode: '',
                    gstin: '',
                    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                    companyLogo: user.photoURL || '',
                    address: '',
                    slogan: '',
                    promptedForPassword: false,
                });
            }
            // Successful login is handled by onAuthStateChanged in App.tsx
        }
    } catch (err: any) {
        setError(err.message || 'An error occurred with Google Sign-In.');
    } finally {
        setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      if (isLogin) {
        await auth.signInWithEmailAndPassword(email, password);
        // On successful login, the onAuthStateChanged listener in App.tsx will handle the redirect.
        // No success message is needed here as the component will unmount.
      } else { // Signup
        if (password !== confirmPassword) {
          throw new Error("Passwords do not match.");
        }
        if (password.length < 6) {
          throw new Error("Password must be at least 6 characters long.");
        }
        if (parseInt(captchaInput) !== captcha.num1 + captcha.num2) {
          generateCaptcha();
          throw new Error('CAPTCHA verification failed. Please try again.');
        }

        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;
        if (user) {
          const displayName = `${firstName} ${lastName}`;
          await user.updateProfile({
            displayName
          });

          // Store additional user details in Firestore
          await db.collection('users').doc(user.uid).set({
            uid: user.uid,
            firstName,
            lastName,
            displayName,
            email: user.email,
            phone,
            countryCode: selectedCountry.dial_code,
            gstin: gstin || '',
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            companyLogo: '',
            address: '',
            slogan: '',
          });
        }
        setSuccess('Account created successfully! Please log in.');
        toggleForm(true);
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        .auth-page-bg {
          background: linear-gradient(135deg, #f5f7fa, #eef2f7, #e0e7ff, #f0f9ff);
          background-size: 400% 400%;
          animation: gradientBG 15s ease infinite;
        }

        @keyframes gradientBG {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
      `}</style>
      <div className="min-h-screen flex items-center justify-center font-sans auth-page-bg p-4">
        <div className="relative w-full max-w-4xl flex flex-col md:flex-row bg-white shadow-2xl rounded-xl overflow-hidden">
          
          {/* Decorative Panel */}
          <div className="w-full md:w-1/2 p-8 lg:p-12 bg-dark-text text-white flex flex-col justify-between relative overflow-hidden">
            <div className="absolute -right-20 -top-20 w-48 h-48 bg-primary-blue/20 rounded-full blur-3xl"></div>
            <div className="absolute -left-24 bottom-10 w-40 h-40 bg-accent-green/20 rounded-full blur-3xl"></div>
            
            <div className="z-10">
               <a href="#" onClick={(e) => { e.preventDefault(); onNavigate(); }} className="flex items-center space-x-3 mb-12">
                 <svg className="h-9 w-9" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect width="100" height="100" rx="20" fill="url(#paint0_linear_auth)"/>
                    <path fillRule="evenodd" clipRule="evenodd" d="M30 30H45V70H30V30ZM55 30H70V70H55V30Z" fill="white"/>
                    <defs>
                      <linearGradient id="paint0_linear_auth" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#4A67FF"/>
                        <stop offset="1" stopColor="#2C47D8"/>
                      </linearGradient>
                    </defs>
                  </svg>
                <span className="font-poppins text-2xl font-bold">myBillBook</span>
              </a>
              <h1 className="font-poppins text-4xl font-bold leading-tight">Welcome to your business hub.</h1>
              <p className="mt-4 text-gray-300 text-lg">Your journey to streamlined finances starts here.</p>
            </div>
            <div className="z-10 mt-8">
              <p className="text-gray-300 italic text-lg">"{quote}"</p>
            </div>
          </div>

          {/* Form Panel */}
          <div className="w-full md:w-1/2 p-8 lg:p-12">
            <h2 className="text-3xl font-bold text-dark-text mb-4 font-poppins">{isLogin ? 'Sign In' : 'Create Account'}</h2>
            <p className="text-gray-text mb-8">{isLogin ? "Welcome back! Please enter your details." : "Join us! It only takes a minute."}</p>

            <div className="bg-gray-100 p-1 rounded-lg flex mb-8 relative">
              <div className={`absolute top-1 left-1 bottom-1 w-1/2 bg-white rounded-md shadow-md transition-transform duration-300 ease-in-out ${!isLogin ? 'transform translate-x-full' : ''}`}></div>
              <button onClick={() => toggleForm(true)} className="w-1/2 p-2 rounded-md font-semibold z-10 transition-colors" style={{ color: isLogin ? 'var(--primary-blue)' : 'var(--gray-text)'}}>Sign In</button>
              <button onClick={() => toggleForm(false)} className="w-1/2 p-2 rounded-md font-semibold z-10 transition-colors" style={{ color: !isLogin ? 'var(--primary-blue)' : 'var(--gray-text)'}}>Sign Up</button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div className="flex items-center space-x-4">
                  <div className="relative w-1/2">
                    <UserIcon className="h-5 w-5 text-gray-400 absolute top-1/2 left-4 -translate-y-1/2"/>
                    <input type="text" placeholder="First Name" value={firstName} onChange={e => setFirstName(e.target.value)} required className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-blue focus:outline-none transition"/>
                  </div>
                  <div className="relative w-1/2">
                    <input type="text" placeholder="Last Name" value={lastName} onChange={e => setLastName(e.target.value)} required className="w-full pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-blue focus:outline-none transition pl-4"/>
                  </div>
                </div>
              )}
              
              <div className="relative">
                  <EmailIcon className="h-5 w-5 text-gray-400 absolute top-1/2 left-4 -translate-y-1/2"/>
                  <input type="email" placeholder="Email Address" value={email} onChange={e => setEmail(e.target.value)} required className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-blue focus:outline-none transition"/>
              </div>

              {!isLogin && (
                <div className="flex items-center space-x-2">
                    <div className="relative" ref={dropdownRef}>
                        <button
                            type="button"
                            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                            className="flex items-center space-x-2 w-full h-full py-3 pl-3 pr-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-blue focus:outline-none transition bg-gray-50"
                        >
                            <span className="text-xl">{selectedCountry.flag}</span>
                            <span className="text-sm font-semibold text-gray-600">{selectedCountry.dial_code}</span>
                            <ChevronDownIcon className={`h-4 w-4 text-gray-500 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {isDropdownOpen && (
                            <div className="absolute bottom-full mb-2 w-72 bg-white rounded-lg shadow-lg border z-20">
                                <div className="p-2">
                                    <input
                                    type="text"
                                    placeholder="Search country or code..."
                                    value={countrySearch}
                                    onChange={e => setCountrySearch(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-primary-blue"
                                    />
                                </div>
                                <ul className="max-h-60 overflow-y-auto">
                                    {filteredCountries.length > 0 ? filteredCountries.map(country => (
                                    <li
                                        key={country.code}
                                        onClick={() => {
                                        setSelectedCountry(country);
                                        setIsDropdownOpen(false);
                                        setCountrySearch('');
                                        }}
                                        className="flex items-center space-x-3 px-4 py-2 hover:bg-gray-100 cursor-pointer"
                                    >
                                        <span className="text-xl">{country.flag}</span>
                                        <span className="flex-grow text-sm text-dark-text">{country.name}</span>
                                        <span className="text-sm text-gray-500">{country.dial_code}</span>
                                    </li>
                                    )) : <li className="px-4 py-2 text-sm text-gray-500">No countries found.</li>}
                                </ul>
                            </div>
                        )}
                    </div>
                    <div className="relative flex-grow">
                        <PhoneIcon className="h-5 w-5 text-gray-400 absolute top-1/2 left-4 -translate-y-1/2"/>
                        <input type="tel" placeholder="Phone Number" value={phone} onChange={e => setPhone(e.target.value)} required className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-blue focus:outline-none transition"/>
                    </div>
                </div>
              )}
              
              <div className="relative">
                  <LockIcon className="h-5 w-5 text-gray-400 absolute top-1/2 left-4 -translate-y-1/2"/>
                  <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-blue focus:outline-none transition"/>
              </div>
              
              {!isLogin && (
                <>
                  <div className="relative">
                      <LockIcon className="h-5 w-5 text-gray-400 absolute top-1/2 left-4 -translate-y-1/2"/>
                      <input type="password" placeholder="Confirm Password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-blue focus:outline-none transition"/>
                  </div>
                  <div className="relative">
                      <HashIcon className="h-5 w-5 text-gray-400 absolute top-1/2 left-4 -translate-y-1/2"/>
                      <input type="text" placeholder="GSTIN (Optional)" value={gstin} onChange={e => setGstin(e.target.value)} className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-blue focus:outline-none transition"/>
                  </div>
                  <div className="flex items-center space-x-4">
                      <label htmlFor="captcha" className="text-gray-text font-semibold">
                          {captcha.num1} + {captcha.num2} = ?
                      </label>
                      <input type="number" id="captcha" placeholder="Your Answer" value={captchaInput} onChange={e => setCaptchaInput(e.target.value)} required className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-blue focus:outline-none transition"/>
                  </div>
                </>
              )}
              
              {error && <p className="text-red-500 text-sm pt-2">{error}</p>}
              {success && <p className="text-green-500 text-sm pt-2">{success}</p>}

              <button type="submit" disabled={loading} className="w-full btn-primary text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed mt-6">
                {loading ? (
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (isLogin ? 'Sign In' : 'Create Account')}
              </button>
            </form>
            
            <div className="relative flex py-4 items-center">
                <div className="flex-grow border-t border-gray-200"></div>
                <span className="flex-shrink mx-4 text-xs text-gray-400 uppercase">Or continue with</span>
                <div className="flex-grow border-t border-gray-200"></div>
            </div>

            <button 
                type="button" 
                onClick={handleGoogleSignIn} 
                disabled={loading}
                className="w-full flex items-center justify-center py-3 px-4 border border-gray-300 rounded-lg shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-blue transition disabled:opacity-50"
            >
                <svg className="w-5 h-5 mr-3" role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <title>Google</title>
                    <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.85 3.18-1.73 4.1-1.02 1.02-2.62 2.04-4.75 2.04-5.52 0-10-4.48-10-10s4.48-10 10-10c3.04 0 5.25 1.24 6.48 2.43l2.84-2.82C18.48 1.44 15.62 0 12.48 0 5.88 0 0 5.88 0 12.48s5.88 12.48 12.48 12.48c6.96 0 12-4.8 12-12.24 0-.8-.08-1.56-.2-2.32H12.48z" fill="#4285F4"/>
                </svg>
                Sign in with Google
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default AuthPage;