export type StoryState = { index: number; paused: boolean };

export type StoryAction = { type: "next" } | { type: "prev" } | { type: "go"; index: number } | { type: "toggle" };

export function storyStep<T extends StoryState>(state: T, action: StoryAction, total: number): T {
  const clamp = (index: number) => Math.min(Math.max(index, 0), total - 1);
  switch (action.type) {
    case "next":
      return { ...state, index: clamp(state.index + 1) };
    case "prev":
      return { ...state, index: clamp(state.index - 1) };
    case "go":
      return { ...state, index: clamp(action.index) };
    case "toggle":
      return { ...state, paused: !state.paused };
  }
}
