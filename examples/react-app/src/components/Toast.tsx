import { X, Trophy, TrendingUp } from 'lucide-react';
import type { Achievement } from 'sidequest';

interface ToastProps {
  id: string;
  achievement: Achievement;
  type: 'unlock' | 'progress';
  onDismiss: (id: string) => void;
}

export function Toast({ id, achievement, type, onDismiss }: ToastProps) {
  return (
    <div className="flex items-center gap-3 bg-white rounded-lg shadow-lg border border-gray-200 p-4 min-w-[300px] animate-slide-in">
      <div
        className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
          type === 'unlock' ? 'bg-yellow-100 text-yellow-600' : 'bg-blue-100 text-blue-600'
        }`}
      >
        {type === 'unlock' ? <Trophy size={20} /> : <TrendingUp size={20} />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">
          {type === 'unlock' ? 'Achievement Unlocked!' : 'Progress Updated'}
        </p>
        <p className="text-xs text-gray-500 truncate">{achievement.name}</p>
      </div>
      <button
        onClick={() => onDismiss(id)}
        className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
      >
        <X size={18} />
      </button>
    </div>
  );
}

interface ToastContainerProps {
  toasts: Array<{
    id: string;
    achievement: Achievement;
    type: 'unlock' | 'progress';
    message: string;
  }>;
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map((toast) => (
        <Toast key={toast.id} {...toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
