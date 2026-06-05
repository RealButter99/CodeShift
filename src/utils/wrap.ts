export function wrapText(text: string, width: number): string[] {
  const result: string[] = [];
  const paragraphs = text.split('\n');

  for (const para of paragraphs) {
    if (para.trim() === '') {
      result.push('');
      continue;
    }

    const words = para.split(' ');
    let line = '';

    for (const word of words) {
      if (line.length + word.length + 1 <= width) {
        line = line ? `${line} ${word}` : word;
      } else {
        if (line) result.push(line);
        line = word;
      }
    }

    if (line) result.push(line);
  }

  return result;
}
