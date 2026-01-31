import { useState, useMemo } from 'react';
import { Filter, Grid, List } from 'lucide-react';
import { AchievementType } from 'sidequest';
import { AchievementCard } from './AchievementCard';
import { useSideQuest } from '../context/SideQuestContext';
import { groups } from '../achievements/definitions';

type FilterType = 'all' | 'unlocked' | 'locked' | AchievementType;
type GroupFilter = 'all' | string;

export function AchievementList() {
  const { achievements, unlockedIds } = useSideQuest();
  const [filter, setFilter] = useState<FilterType>('all');
  const [groupFilter, setGroupFilter] = useState<GroupFilter>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const filteredAchievements = useMemo(() => {
    return achievements.filter((achievement) => {
      // Status filter
      if (filter === 'unlocked' && !unlockedIds.has(achievement.id)) return false;
      if (filter === 'locked' && unlockedIds.has(achievement.id)) return false;
      if (
        filter !== 'all' &&
        filter !== 'unlocked' &&
        filter !== 'locked' &&
        achievement.type !== filter
      ) {
        return false;
      }

      // Group filter
      if (groupFilter !== 'all' && achievement.group !== groupFilter) return false;

      return true;
    });
  }, [achievements, filter, groupFilter, unlockedIds]);

  const stats = useMemo(() => {
    const unlocked = achievements.filter((a) => unlockedIds.has(a.id)).length;
    return {
      total: achievements.length,
      unlocked,
      locked: achievements.length - unlocked,
      percentage: Math.round((unlocked / achievements.length) * 100),
    };
  }, [achievements, unlockedIds]);

  return (
    <div className="space-y-4">
      {/* Stats header */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Achievements</h2>
            <p className="text-sm text-gray-500">
              {stats.unlocked} of {stats.total} unlocked ({stats.percentage}%)
            </p>
          </div>
          <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-500 rounded-full transition-all duration-500"
              style={{ width: `${stats.percentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-gray-400" />
            <span className="text-sm font-medium text-gray-700">Filter:</span>
          </div>

          {/* Status filter */}
          <div className="flex gap-1">
            {(['all', 'unlocked', 'locked'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 text-sm rounded-full transition-colors ${
                  filter === f
                    ? 'bg-primary-500 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>

          {/* Type filter */}
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as FilterType)}
            className="text-sm border border-gray-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="all">All Types</option>
            {Object.values(AchievementType).map((type) => (
              <option key={type} value={type}>
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </option>
            ))}
          </select>

          {/* Group filter */}
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="text-sm border border-gray-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="all">All Groups</option>
            {Object.entries(groups).map(([key, group]) => (
              <option key={key} value={key}>
                {group.name}
              </option>
            ))}
          </select>

          {/* View mode toggle */}
          <div className="ml-auto flex gap-1 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded ${
                viewMode === 'grid' ? 'bg-white shadow-sm' : 'text-gray-500'
              }`}
            >
              <Grid size={16} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded ${
                viewMode === 'list' ? 'bg-white shadow-sm' : 'text-gray-500'
              }`}
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Achievement grid/list */}
      <div
        className={
          viewMode === 'grid'
            ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
            : 'flex flex-col gap-3'
        }
      >
        {filteredAchievements.map((achievement) => (
          <AchievementCard key={achievement.id} achievement={achievement} />
        ))}
      </div>

      {filteredAchievements.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No achievements match your filters.
        </div>
      )}
    </div>
  );
}
