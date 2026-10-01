# Workspace Performance Profiling

Nook includes deterministic 100, 250, and 500-block Storybook fixtures for repeatable manual profiling. The fixtures diagnose rendering behavior; Storybook development timings are not production benchmarks.

## Open a Fixture

```bash
pnpm storybook
```

Open **Workspace / Scale Profiling** and select the 100, 250, or 500-block story. The stories install their fixture in one store update and are excluded from automated Storybook tests.

Record the machine, operating system, browser version, display refresh rate, fixture size, viewport dimensions, zoom, React mode, DevTools state, and CPU throttling before comparing runs.

## Recording Scenarios

Use the browser Performance panel for separate recordings of:

- Initial fixture render and the deferred code-highlighting period.
- Continuous wheel or trackpad panning for five seconds.
- Modifier-wheel zooming around cards in the center and near viewport edges.
- A card drag followed by a corner resize.
- Typing continuously in Note and Code blocks.
- Undo and redo after moving a card.

For hydration, export a fixture through the real workspace options menu, restore it into a disposable browser profile running the production app, close DevTools, reload once, then record a second reload with DevTools open.

## What to Inspect

- Frame time against a 16.7 ms budget on a 60 Hz display.
- Long tasks, scripting, style/layout, paint, and garbage-collection spikes.
- Whether pointer movement causes IndexedDB activity before gesture completion.
- Whether dragging and resizing update DOM styles without repeated React commits.
- Whether editing one card rerenders unrelated `ConnectedBlock` instances.
- Shiki startup cost after the 160 ms highlighting delay.
- `structuredClone` and persistence cost for history-producing actions at 500 blocks.
- Memory growth after repeated edits, undo/redo, and fixture switching.

Use React DevTools Profiler separately. React DevTools changes timing, so use it to identify component commits, then confirm important timing observations in a production build without the profiler attached.

## Quality Bar

- Pan, zoom, drag, and resize should remain controllable with no sustained input backlog.
- The 100-block fixture should remain usable at 25% zoom on a representative laptop.
- One content edit should not commit every card.
- Pointer movement must not write to IndexedDB on every event.
- Initial load and hydration must remain responsive with 100 persisted blocks.

Do not add viewport culling solely because 500 rich cards are expensive. Capture the affected fixture, interaction, traces, and observed bottleneck first. If culling becomes necessary, preserve a margin around the visible viewport to prevent pop-in.

## Result Template

| Field | Result |
| --- | --- |
| Commit |  |
| Machine / OS |  |
| Browser / version |  |
| Display refresh rate |  |
| Fixture / viewport / zoom |  |
| Scenario |  |
| Worst long task |  |
| Typical frame time |  |
| React commits observed |  |
| IndexedDB activity |  |
| Finding / next action |  |
