// Shared, browser-independent transient UI state.
export function createSearchState() {
  return { q: '', n: 80, sug: [], busy: false, more: false };
}

export function resetSearchState(searchState) {
  Object.assign(searchState, createSearchState());
  return searchState;
}

export function createUiState() {
  return {
    search: createSearchState(),
    sort: '',
    introStep: 0
  };
}
