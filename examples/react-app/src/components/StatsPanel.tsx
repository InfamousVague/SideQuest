import { useMemo } from 'react';
import { Trophy, Target, Zap, Clock, Flame, Award } from 'lucide-react';
import { AchievementType } from 'sidequest';
import { useSideQuest } from '../context/SideQuestContext';
import { groups } from '../achievements/definitions';

export function StatsPanel() {
  const { achievements, unlockedIds } = useSideQuest();

  const stats = useMemo(() => {
    const unlocked = achievements.filter((a) => unlockedIds.has(a.id));
    const totalPoints = unlocked.reduce((sum, a) => sum + (a.points || 0), 0);

    // Count by type
    const byType = Object.values(AchievementType).reduce(
      (acc, type) => {
        const all = achievements.filter((a) => a.type === type);
        const done = all.filter((a) => unlockedIds.has(a.id));
        acc[type] = { total: all.length, unlocked: done.length };
        return acc;
      },
      {} as Record<AchievementType, { total: number; unlocked: number }>
    );

    // Count by group
    const byGroup = Object.keys(groups).reduce(
      (acc, group) => {
        const all = achievements.filter((a) => a.group === group);
        const done = all.filter((a) => unlockedIds.has(a.id));
        acc[group] = { total: all.length, unlocked: done.length };
        return acc;
      },
      {} as Record<string, { total: number; unlocked: number }>
    );

    return {
      total: achievements.length,
      unlocked: unlocked.length,
      totalPoints,
      byType,
      byGroup,
    };
  }, [achievements, unlockedIds]);

  const typeIcons: Record<AchievementType, React.ElementType> = {
    [AchievementType.Trigger]: Zap,
    [AchievementType.Incremental]: Target,
    [AchievementType.Timed]: Clock,
    [AchievementType.Streak]: Flame,
    [AchievementType.Tiered]: Award,
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 space-y-6">
      <h2 className="text-lg font-semibold text-gray-900">Statistics</h2>

      {/* Overview */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-primary-500 to-primary-600 rounded-lg p-4 text-white">
          <div className="flex items-center gap-2 mb-1">
            <Trophy size={20} />
            <span className="text-sm opacity-90">Achievements</span>
          </div>
          <div className="text-3xl font-bold">
            {stats.unlocked} / {stats.total}
          </div>
          <div className="text-sm opacity-75">
            {Math.round((stats.unlocked / stats.total) * 100)}% complete
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-500 to-orange-500 rounded-lg p-4 text-white">
          <div className="flex items-center gap-2 mb-1">
            <Award size={20} />
            <span className="text-sm opacity-90">Total Points</span>
          </div>
          <div className="text-3xl font-bold">{stats.totalPoints}</div>
          <div className="text-sm opacity-75">Points earned</div>
        </div>
      </div>

      {/* By Type */}
      <div>
        <h3 className="text-sm font-medium text-gray-700 mb-3">By Type</h3>
        <div className="space-y-2">
          {Object.entries(stats.byType).map(([type, { total, unlocked }]) => {
            const Icon = typeIcons[type as AchievementType];
            const percentage = total > 0 ? (unlocked / total) * 100 : 0;

            return (
              <div key={type} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
                  <Icon size={16} className="text-gray-600" />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between text-sm">
                    <span className="capitalize">{type}</span>
                    <span className="text-gray-500">
                      {unlocked}/{total}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-200 rounded-full mt-1 overflow-hidden">
                    <div
                      className="h-full bg-primary-500 rounded-full transition-all duration-300"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* By Group */}
      <div>
        <h3 className="text-sm font-medium text-gray-700 mb-3">By Group</h3>
        <div className="space-y-2">
          {Object.entries(stats.byGroup).map(([group, { total, unlocked }]) => {
            const groupInfo = groups[group];
            const percentage = total > 0 ? (unlocked / total) * 100 : 0;

            return (
              <div key={group} className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg ${groupInfo.color} flex items-center justify-center`}>
                  <span className="text-white text-xs font-bold">
                    {groupInfo.name.charAt(0)}
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex justify-between text-sm">
                    <span>{groupInfo.name}</span>
                    <span className="text-gray-500">
                      {unlocked}/{total}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-200 rounded-full mt-1 overflow-hidden">
                    <div
                      className={`h-full ${groupInfo.color} rounded-full transition-all duration-300`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
