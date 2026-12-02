export type LetterMark = 'exact' | 'present' | 'absent';

export function scoreGuess(guess: string, answer: string): LetterMark[] {
  const remaining = new Map<string, number>();
  const marks = Array.from(guess, (letter, index): LetterMark => {
    if (letter === answer[index]) return 'exact';
    remaining.set(answer[index], (remaining.get(answer[index]) ?? 0) + 1);
    return 'absent';
  });
  // Reserve exact matches first so a repeated guess letter cannot spend them.
  Array.from(guess).forEach((letter, index) => {
    if (marks[index] === 'exact') return;
    const count = remaining.get(letter) ?? 0;
    if (count > 0) {
      marks[index] = 'present';
      remaining.set(letter, count - 1);
    }
  });
  return marks;
}
