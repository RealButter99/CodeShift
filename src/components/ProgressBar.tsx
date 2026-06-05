import React from 'react';
import { Box, Text } from 'ink';

interface ProgressBarProps {
  value: number;      // 0-100
  width?: number;
  label?: string;
  showPercent?: boolean;
  color?: string;
}

export function ProgressBar({
  value,
  width = 30,
  label,
  showPercent = true,
  color = 'cyan',
}: ProgressBarProps): React.ReactElement {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const filled = Math.round((pct / 100) * width);
  const empty = width - filled;

  const bar = '█'.repeat(filled) + '░'.repeat(empty);

  return (
    <Box>
      {label && <Text color="gray">{label} </Text>}
      <Text color={color as 'cyan'}>{bar}</Text>
      {showPercent && <Text color="gray"> {pct}%</Text>}
    </Box>
  );
}
