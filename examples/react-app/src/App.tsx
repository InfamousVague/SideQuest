import { Trophy, Database, HardDrive } from 'lucide-react';
import { AchievementList } from './components/AchievementList';
import { TriggerPanel } from './components/TriggerPanel';
import { StatsPanel } from './components/StatsPanel';
import { ToastContainer } from './components/Toast';
import { useSideQuest, AdapterType } from './context/SideQuestContext';

export default function App() {
  const { isReady, toasts, dismissToast, adapterType, switchAdapter } = useSideQuest();

  const handleAdapterChange = (type: AdapterType) => {
    switchAdapter(type);
  };

  if (!isReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-pulse flex items-center gap-2 text-gray-500">
          <Trophy className="animate-bounce" />
          <span>Loading achievements...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
                <Trophy className="text-white" size={24} />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">SideQuest</h1>
                <p className="text-xs text-gray-500">Achievement System Demo</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Adapter Switcher */}
              <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => handleAdapterChange('memory')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    adapterType === 'memory'
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  title="In-memory storage (resets on refresh)"
                >
                  <Database size={14} />
                  <span className="hidden sm:inline">Memory</span>
                </button>
                <button
                  onClick={() => handleAdapterChange('localStorage')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    adapterType === 'localStorage'
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  title="LocalStorage (persists across sessions)"
                >
                  <HardDrive size={14} />
                  <span className="hidden sm:inline">LocalStorage</span>
                </button>
              </div>

            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left column - Controls */}
          <div className="space-y-6">
            <TriggerPanel />
            <StatsPanel />
          </div>

          {/* Right column - Achievements */}
          <div className="lg:col-span-2">
            <AchievementList />
          </div>
        </div>
      </main>

      {/* Toast notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
