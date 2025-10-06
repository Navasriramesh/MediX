import React, { useState } from 'react';
import type { User } from '../types';
import { LANGUAGES } from '../constants';
import { ArrowRightIcon, UserIcon, MailIcon, LockClosedIcon } from './icons';

interface AuthProps {
  onLogin: (user: Omit<User, 'language'>, prefLanguage: string) => void;
  language: string;
  onLanguageChange: (newLang: string) => void;
}

type AuthMode = 'login' | 'register';

const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

export const Auth: React.FC<AuthProps> = ({ onLogin, language, onLanguageChange }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({ name: '', email: '', password: '', confirmPassword: '' });

  const validate = () => {
    const newErrors = { name: '', email: '', password: '', confirmPassword: ''};
    let isValid = true;

    if (mode === 'register' && !name.trim()) {
        newErrors.name = 'Full name is required.';
        isValid = false;
    }

    if (!email.trim()) {
        newErrors.email = 'Email address is required.';
        isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        newErrors.email = 'Please enter a valid email address.';
        isValid = false;
    }
    
    if (!password) {
        newErrors.password = 'Password is required.';
        isValid = false;
    } else if (!passwordRegex.test(password)) {
        newErrors.password = 'Password must be 8+ characters and include an uppercase, lowercase, number, and special character (@$!%*?&).';
        isValid = false;
    }

    if (mode === 'register' && password !== confirmPassword) {
        newErrors.confirmPassword = 'Passwords do not match.';
        isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const usersJSON = localStorage.getItem('medECUsers');
    const users: Omit<User, 'language'>[] = usersJSON ? JSON.parse(usersJSON) : [];

    if (mode === 'login') {
        const existingUser = users.find(u => u.email === email);
        if (!existingUser) {
            setErrors(prev => ({...prev, email: 'No account found with this email. Please register.'}));
            return;
        }
        onLogin({ name: existingUser.name, email }, language);
    } else { // register mode
        const userExists = users.some(u => u.email === email);
        if (userExists) {
            setErrors(prev => ({...prev, email: 'An account with this email already exists. Please sign in.'}));
            return;
        }
        const newUser = { name, email };
        const updatedUsers = [...users, newUser];
        localStorage.setItem('medECUsers', JSON.stringify(updatedUsers));
        onLogin(newUser, language);
    }
  };
  
  const handleInputChange = (setter: React.Dispatch<React.SetStateAction<string>>, field: keyof typeof errors) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setter(e.target.value);
    if (errors[field]) {
        setErrors(prev => ({ ...prev, [field]: '' }));
    }
  }

  const baseInputClasses = "w-full pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-300 dark:border-slate-600 rounded-lg shadow-sm placeholder-slate-400 dark:placeholder-slate-400 focus:outline-none focus:ring-2 sm:text-sm";
  const errorInputClasses = "border-red-500 ring-red-500 focus:ring-red-500 focus:border-red-500";

  return (
    <div className="p-4 sm:p-8 w-full max-w-md mx-auto animate-fade-in bg-white dark:bg-slate-800 rounded-2xl shadow-xl">
      <div className="text-center mb-6 sm:mb-10">
        <h2 className="text-3xl font-bold text-slate-800 dark:text-white">
          {mode === 'login' ? 'Welcome Back' : 'Create an Account'}
        </h2>
        <p className="text-slate-500 dark:text-slate-400 mt-3 text-base">
          {mode === 'login' ? 'Sign in to begin your health assessment.' : 'Get started with your AI health assistant in seconds.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
        {mode === 'register' && (
          <div className="relative">
            <label htmlFor="name-input" className="sr-only">Full Name</label>
            <UserIcon className="absolute top-1/2 left-4 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input id="name-input" type="text" placeholder="John Doe" value={name} onChange={handleInputChange(setName, 'name')}
              className={`${baseInputClasses} ${errors.name ? errorInputClasses : 'focus:ring-primary focus:border-primary'}`} 
              aria-invalid={!!errors.name} aria-describedby="name-error"
              required />
            {errors.name && <p id="name-error" className="text-red-500 text-xs mt-1.5 px-1">{errors.name}</p>}
          </div>
        )}
        
        <div className="relative">
            <label htmlFor="email-input" className="sr-only">Email Address</label>
            <MailIcon className="absolute top-1/2 left-4 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input id="email-input" type="email" placeholder="you@example.com" value={email} onChange={handleInputChange(setEmail, 'email')}
                className={`${baseInputClasses} ${errors.email ? errorInputClasses : 'focus:ring-primary focus:border-primary'}`} 
                aria-invalid={!!errors.email} aria-describedby="email-error"
                required />
            {errors.email && <p id="email-error" className="text-red-500 text-xs mt-1.5 px-1">{errors.email}</p>}
        </div>

        <div className="relative">
            <label htmlFor="password-input" className="sr-only">Password</label>
            <LockClosedIcon className="absolute top-1/2 left-4 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input id="password-input" type="password" placeholder="Password" value={password} onChange={handleInputChange(setPassword, 'password')}
                className={`${baseInputClasses} ${errors.password ? errorInputClasses : 'focus:ring-primary focus:border-primary'}`} 
                aria-invalid={!!errors.password} aria-describedby="password-error"
                required />
            {errors.password && <p id="password-error" className="text-red-500 text-xs mt-1.5 px-1">{errors.password}</p>}
        </div>
        
        {mode === 'register' && (
           <div className="relative">
                <label htmlFor="confirm-password-input" className="sr-only">Confirm Password</label>
                <LockClosedIcon className="absolute top-1/2 left-4 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input id="confirm-password-input" type="password" placeholder="Confirm Password" value={confirmPassword} onChange={handleInputChange(setConfirmPassword, 'confirmPassword')}
                    className={`${baseInputClasses} ${errors.confirmPassword ? errorInputClasses : 'focus:ring-primary focus:border-primary'}`} 
                    aria-invalid={!!errors.confirmPassword} aria-describedby="confirm-password-error"
                    required />
                {errors.confirmPassword && <p id="confirm-password-error" className="text-red-500 text-xs mt-1.5 px-1">{errors.confirmPassword}</p>}
            </div>
        )}

        {mode === 'register' && (
            <div>
                <label htmlFor="language-select" className="text-sm font-medium text-slate-700 dark:text-slate-300">Preferred Language</label>
                <select id="language-select" value={language} onChange={e => onLanguageChange(e.target.value)}
                  className={`mt-2 block w-full px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-300 dark:border-slate-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 sm:text-sm focus:ring-primary focus:border-primary`}>
                  {LANGUAGES.map(lang => <option key={lang}>{lang}</option>)}
                </select>
            </div>
        )}
        
        <div className="pt-2">
            <button type="submit" className="w-full flex items-center justify-center py-3.5 px-4 border border-transparent rounded-lg shadow-sm text-base font-medium text-white bg-primary hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary focus:ring-offset-light transition-colors duration-300">
                <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
                <ArrowRightIcon className="h-5 w-5 ml-2" />
            </button>
        </div>

        <div className="text-center pt-2">
          <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErrors({name: '', email: '', password: '', confirmPassword: ''}); }} className="text-sm font-medium text-primary hover:text-primary-dark dark:hover:text-primary-light hover:underline focus:outline-none focus:ring-2 focus:ring-primary/50 rounded">
            {mode === 'login' ? "Need an account? Sign Up" : "Already have an account? Sign In"}
          </button>
        </div>
      </form>
       <div className="mt-8 text-center">
            <p className="text-xs text-slate-400 dark:text-slate-500">*For demonstration purposes, passwords are not stored. Your account information is saved locally on your device.</p>
        </div>
    </div>
  );
};
