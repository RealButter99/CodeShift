import React from 'react';
import { Box, Text } from 'ink';
import { renderSmallLogo } from './utils/logo.js';

interface AppProps {
  command?: string;
}

export function App({ command }: AppProps): React.ReactElement {
  return (
    <Box flexDirection="column" padding={1}>
      <Text>{renderSmallLogo()}</Text>
      <Text color="gray">Loading{command ? ` ${command}` : ''}...</Text>
    </Box>
  );
}
