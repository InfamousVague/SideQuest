# SideQuest React Example

A complete example demonstrating all SideQuest features in a React application.

## Features Demonstrated

- **All Achievement Types**
  - Trigger (instant unlock)
  - Incremental (progress toward target)
  - Timed (time-limited challenges)
  - Streak (consecutive actions)
  - Tiered (multiple levels)

- **Prerequisites**
  - Specific achievement requirements (`requires`)
  - Count-based requirements (`requiredUnlockCount`)
  - Group-specific counts (`requiredGroup`)

- **Groups**
  - Achievement categorization
  - Group-based filtering
  - Group statistics

- **Events**
  - Real-time unlock notifications
  - Progress updates
  - Toast notifications

- **Secret Achievements**
  - Hidden until unlocked
  - Custom secret name/description

## Getting Started

```bash
# From the react-app directory
npm install
npm run dev
```

Then open http://localhost:5173 in your browser.

## Project Structure

```
src/
├── achievements/
│   └── definitions.ts    # Achievement definitions
├── components/
│   ├── AchievementCard.tsx
│   ├── AchievementList.tsx
│   ├── ProgressBar.tsx
│   ├── StatsPanel.tsx
│   ├── Toast.tsx
│   └── TriggerPanel.tsx
├── context/
│   └── SideQuestContext.tsx  # React context + hooks
├── App.tsx
├── main.tsx
└── index.css
```

## Key Patterns

### Using the Context

```tsx
import { useSideQuest } from './context/SideQuestContext';

function MyComponent() {
  const { emit, isUnlocked, getProgress } = useSideQuest();

  const handleAction = async () => {
    await emit('action:completed', { value: 1 });
  };

  return (
    <button onClick={handleAction}>
      Complete Action
    </button>
  );
}
```

### Listening to Events

The context automatically subscribes to SideQuest events and:
- Updates React state when achievements unlock
- Updates React state when progress changes
- Shows toast notifications on unlock

### Defining Achievements

See `src/achievements/definitions.ts` for examples of all achievement types.
