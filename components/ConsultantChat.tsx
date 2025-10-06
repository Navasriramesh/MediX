

import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import type { User, Message, MessagePart } from '../types';
import { MicrophoneIcon, PaperClipIcon, SpeakerWaveIcon, StopIcon, PaperAirplaneIcon, XCircleIcon, ArrowLeftIcon } from './icons';

interface ConsultantChatProps {
    user: User;
    chatContext: { systemInstruction: string };
    onGoBackToResult: () => void;
    history: Message[];
    setHistory: (history: Message[]) => void;
}

const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64data = reader.result as string;
            resolve(base64data.split(',')[1]); // remove data:mime/type;base64, prefix
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
};

// @ts-ignore
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = SpeechRecognition ? new SpeechRecognition() : null;

export const ConsultantChat: React.FC<ConsultantChatProps> = ({ user, chatContext, onGoBackToResult, history, setHistory }) => {
    const [input, setInput] = useState('');
    const [image, setImage] = useState<{ file: File, preview: string } | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isAutoPlay, setIsAutoPlay] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const ai = useRef(new GoogleGenAI({ apiKey: process.env.API_KEY as string })).current;

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }

    useEffect(scrollToBottom, [history]);
    
    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            const scrollHeight = textareaRef.current.scrollHeight;
            textareaRef.current.style.height = `${scrollHeight}px`;
        }
    }, [input]);

    const speak = (text: string) => {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = user.language.split('-')[0] || 'en';
            window.speechSynthesis.speak(utterance);
        }
    };
    
    useEffect(() => {
        const startConversation = async () => {
            setIsLoading(true);
            try {
                const chat = ai.chats.create({
                    model: 'gemini-2.5-flash',
                    config: chatContext,
                });
                const result = await chat.sendMessageStream({ message: "Hello, please introduce yourself based on your system instructions." });
                let text = '';
                for await (const chunk of result) {
                    text += chunk.text;
                }
                const initialMessage: Message = { role: 'model', parts: [{ text }] };
                setHistory([initialMessage]);
                if (isAutoPlay) speak(text);
            } catch (error) {
                console.error("Failed to start conversation:", error);
                setHistory([{ role: 'model', parts: [{ text: "I'm sorry, I'm having trouble connecting. Please try again later." }] }]);
            } finally {
                setIsLoading(false);
            }
        };

        if (history.length === 0) {
            startConversation();
        }

        return () => {
             if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    
    useEffect(() => {
        if (!recognition) return;
        recognition.lang = user.language || 'en-US';
        recognition.continuous = true;
        recognition.interimResults = true;
        
        recognition.onresult = (event: any) => {
            let interimTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                 interimTranscript += event.results[i][0].transcript;
            }
            setInput(interimTranscript);
        };
        
        recognition.onend = () => setIsListening(false);
        recognition.onerror = (event: any) => console.error('Speech recognition error:', event.error);
    }, [user.language]);

    const handleListen = () => {
        if (isListening) {
            recognition?.stop();
        } else {
            recognition?.start();
        }
        setIsListening(!isListening);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setImage({ file, preview: URL.createObjectURL(file) });
        }
    };
    
    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if ((!input.trim() && !image) || isLoading) return;

        let userInputText = input.trim();
        if (image && !userInputText) {
            userInputText = "Please identify the medicine in this image and provide detailed information about it.";
        }
        
        const userParts: MessagePart[] = [];
        if (userInputText) userParts.push({ text: userInputText });
        
        if (image) {
            try {
                const base64Data = await blobToBase64(image.file);
                userParts.push({ inlineData: { mimeType: image.file.type, data: base64Data } });
            } catch(err) {
                console.error("Error converting image", err);
                return;
            }
        }
        
        const userMessage: Message = { role: 'user', parts: userParts };
        const modelPlaceholder: Message = { role: 'model', parts: [{ text: '' }] };
        const messagesForApiCall = [...history, userMessage];

        setHistory([...messagesForApiCall, modelPlaceholder]);
        
        setInput('');
        setImage(null);
        setIsLoading(true);

        try {
            const fullHistoryForApi = messagesForApiCall.map(m => ({
                role: m.role,
                parts: m.parts
            }));

            const response = await ai.models.generateContentStream({
                model: 'gemini-2.5-flash',
                contents: fullHistoryForApi,
                config: { systemInstruction: chatContext.systemInstruction },
            });

            let text = '';
            for await (const chunk of response) {
                text += chunk.text;
                // FIX: Replaced state updater function with a direct state update
                // to match the prop type and avoid stale closures.
                setHistory([...messagesForApiCall, { role: 'model', parts: [{ text }] }]);
            }
            if(isAutoPlay) speak(text);
        } catch (error) {
            console.error("Error sending message:", error);
            const errorText = "I'm sorry, an error occurred. Please try again.";
            // FIX: Replaced state updater function with a direct state update
            // to match the prop type and avoid stale closures.
            setHistory([...messagesForApiCall, { role: 'model', parts: [{ text: errorText }] }]);
            if (isAutoPlay) speak(errorText);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="w-full h-[80vh] flex flex-col bg-white dark:bg-slate-800 rounded-lg shadow-xl animate-fade-in overflow-hidden">
             <header className="relative flex justify-between items-center p-4 border-b border-slate-200 dark:border-slate-700 flex-shrink-0">
                <button onClick={onGoBackToResult} className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-primary dark:hover:text-secondary transition-colors">
                    <ArrowLeftIcon className="h-5 w-5" />
                    <span className="hidden sm:inline">Back to Analysis</span>
                </button>
                <div className="flex items-center gap-3 absolute left-1/2 -translate-x-1/2">
                    <div className="w-10 h-10 rounded-full bg-secondary text-white flex items-center justify-center flex-shrink-0 text-lg font-bold shadow-inner">AI</div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-800 dark:text-white">AI Consultant</h2>
                        <div className="flex items-center gap-2">
                             <div className={`w-2 h-2 rounded-full ${isLoading ? 'bg-yellow-400 animate-pulse' : 'bg-green-400'}`}></div>
                             <p className="text-xs text-slate-500 dark:text-slate-400">{isLoading ? 'AI is thinking...' : 'Online'}</p>
                        </div>
                    </div>
                </div>
                 <div className="flex items-center gap-2">
                    <button onClick={() => setIsAutoPlay(!isAutoPlay)} title="Toggle automatic voice playback" className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                        <SpeakerWaveIcon className={`h-6 w-6 transition-colors ${isAutoPlay ? 'text-primary' : 'text-slate-500'}`} active={isAutoPlay} />
                    </button>
                </div>
            </header>

            <main className="flex-grow overflow-y-auto p-4 sm:p-6 space-y-6">
                {history.map((msg, index) => (
                    <div key={index} className={`flex items-end gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        {msg.role === 'model' && <div className="w-9 h-9 rounded-full bg-secondary text-white flex items-center justify-center flex-shrink-0 text-sm font-bold shadow">AI</div>}
                        <div className={`max-w-md lg:max-w-lg px-4 py-3 shadow-md ${msg.role === 'user' ? 'bg-primary text-white rounded-t-2xl rounded-bl-2xl' : 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-t-2xl rounded-br-2xl'}`}>
                           {msg.parts.map((part, pIndex) => {
                               if (part.text) {
                                   return (
                                    <div key={pIndex} className="flex items-center">
                                        <p className="text-sm leading-relaxed whitespace-pre-wrap">{part.text}</p>
                                        {msg.role === 'model' && part.text && !isLoading && (
                                            <button onClick={() => speak(part.text!)} className="ml-2 text-slate-400 hover:text-primary dark:hover:text-secondary flex-shrink-0" aria-label="Read message aloud">
                                                <SpeakerWaveIcon className="h-4 w-4" />
                                            </button>
                                        )}
                                    </div>
                                   );
                               }
                               if (part.inlineData) {
                                   const imagePreview = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
                                   return <img key={pIndex} src={imagePreview} alt="user upload" className="rounded-lg max-h-48 mt-2" />;
                               }
                               return null;
                           })}
                           {isLoading && msg.role === 'model' && index === history.length - 1 && <div className="typing-indicator"><span></span><span></span><span></span></div>}
                        </div>
                    </div>
                ))}
                 <div ref={messagesEndRef} />
            </main>
             <footer className="border-t border-slate-200 dark:border-slate-700 p-3 flex-shrink-0 bg-white dark:bg-slate-800 space-y-3">
                {image && (
                    <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-lg flex items-center justify-between animate-fade-in">
                        <div className="flex items-center gap-3">
                            <img src={image.preview} alt="preview" className="h-12 w-12 rounded-md object-cover" />
                            <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">{image.file.name}</span>
                        </div>
                        <button onClick={() => setImage(null)} className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-600" aria-label="Remove image">
                            <XCircleIcon className="h-5 w-5 text-slate-500 hover:text-red-500"/>
                        </button>
                    </div>
                )}
                
                <form onSubmit={handleSend} className="flex items-end gap-2">
                    <div className="flex-grow relative">
                         <textarea
                            ref={textareaRef}
                            rows={1}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(e); } }}
                            placeholder={isListening ? "Listening... say something." : "Ask a follow-up question..."}
                            disabled={isLoading}
                            className="flex-grow w-full px-4 py-3 bg-slate-100 dark:bg-slate-900/50 border-2 border-transparent rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none text-sm transition-colors"
                            style={{ maxHeight: '120px' }}
                        />
                    </div>

                    <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="p-3 text-slate-500 hover:text-primary dark:hover:text-secondary rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors" aria-label="Attach file">
                        <PaperClipIcon className="h-6 w-6" />
                    </button>

                    {recognition && <button type="button" onClick={handleListen} className={`p-3 rounded-full transition-colors ${isListening ? 'text-white bg-red-500 animate-pulse' : 'text-slate-500 hover:text-primary dark:hover:text-secondary hover:bg-slate-100 dark:hover:bg-slate-700'}`} aria-label={isListening ? 'Stop listening' : 'Start listening'}>
                        {isListening ? <StopIcon className="h-6 w-6"/> : <MicrophoneIcon className="h-6 w-6" />}
                    </button>}

                    <button type="submit" disabled={isLoading || (!input.trim() && !image)} className="p-3 bg-primary text-white rounded-full font-semibold hover:bg-primary-dark disabled:bg-slate-400 disabled:scale-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200">
                        <PaperAirplaneIcon className="h-6 w-6" />
                    </button>
                </form>
             </footer>
            <style>{`
                .typing-indicator { display: inline-block; margin-left: 4px; }
                .typing-indicator span { height: 8px; width: 8px; float: left; margin: 0 1px; background-color: #9E9EA1; display: block; border-radius: 50%; opacity: 0.4; animation: Cb 1s infinite; }
                .typing-indicator span:nth-of-type(2) { animation-delay: 0.2s; }
                .typing-indicator span:nth-of-type(3) { animation-delay: 0.4s; }
                @keyframes Cb { 50% { background-color: #6E6D71; opacity: 1; } }
            `}</style>
        </div>
    );
};