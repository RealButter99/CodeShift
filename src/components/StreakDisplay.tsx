import React from 'react';
import { Box, Text } from 'ink';
import type { StreakData } from '../lib/storage.js';

interface StreakDisplayProps {
  streak: StreakData;
  compact?: boolean;
}

export function StreakDisplay({ streak, compact = false }: StreakDisplayProps): React.ReactElement {
  const isActive = streak.current > 0;

  if (compact) {
    return (
      <Box>
        <Text color={isActive ? '#FF6B35' : 'gray'}>
          {isActive ? '🔥' : '○'} {streak.current} day{streak.current !== 1 ? 's' : ''}
        </Text>
      </Box>
    );
  }

  return (
    <Box flexDirection="column">
      <Box>
        <Text color={isActive ? '#FF6B35' : 'gray'} bold>
          {isActive ? '🔥' : '○'} {streak.current}-day streak
        </Text>
        {streak.longest > 0 && (
          <Text color="gray"> · Best: {streak.longest} days</Text>
        )}
      </Box>
    </Box>
  );
}
