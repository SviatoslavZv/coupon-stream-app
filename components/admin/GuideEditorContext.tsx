"use client";

// One shared state for the guide edit page: the guide form and every item row see it.
// - which item comments are typed but not saved, so leaving or saving the guide warns;
// - whether an item is being moved right now, so no second move starts on stale numbers.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

interface GuideEditorState {
  /** How many item comments are changed but not saved */
  unsavedComments: number;
  /** True while any item of the guide is being moved */
  isMoving: boolean;
  /** Marks a comment as unsaved; the returned function takes the mark back */
  reportUnsavedComment: (itemId: string) => () => void;
  /** Marks that an item is moving; the returned function ends it */
  reportMoving: (itemId: string) => () => void;
}

/** Outside the edit page (a new guide) nothing is tracked and nothing is locked */
const NO_EDITOR: GuideEditorState = {
  unsavedComments: 0,
  isMoving: false,
  reportUnsavedComment: () => () => {},
  reportMoving: () => () => {},
};

const GuideEditorContext = createContext<GuideEditorState>(NO_EDITOR);

export function useGuideEditor(): GuideEditorState {
  return useContext(GuideEditorContext);
}

/** A copy of the set with the id added or taken out: React sees a new value and re-renders */
function withId(
  ids: ReadonlySet<string>,
  id: string,
  isIn: boolean,
): ReadonlySet<string> {
  if (ids.has(id) === isIn) return ids;
  const next = new Set(ids);
  if (isIn) {
    next.add(id);
  } else {
    next.delete(id);
  }
  return next;
}

export function GuideEditorProvider({ children }: { children: ReactNode }) {
  const [unsavedIds, setUnsavedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [movingIds, setMovingIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  const reportUnsavedComment = useCallback((itemId: string) => {
    setUnsavedIds((ids) => withId(ids, itemId, true));
    return () => setUnsavedIds((ids) => withId(ids, itemId, false));
  }, []);

  const reportMoving = useCallback((itemId: string) => {
    setMovingIds((ids) => withId(ids, itemId, true));
    return () => setMovingIds((ids) => withId(ids, itemId, false));
  }, []);

  const unsavedComments = unsavedIds.size;

  // Reload, closing the tab or typing another address: the browser asks first.
  // Links inside the admin are not covered: the browser does not ask for those.
  useEffect(() => {
    if (unsavedComments === 0) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsavedComments]);

  const value = useMemo(
    () => ({
      unsavedComments,
      isMoving: movingIds.size > 0,
      reportUnsavedComment,
      reportMoving,
    }),
    [unsavedComments, movingIds, reportUnsavedComment, reportMoving],
  );

  return (
    <GuideEditorContext.Provider value={value}>
      {children}
    </GuideEditorContext.Provider>
  );
}
