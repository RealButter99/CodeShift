import React from 'react';
import { Box, Text } from 'ink';

interface UpgradePromptProps {
  lockedTrack?: string;
}

export function UpgradePrompt({ lockedTrack }: UpgradePromptProps): React.ReactElement {
  return (
    <Box flexDirection="column" borderStyle="round" borderColor="#A78BFA" paddingX={2} paddingY={1} marginY={1}>
      <Text color="#A78BFA" bold>🔒 CodeShift Pro</Text>
      {lockedTrack && (
        <Text color="gray" wrap="wrap">
          The <Text bold>{lockedTrack}</Text> track is available on Pro.
        </Text>
      )}
      <Box marginTop={1}>
        <Text color="white" wrap="wrap">
          Unlock all 12 language tracks, mini projects, and advanced lessons.
        </Text>
      </Box>
      <Box marginTop={1}>
        <Text color="#FFD700" bold>$7.99/mo · 14-day free trial</Text>
      </Box>
      <Box marginTop={1}>
        <Text color="cyan">→ codeshift.dev/upgrade</Text>
      </Box>
      <Box marginTop={1}>
        <Text color="gray">Activate with: </Text>
        <Text color="white">codeshift activate YOUR-KEY</Text>
      </Box>
    </Box>
  );
}
