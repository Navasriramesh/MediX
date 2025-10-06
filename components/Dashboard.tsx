
import React from 'react';
import type { User, Message } from '../types';
import { StethoscopeIcon, ClipboardListIcon, ChatBubbleLeftRightIcon, ChevronRightIcon } from './icons';
import { PatientJourney } from './PatientJourney';

interface DashboardProps {
  user: User;
  chatHistory: Message[];
  historyCount: number;
  onStartNewAnalysis: () => void;
  onViewChatHistory: () => void;
  onViewHistory: () => void;
}

const DashboardCard: React.FC<{
  title: string;
  description: string;
  icon: React.ReactNode;
  onClick: () => void;
}> = ({ title, description, icon, onClick }) => {
    return (
        <button 
            onClick={onClick} 
            className="w-full p-5 text-left bg-slate-50 dark:bg-slate-700/50 rounded-lg border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 hover:border-primary dark:hover:border-secondary transition-all duration-200"
        >
            <div className="flex items-center">
                <div className="flex-shrink-0 w-12 h-12 bg-primary-light dark:bg-secondary/20 text-primary dark:text-secondary rounded-lg flex items-center justify-center">
                    {icon}
                </div>
                <div className="ml-4 flex-grow">
                    <h3 className="text-lg font-bold text-slate-800 dark:text-white">{title}</h3>
                    <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">{description}</p>
                </div>
                <ChevronRightIcon className="h-6 w-6 text-slate-400 ml-4 flex-shrink-0" />
            </div>
        </button>
    );
};


export const Dashboard: React.FC<DashboardProps> = ({ user, chatHistory, historyCount, onStartNewAnalysis, onViewChatHistory, onViewHistory }) => {
    return (
        <div className="p-6 sm:p-8 bg-white dark:bg-slate-800 rounded-xl shadow-lg animate-fade-in">
            <div className="text-left mb-8">
                <h1 className="text-3xl font-bold text-slate-800 dark:text-white">Welcome, {user.name}</h1>
            </div>
            
            <div className="mb-10">
                <PatientJourney currentStage={'DASHBOARD'} />
            </div>
            
            <div className="space-y-5">
                <DashboardCard 
                    title="New Symptoms"
                    description="Start a new analysis of your current symptoms."
                    icon={<StethoscopeIcon className="w-7 h-7"/>}
                    onClick={onStartNewAnalysis}
                />
                <DashboardCard 
                    title="Consultant Chat"
                    description={chatHistory.length > 0 ? `Continue - ${chatHistory.length} messages` : "Ask our AI consultant follow-up questions."}
                    icon={<ChatBubbleLeftRightIcon className="w-7 h-7"/>}
                    onClick={onViewChatHistory}
                />
                <DashboardCard 
                    title="Analysis History"
                    description={historyCount > 0 ? `View your ${historyCount} past reports` : "No reports yet. Start an analysis."}
                    icon={<ClipboardListIcon className="w-7 h-7"/>}
                    onClick={onViewHistory}
                />
            </div>
        </div>
    );
};
