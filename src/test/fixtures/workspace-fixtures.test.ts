import { createWorkspaceFixture } from '@/test/fixtures/workspace-fixtures';

describe('workspace scale fixtures', () => {
  it.each([100, 250, 500] as const)(
    'creates a deterministic %i-block workspace',
    (count) => {
      const first = createWorkspaceFixture(count);
      const second = createWorkspaceFixture(count);
      const ids = new Set(first.map((block) => block.id));
      const positions = new Set(first.map((block) => `${block.x}:${block.y}`));

      expect(first).toEqual(second);
      expect(first).toHaveLength(count);
      expect(ids).toHaveLength(count);
      expect(positions).toHaveLength(count);
      expect(new Set(first.map((block) => block.type))).toEqual(
        new Set(['note', 'code', 'link', 'task']),
      );
      expect(
        first.every(
          (block, index) =>
            Number.isFinite(block.x) &&
            Number.isFinite(block.y) &&
            block.width > 0 &&
            block.height > 0 &&
            block.zIndex === index + 1,
        ),
      ).toBe(true);
    },
  );
});
