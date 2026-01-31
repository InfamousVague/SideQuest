import {
  Trophy,
  CheckCircle,
  Clock,
  Zap,
  Target,
  Award,
  HelpCircle,
} from 'lucide-react';
import {
  type Achievement,
  AchievementType,
  hasProgress,
  getMaxTarget,
} from 'sidequest';
import { ProgressBar } from './ProgressBar';
import { useSideQuest } from '../context/SideQuestContext';
import { groups } from '../achievements/definitions';

interface AchievementCardProps {
  achievement: Achievement;
}

export function AchievementCard({ achievement }: AchievementCardProps) {
  const { isUnlocked, getProgress } = useSideQuest();
  const unlocked = isUnlocked(achievement.id);
  const progress = getProgress(achievement.id);

  // Handle secret achievements
  const isSecret = achievement.secret && !unlocked;
  const displayName = isSecret ? (achievement.secretName || '???') : achievement.name;
  const displayDescription = isSecret
    ? (achievement.secretDescription || 'Hidden achievement')
    : achievement.description;

  // Get achievement type info
  const typeInfo = getTypeInfo(achievement.type);
  const groupInfo = achievement.group ? groups[achievement.group] : null;

  // Calculate progress for achievements that have it
  const showProgress = hasProgress(achievement) && !unlocked;
  const target = hasProgress(achievement) ? getMaxTarget(achievement) : 0;

  // Get tier info for tiered achievements
  const tierInfo = achievement.type === AchievementType.Tiered
    ? getCurrentTier(achievement, progress)
    : null;

  return (
    <div
      className={`relative bg-white rounded-xl shadow-sm border-2 transition-all duration-200 overflow-hidden ${
        unlocked
          ? 'border-green-400 bg-green-50/30'
          : isSecret
          ? 'border-gray-300 bg-gray-50'
          : 'border-gray-200 hover:border-primary-300 hover:shadow-md'
      }`}
    >
      {/* Group badge */}
      {groupInfo && (
        <div
          className={`absolute top-0 right-0 ${groupInfo.color} text-white text-xs px-2 py-0.5 rounded-bl-lg`}
        >
          {groupInfo.name}
        </div>
      )}

      <div className="p-4">
        <div className="flex items-start gap-3">
          {/* Icon */}
          <div
            className={`flex-shrink-0 w-12 h-12 rounded-lg flex items-center justify-center ${
              unlocked
                ? 'bg-green-100 text-green-600'
                : isSecret
                ? 'bg-gray-200 text-gray-400'
                : 'bg-primary-100 text-primary-600'
            }`}
          >
            {unlocked ? (
              <CheckCircle size={24} />
            ) : isSecret ? (
              <HelpCircle size={24} />
            ) : (
              <typeInfo.icon size={24} />
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3
                className={`font-semibold truncate ${
                  unlocked ? 'text-green-700' : isSecret ? 'text-gray-500' : 'text-gray-900'
                }`}
              >
                {displayName}
              </h3>
              {achievement.points && (
                <span className="text-xs bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded">
                  {achievement.points} pts
                </span>
              )}
            </div>

            <p className="text-sm text-gray-500 mt-0.5 line-clamp-2">
              {displayDescription}
            </p>

            {/* Type badge */}
            <div className="flex items-center gap-2 mt-2">
              <span
                className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${typeInfo.color}`}
              >
                <typeInfo.icon size={12} />
                {typeInfo.label}
              </span>

              {/* Prerequisites indicator */}
              {achievement.requires && achievement.requires.length > 0 && (
                <span className="text-xs text-gray-400">
                  Requires {achievement.requires.length} achievement(s)
                </span>
              )}
              {achievement.requiredUnlockCount && (
                <span className="text-xs text-gray-400">
                  Requires {achievement.requiredUnlockCount} unlock(s)
                  {achievement.requiredGroup && ` in ${achievement.requiredGroup}`}
                </span>
              )}
            </div>

            {/* Progress bar */}
            {showProgress && (
              <div className="mt-3">
                <ProgressBar current={progress} target={target} size="sm" />
              </div>
            )}

            {/* Tier progress for tiered achievements */}
            {tierInfo && !unlocked && (
              <div className="mt-2 text-xs text-gray-500">
                Current tier: <span className="font-medium">{tierInfo.currentTier || 'None'}</span>
                {tierInfo.nextTier && (
                  <span> · Next: {tierInfo.nextTier} ({tierInfo.nextTarget - progress} more)</span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function getTypeInfo(type: AchievementType) {
  switch (type) {
    case AchievementType.Trigger:
      return { icon: Zap, label: 'Trigger', color: 'bg-purple-100 text-purple-700' };
    case AchievementType.Incremental:
      return { icon: Target, label: 'Incremental', color: 'bg-blue-100 text-blue-700' };
    case AchievementType.Timed:
      return { icon: Clock, label: 'Timed', color: 'bg-orange-100 text-orange-700' };
    case AchievementType.Streak:
      return { icon: Zap, label: 'Streak', color: 'bg-red-100 text-red-700' };
    case AchievementType.Tiered:
      return { icon: Award, label: 'Tiered', color: 'bg-yellow-100 text-yellow-700' };
    default:
      return { icon: Trophy, label: 'Achievement', color: 'bg-gray-100 text-gray-700' };
  }
}

function getCurrentTier(
  achievement: Achievement,
  progress: number
): { currentTier: string | null; nextTier: string | null; nextTarget: number } | null {
  if (achievement.type !== AchievementType.Tiered) return null;

  const tiers = achievement.tiers;
  let currentTier: string | null = null;
  let nextTier: string | null = null;
  let nextTarget = 0;

  for (const tier of tiers) {
    if (progress >= tier.target) {
      currentTier = tier.name;
    } else if (!nextTier) {
      nextTier = tier.name;
      nextTarget = tier.target;
    }
  }

  return { currentTier, nextTier, nextTarget };
}
