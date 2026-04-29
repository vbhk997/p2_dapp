import { useState } from 'react';
import { CheckCircleIcon, XCircleIcon, InfoIcon, AlertIcon } from './Icons';

const iconMap = {
    success: CheckCircleIcon,
    error: XCircleIcon,
    info: InfoIcon,
    warning: AlertIcon,
};

const styleMap = {
    success: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300',
    error: 'bg-red-500/10 border-red-500/20 text-red-300',
    info: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-300',
    warning: 'bg-amber-500/10 border-amber-500/20 text-amber-300',
};

function Toast({ toasts, removeToast }) {
    return (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 pointer-events-none">
            {toasts.map((t) => {
                const Icon = iconMap[t.type] || InfoIcon;
                return (
                    <div
                        key={t.id}
                        className={`px-5 py-3.5 rounded-2xl border backdrop-blur-xl pointer-events-auto
                        animate-toast-in ${styleMap[t.type] || styleMap.info}`}
                    >
                        <div className="flex items-center gap-3">
                            <Icon size={16} className="shrink-0" />
                            <span className="text-sm font-medium">{t.message}</span>
                            <button
                                onClick={() => removeToast(t.id)}
                                className="ml-2 opacity-40 hover:opacity-100 transition-opacity text-lg leading-none"
                            >×</button>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

export function useToast() {
    const [toasts, setToasts] = useState([]);

    const addToast = (message, type = 'info', duration = 5000) => {
        const id = Date.now() + Math.random();
        setToasts((prev) => [...prev, { id, message, type }]);
        if (duration > 0) {
            setTimeout(() => removeToast(id), duration);
        }
    };

    const removeToast = (id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    };

    return {
        toasts,
        removeToast,
        toast: {
            success: (msg) => addToast(msg, 'success'),
            error: (msg) => addToast(msg, 'error'),
            info: (msg) => addToast(msg, 'info'),
            warning: (msg) => addToast(msg, 'warning'),
        },
        ToastContainer: () => <Toast toasts={toasts} removeToast={removeToast} />,
    };
}

export default Toast;
