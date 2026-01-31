import { useState } from 'react';
import {
  Play,
  MousePointer,
  Package,
  Timer,
  Calendar,
  Zap,
  Eye,
  RotateCcw,
} from 'lucide-react';
import { useSideQuest } from '../context/SideQuestContext';

interface TriggerButton {
  label: string;
  trigger: string;
  icon: React.ElementType;
  color: string;
  payload?: { value?: number };
  description: string;
}

const triggers: TriggerButton[] = [
  {
    label: 'Open App',
    trigger: 'app:open',
    icon: Play,
    color: 'bg-green-500 hover:bg-green-600',
    description: 'Simulate opening the app',
  },
  {
    label: 'Click Button',
    trigger: 'button:click',
    icon: MousePointer,
    color: 'bg-blue-500 hover:bg-blue-600',
    description: 'Simulate a button click',
  },
  {
    label: 'Collect Item',
    trigger: 'item:collect',
    icon: Package,
    color: 'bg-purple-500 hover:bg-purple-600',
    description: 'Collect an item',
  },
  {
    label: 'Collect 5 Items',
    trigger: 'item:collect',
    icon: Package,
    color: 'bg-purple-600 hover:bg-purple-700',
    payload: { value: 5 },
    description: 'Collect 5 items at once',
  },
  {
    label: 'Earn 50 Points',
    trigger: 'points:earn',
    icon: Zap,
    color: 'bg-yellow-500 hover:bg-yellow-600',
    payload: { value: 50 },
    description: 'Earn 50 points',
  },
  {
    label: 'Find Secret',
    trigger: 'secret:found',
    icon: Eye,
    color: 'bg-gray-700 hover:bg-gray-800',
    description: 'Discover a secret',
  },
];

const timedTriggers: TriggerButton[] = [
  {
    label: 'Start Timer',
    trigger: 'timer:start',
    icon: Timer,
    color: 'bg-orange-500 hover:bg-orange-600',
    description: 'Start the speed challenge timer',
  },
];

const streakTriggers: TriggerButton[] = [
  {
    label: 'Daily Visit',
    trigger: 'daily:visit',
    icon: Calendar,
    color: 'bg-indigo-500 hover:bg-indigo-600',
    description: 'Simulate a daily visit',
  },
  {
    label: 'Miss Day',
    trigger: 'daily:miss',
    icon: Calendar,
    color: 'bg-red-500 hover:bg-red-600',
    description: 'Simulate missing a day',
  },
  {
    label: 'Combo Hit',
    trigger: 'combo:hit',
    icon: Zap,
    color: 'bg-pink-500 hover:bg-pink-600',
    description: 'Score a combo hit',
  },
  {
    label: 'Combo Miss',
    trigger: 'combo:miss',
    icon: Zap,
    color: 'bg-red-400 hover:bg-red-500',
    description: 'Miss the combo',
  },
];

export function TriggerPanel() {
  const { emit, resetAll, getUnlockedCount, achievements } = useSideQuest();
  const [lastResult, setLastResult] = useState<string | null>(null);

  const handleTrigger = async (trigger: string, payload?: { value?: number }) => {
    const result = await emit(trigger, payload);
    setLastResult(
      `Trigger "${trigger}": ${result.processed} processed, ${result.unlocked} unlocked, ${result.progressUpdated} progress updates`
    );
  };

  const handleReset = async () => {
    await resetAll();
    setLastResult('All progress reset!');
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Trigger Actions</h2>
        <span className="text-sm text-gray-500">
          {getUnlockedCount()} / {achievements.length} unlocked
        </span>
      </div>

      {/* Basic triggers */}
      <div>
        <h3 className="text-sm font-medium text-gray-700 mb-2">Basic Triggers</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {triggers.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={`${t.trigger}-${t.payload?.value || 'default'}`}
                onClick={() => handleTrigger(t.trigger, t.payload)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-white text-sm font-medium transition-colors ${t.color}`}
                title={t.description}
              >
                <Icon size={16} />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Timed triggers */}
      <div>
        <h3 className="text-sm font-medium text-gray-700 mb-2">Timed Challenge</h3>
        <p className="text-xs text-gray-500 mb-2">
          Start the timer, then collect 5 items within 30 seconds!
        </p>
        <div className="flex gap-2">
          {timedTriggers.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.trigger}
                onClick={() => handleTrigger(t.trigger, t.payload)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-white text-sm font-medium transition-colors ${t.color}`}
                title={t.description}
              >
                <Icon size={16} />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Streak triggers */}
      <div>
        <h3 className="text-sm font-medium text-gray-700 mb-2">Streak Triggers</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {streakTriggers.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.trigger}
                onClick={() => handleTrigger(t.trigger, t.payload)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-white text-sm font-medium transition-colors ${t.color}`}
                title={t.description}
              >
                <Icon size={16} />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Reset button */}
      <div className="pt-2 border-t border-gray-200">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 text-gray-700 text-sm font-medium hover:bg-gray-200 transition-colors"
        >
          <RotateCcw size={16} />
          Reset All Progress
        </button>
      </div>

      {/* Result display */}
      {lastResult && (
        <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-600">
          {lastResult}
        </div>
      )}
    </div>
  );
}
