import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import SelectInput from 'ink-select-input';
import { renderLogo, renderTagline } from '../utils/logo.js';
import { ProgressBar } from './ProgressBar.js';
import { StreakDisplay } from './StreakDisplay.js';
import type { UserProgress } from '../lib/storage.js';
import { getTrackManifest, getLevelProgress } from '../lessons/loader.js';

interface MenuItem {
  label: string;
  value: string;
}

interface MainMenuProps {
  progress: UserProgress;
  onSelect: (action: string) => void;
  streakMessage?: string | null;
}

export function MainMenu({ progress, onSelect, streakMessage }: MainMenuProps): React.ReactElement {
  const [showHelp, setShowHelp] = useState(false);

  useInput((input) => {
    if (input === '?' || input === 'h') setShowHelp((v) => !v);
    if (input === 'q') onSelect('exit');
  });

  const defaultTrack = progress.preferences.defaultTrack || 'python';
  const trackProgress = progress.tracks[defaultTrack];
  const manifest = getTrackManifest(defaultTrack);

  const levelPct = trackProgress
    ? getLevelProgress(defaultTrack, trackProgress.currentLevel, trackProgress.completedLessons)
    : 0;

  const currentLessonInfo = trackProgress
    ? `Level ${trackProgress.currentLevel} · Lesson ${trackProgress.currentLesson}`
    : 'Not started';

  const items: MenuItem[] = [
    {
      label: `Continue  ${manifest?.name ?? defaultTrack} — ${currentLessonInfo}`,
      value: 'continue',
    },
    { label: 'Browse all lessons', value: 'browse' },
    { label: 'Switch language track', value: 'switch' },
    { label: 'View my progress', value: 'progress' },
    { label: 'Settings', value: 'settings' },
    ...(!progress.isPro ? [{ label: '✦ Upgrade to Pro', value: 'upgrade' }] : []),
    { label: 'Exit', value: 'exit' },
  ];

  return (
    <Box flexDirection="column">
      <Text>{renderLogo()}</Text>
      <Text>{renderTagline()}</Text>
      <Text color="gray">{'─'.repeat(72)}</Text>

      {streakMessage && (
        <Box marginY={1}>
          <Text color="#FF6B35">{streakMessage}</Text>
        </Box>
      )}

      <Box marginY={1} gap={4}>
        <StreakDisplay streak={progress.streak} compact />
        <Text color="gray">Total XP: <Text color="#FFD700" bold>{progress.totalXP}</Text></Text>
        {progress.isPro && <Text color="#A78BFA" bold>✦ Pro</Text>}
      </Box>

      {trackProgress && (
        <Box flexDirection="column" marginBottom={1}>
          <Text color="gray">
            {manifest?.icon ?? '◆'} {manifest?.name ?? defaultTrack} progress
          </Text>
          <ProgressBar value={levelPct} width={30} label={`  Level ${trackProgress.currentLevel}`} />
        </Box>
      )}

      <Text color="gray">{'─'.repeat(72)}</Text>
      <Box marginTop={1}>
        <SelectInput items={items} onSelect={(item) => onSelect(item.value)} />
      </Box>

      {showHelp ? (
        <Box marginTop={1} flexDirection="column">
          <Text color="gray">↑↓ navigate  ·  enter select  ·  ? toggle help  ·  q quit</Text>
          <Text color="gray">Commands: codeshift start · codeshift progress · codeshift activate KEY</Text>
        </Box>
      ) : (
        <Text color="gray" dimColor>↑↓ navigate  ·  enter select  ·  ? help  ·  q quit</Text>
      )}
    </Box>
  );
}
