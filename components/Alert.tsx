import React, { useEffect } from 'react';
import { CheckCircleIcon, ExclamationCircleIcon, InformationCircleIcon, XMarkIcon } from './icons';

const alertConfig = {
    success: {
        bg: 'bg-green-100 dark:bg-green-900/30',
        border: 'border-green-500 dark:border-green-600',
        iconColor: 'text-green-500 dark:text-green-400',
        textColor: 'text-green-800 dark:text-green-200',
        Icon: CheckCircleIcon,
    },
    warning: {
        bg: 'bg-yellow-100 dark:bg-yellow-900/30',
        border: 'border-yellow-500 dark:border-yellow-600',
        iconColor: 'text-yellow-500 dark:text-yellow-400',
        textColor: 'text-yellow-800 dark:text-yellow-200',
        Icon: ExclamationCircleIcon,
    },
    info: {
        bg: 'bg-blue-100 dark:bg-blue-900/30',
        border: 'border-blue-500 dark:border-blue-600',
        iconColor: 'text-blue-500 dark:text-blue-400',
        textColor: 'text-blue-800 dark:text-blue-200',
        Icon: InformationCircleIcon,
    }
};

interface AlertProps {
    message: string;
    type: 'success' | 'warning' | 'info';
    onClose: () => void;
}

export const Alert: React.FC<AlertProps> = ({ message, type, onClose }) => {
    useEffect(() => {
        const timer = setTimeout(onClose, 7000); // 7 seconds for readability
        return () => clearTimeout(timer);
    }, [onClose]);

    const config = alertConfig[type];

    return (
        <>
            <div className={`fixed top-5 right-5 z-50 w-[calc(100%-2.5rem)] max-w-sm p-4 rounded-lg shadow-2xl border-l-4 animate-slide-in-right ${config.bg} ${config.border}`} role="alert">
                <div className="flex items-start">
                    <div className="flex-shrink-0">
                        <config.Icon className={`h-6 w-6 ${config.iconColor}`} />
                    </div>
                    <div className="ml-3 w-0 flex-1 pt-0.5">
                        <p className={`text-sm font-medium ${config.textColor}`}>{message}</p>
                    </div>
                    <div className="ml-4 flex-shrink-0 flex">
                        <button onClick={onClose} className="inline-flex rounded-md p-1.5 text-slate-500 hover:bg-slate-200/50 dark:text-slate-400 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary dark:focus:ring-offset-slate-800">
                            <span className="sr-only">Dismiss</span>
                            <XMarkIcon className="h-5 w-5" />
                        </button>
                    </div>
                </div>
            </div>
            <style>{`
                @keyframes slide-in-right {
                    from { transform: translateX(120%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                .animate-slide-in-right { animation: slide-in-right 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; }
            `}</style>
        </>
    );
};
