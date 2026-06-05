import React from 'react';
import { Box, Text } from 'ink';

interface SuccessScreenProps {
  xp: number;
  message?: string;
  explanation?: string;
  totalXP: number;
}

export function SuccessScreen({
  xp,
  message = 'Correct!',
  explanation,
  totalXP,
}: SuccessScreenProps): React.ReactElement {
  return (
    <Box flexDirection="column" marginY={1}>
      <Box>
        <Text color="green" bold>✓ {message}</Text>
      </Box>
      {explanation && (
        <Box marginTop={1} paddingLeft={2}>
          <Text color="gray" wrap="wrap">{explanation}</Text>
        </Box>
      )}
      <Box marginTop={1}>
        <Text color="#FFD700" bold>+{xp} XP</Text>
        <Text color="gray">  ·  Total: {totalXP} XP</Text>
      </Box>
    </Box>
  );
}

interface LevelCompleteProps {
  level: number;
  track: string;
  xpEarned: number;
  totalXP: number;
  nextLevel?: number;
}

export function LevelCompleteScreen({
  level,
  track,
  xpEarned,
  totalXP,
  nextLevel,
}: LevelCompleteProps): React.ReactElement {
  return (
    <Box flexDirection="column" alignItems="center" marginY={2}>
      <Text color="cyan" bold>{'═'.repeat(50)}</Text>
      <Text color="#FFD700" bold>  🏆  LEVEL {level} COMPLETE!  🏆</Text>
      <Text color="cyan" bold>{'═'.repeat(50)}</Text>
      <Box marginY={1} flexDirection="column" alignItems="center">
        <Text color="green">Track: <Text bold>{track.toUpperCase()}</Text></Text>
        <Text color="#FFD700" bold>+{xpEarned} XP earned this level</Text>
        <Text color="gray">Total XP: {totalXP}</Text>
      </Box>
      {nextLevel ? (
        <Text color="cyan">Level {nextLevel} unlocked! Press [Enter] to continue.</Text>
      ) : (
        <Text color="cyan">Track complete! You're a {track} expert. 🎉</Text>
      )}
    </Box>
  );
}
