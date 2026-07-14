export function moveTopEightMember<T>(items: readonly T[], index: number, offset: -1 | 1): T[] {
  const target = index + offset;
  if (index < 0 || index >= items.length || target < 0 || target >= items.length) return [...items];
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function placeTopEightMember<T>(items: readonly T[], from: number, to: number): T[] {
  if (from < 0 || from >= items.length || to < 0 || to >= items.length || from === to) return [...items];
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function topEightChanged(initialIds: readonly string[], selectedIds: readonly string[]): boolean {
  return initialIds.length !== selectedIds.length || initialIds.some((id, index) => id !== selectedIds[index]);
}

export function topEightSelectionChanged(
  initial: readonly { userId: string; locked: boolean }[],
  selected: readonly { userId: string; locked: boolean }[]
): boolean {
  return initial.length !== selected.length || initial.some((member, index) =>
    member.userId !== selected[index]?.userId || member.locked !== selected[index]?.locked
  );
}
