import { act, fireEvent, render, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PanelGridProvider, usePanelGridControls } from "./PanelGridProvider";
import { PanelGridRenderer } from "./PanelGridRenderer";
import type { PanelCoordinate } from "./types";
import { type PanelGridAction, type PanelGridState, panelGridReducer, usePanelGrid } from "./usePanelGrid";

describe("usePanelGrid", () => {
  describe("lockSize functionality", () => {
    it("should include resizeHandleProps when lockSize is not set", () => {
      const panels: PanelCoordinate[] = [{ id: 1, x: 0, y: 0, w: 2, h: 2 }];

      const { result } = renderHook(() =>
        usePanelGrid({
          panels,
          columnCount: 4,
          baseSize: 100,
          gap: 10,
          resizeHandlePositions: ["se"],
        })
      );

      expect(result.current.panels).toHaveLength(1);
      expect(result.current.panels[0].resizeHandleProps).toBeDefined();
      expect(result.current.panels[0].resizeHandleProps).toHaveProperty("onMouseDown");
    });

    it("should include resizeHandleProps when lockSize is false", () => {
      const panels: PanelCoordinate[] = [{ id: 1, x: 0, y: 0, w: 2, h: 2, lockSize: false }];

      const { result } = renderHook(() =>
        usePanelGrid({
          panels,
          columnCount: 4,
          baseSize: 100,
          gap: 10,
          resizeHandlePositions: ["se"],
        })
      );

      expect(result.current.panels).toHaveLength(1);
      expect(result.current.panels[0].resizeHandleProps).toBeDefined();
      expect(result.current.panels[0].resizeHandleProps).toHaveProperty("onMouseDown");
    });

    it("should not include resizeHandleProps when lockSize is true", () => {
      const panels: PanelCoordinate[] = [{ id: 1, x: 0, y: 0, w: 2, h: 2, lockSize: true }];

      const { result } = renderHook(() =>
        usePanelGrid({
          panels,
          columnCount: 4,
          baseSize: 100,
          gap: 10,
          resizeHandlePositions: ["se"],
        })
      );

      expect(result.current.panels).toHaveLength(1);
      expect(result.current.panels[0].resizeHandleProps).toBeUndefined();
    });

    it("should handle mixed lockSize values correctly", () => {
      const panels: PanelCoordinate[] = [
        { id: 1, x: 0, y: 0, w: 2, h: 2, lockSize: true },
        { id: 2, x: 2, y: 0, w: 2, h: 2, lockSize: false },
        { id: 3, x: 0, y: 2, w: 2, h: 2 },
      ];

      const { result } = renderHook(() =>
        usePanelGrid({
          panels,
          columnCount: 4,
          baseSize: 100,
          gap: 10,
          resizeHandlePositions: ["se"],
        })
      );

      expect(result.current.panels).toHaveLength(3);
      expect(result.current.panels[0].resizeHandleProps).toBeUndefined();
      expect(result.current.panels[1].resizeHandleProps).toBeDefined();
      expect(result.current.panels[2].resizeHandleProps).toBeDefined();
    });
  });
});

describe("panelGridReducer", () => {
  const initialState: PanelGridState = {
    panels: [
      { id: "panel-1", x: 0, y: 0, w: 2, h: 2 },
      { id: "panel-2", x: 2, y: 0, w: 1, h: 1 },
      { id: "panel-3", x: 0, y: 2, w: 1, h: 1 },
    ],
  };

  describe("UPDATE_PANELS", () => {
    it("should update panels with new array", () => {
      const newPanels: PanelCoordinate[] = [
        { id: "panel-1", x: 1, y: 1, w: 2, h: 2 },
        { id: "panel-2", x: 3, y: 1, w: 1, h: 1 },
      ];

      const action: PanelGridAction = {
        type: "UPDATE_PANELS",
        newPanels: newPanels,
      };

      const result = panelGridReducer(initialState, action);

      expect(result.panels).toEqual(newPanels);
      expect(result.panels).toHaveLength(2);
      expect(result.panels[0]).toEqual(newPanels[0]);
      expect(result.panels[1]).toEqual(newPanels[1]);
    });

    it("should replace all panels completely", () => {
      const newPanels: PanelCoordinate[] = [];

      const action: PanelGridAction = {
        type: "UPDATE_PANELS",
        newPanels: newPanels,
      };

      const result = panelGridReducer(initialState, action);

      expect(result.panels).toEqual([]);
      expect(result.panels).toHaveLength(0);
    });

    it("should not mutate the original state", () => {
      const newPanels: PanelCoordinate[] = [{ id: "panel-new", x: 0, y: 0, w: 1, h: 1 }];

      const action: PanelGridAction = {
        type: "UPDATE_PANELS",
        newPanels: newPanels,
      };

      const result = panelGridReducer(initialState, action);

      // Result should be a new object
      expect(result).not.toBe(initialState);
      expect(result.panels).not.toBe(initialState.panels);
      expect(result.panels).toHaveLength(1);
      expect(result.panels[0]).toEqual(newPanels[0]);
    });
  });

  describe("ADD_PANEL", () => {
    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllEnvs();
    });

    it("should ignore a duplicate string id and warn once", () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const result = panelGridReducer(initialState, {
        type: "ADD_PANEL",
        newPanel: { id: "panel-1" },
        columnCount: 4,
      });

      expect(result).toBe(initialState);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toContain("panel-1");
    });

    it("should not warn in production", () => {
      vi.stubEnv("NODE_ENV", "production");
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const result = panelGridReducer(initialState, {
        type: "ADD_PANEL",
        newPanel: { id: "panel-1" },
        columnCount: 4,
      });

      expect(result).toBe(initialState);
      expect(warn).not.toHaveBeenCalled();
    });

    it("should ignore a duplicate numeric id", () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const state: PanelGridState = { ...initialState, panels: [{ id: 1, x: 0, y: 0, w: 1, h: 1 }] };
      const result = panelGridReducer(state, { type: "ADD_PANEL", newPanel: { id: 1 }, columnCount: 4 });

      expect(result).toBe(state);
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it("should keep id 0", () => {
      const result = panelGridReducer(
        { ...initialState, panels: [] },
        { type: "ADD_PANEL", newPanel: { id: 0 }, columnCount: 4 }
      );

      expect(result.panels[0].id).toBe(0);
      expect(result.panels[0].x).toBe(0);
      expect(result.panels[0].y).toBe(0);
    });

    it("should add a new panel to the panels array", () => {
      const action: PanelGridAction = {
        type: "ADD_PANEL",
        newPanel: {
          id: "panel-4",
          w: 1,
          h: 1,
        },
        columnCount: 4,
      };

      const result = panelGridReducer(initialState, action);

      expect(result.panels).toHaveLength(4);
      expect(result.panels[3].id).toBe("panel-4");
      expect(result.panels[3].w).toBe(1);
      expect(result.panels[3].h).toBe(1);
      // First free cell: row 0 has panel-1 at x 0-1 and panel-2 at x 2
      expect(result.panels[3].x).toBe(3);
      expect(result.panels[3].y).toBe(0);
    });

    it("should preserve existing panels when adding new one", () => {
      const action: PanelGridAction = {
        type: "ADD_PANEL",
        newPanel: {
          id: "panel-4",
          w: 2,
          h: 2,
        },
        columnCount: 4,
      };

      const result = panelGridReducer(initialState, action);

      expect(result.panels[0]).toEqual(initialState.panels[0]);
      expect(result.panels[1]).toEqual(initialState.panels[1]);
      expect(result.panels[2]).toEqual(initialState.panels[2]);
    });

    it("should not mutate the original state", () => {
      const originalPanels = [...initialState.panels];
      const action: PanelGridAction = {
        type: "ADD_PANEL",
        newPanel: {
          id: "panel-4",
        },
        columnCount: 4,
      };

      const result = panelGridReducer(initialState, action);

      // Result should be a new object
      expect(result).not.toBe(initialState);
      expect(result.panels).not.toBe(initialState.panels);

      // Original state should remain unchanged
      expect(initialState.panels).toEqual(originalPanels);
      expect(initialState.panels).toHaveLength(3);
    });

    it("should use default width and height when not provided", () => {
      const action: PanelGridAction = {
        type: "ADD_PANEL",
        newPanel: {
          id: "panel-4",
        },
        columnCount: 4,
      };

      const result = panelGridReducer(initialState, action);

      expect(result.panels).toHaveLength(4);
      expect(result.panels[3].w).toBe(1);
      expect(result.panels[3].h).toBe(1);
    });

    it("should calculate position using findNewPositionToAddPanel", () => {
      // Empty grid - should place at (0, 0)
      const emptyState: PanelGridState = { panels: [] };

      const action: PanelGridAction = {
        type: "ADD_PANEL",
        newPanel: {
          id: "panel-1",
          w: 2,
          h: 2,
        },
        columnCount: 4,
      };

      const result = panelGridReducer(emptyState, action);

      expect(result.panels).toHaveLength(1);
      expect(result.panels[0].x).toBe(0);
      expect(result.panels[0].y).toBe(0);
    });
  });

  describe("REMOVE_PANEL", () => {
    it("should remove panel by string id", () => {
      const action: PanelGridAction = {
        type: "REMOVE_PANEL",
        panelId: "panel-2",
      };

      const result = panelGridReducer(initialState, action);

      expect(result.panels).toHaveLength(2);
      expect(result.panels.find((p) => p.id === "panel-2")).toBeUndefined();
      expect(result.panels[0]).toEqual(initialState.panels[0]);
      expect(result.panels[1]).toEqual(initialState.panels[2]);
    });

    it("should remove panel by number id", () => {
      const stateWithNumberIds: PanelGridState = {
        panels: [
          { id: 1, x: 0, y: 0, w: 2, h: 2 },
          { id: 2, x: 2, y: 0, w: 1, h: 1 },
          { id: 3, x: 0, y: 2, w: 1, h: 1 },
        ],
      };

      const action: PanelGridAction = {
        type: "REMOVE_PANEL",
        panelId: 2,
      };

      const result = panelGridReducer(stateWithNumberIds, action);

      expect(result.panels).toHaveLength(2);
      expect(result.panels.find((p) => p.id === 2)).toBeUndefined();
    });

    it("should do nothing if panel id does not exist", () => {
      const action: PanelGridAction = {
        type: "REMOVE_PANEL",
        panelId: "nonexistent-id",
      };

      const result = panelGridReducer(initialState, action);

      expect(result.panels).toHaveLength(3);
      expect(result.panels).toEqual(initialState.panels);
    });

    it("should not mutate the original state", () => {
      const originalPanels = [...initialState.panels];
      const action: PanelGridAction = {
        type: "REMOVE_PANEL",
        panelId: "panel-1",
      };

      const result = panelGridReducer(initialState, action);

      // Result should be a new object
      expect(result).not.toBe(initialState);
      expect(result.panels).not.toBe(initialState.panels);

      // Original state should remain unchanged
      expect(initialState.panels).toEqual(originalPanels);
      expect(initialState.panels).toHaveLength(3);
    });

    it("should handle removing from empty array", () => {
      const emptyState: PanelGridState = { panels: [] };

      const action: PanelGridAction = {
        type: "REMOVE_PANEL",
        panelId: "panel-1",
      };

      const result = panelGridReducer(emptyState, action);

      expect(result.panels).toHaveLength(0);
      expect(result.panels).toEqual([]);
    });
  });

  describe("LOCK_PANEL_SIZE", () => {
    it("should set lockSize to true for specified panel", () => {
      const result = panelGridReducer(initialState, {
        type: "LOCK_PANEL_SIZE",
        panelId: "panel-2",
      });

      const updatedPanel = result.panels.find((p) => p.id === "panel-2");
      expect(updatedPanel).toBeDefined();
      expect(updatedPanel?.lockSize).toBe(true);
    });
  });

  describe("UNLOCK_PANEL_SIZE", () => {
    it("should set lockSize to false for specified panel", () => {
      const result = panelGridReducer(initialState, {
        type: "UNLOCK_PANEL_SIZE",
        panelId: "panel-1",
      });

      const updatedPanel = result.panels.find((p) => p.id === "panel-1");
      expect(updatedPanel).toBeDefined();
      expect(updatedPanel?.lockSize).toBe(false);
    });
  });

  describe("Unknown action", () => {
    it("should return the same state for unknown action type", () => {
      const unknownAction = {
        type: "UNKNOWN_ACTION",
      } as PanelGridAction & { type: "UNKNOWN_ACTION" };

      const result = panelGridReducer(initialState, unknownAction);

      expect(result).toBe(initialState);
    });
  });
});

describe("usePanelGrid addPanel", () => {
  const setup = () =>
    renderHook(() =>
      usePanelGrid({ panels: [], columnCount: 4, baseSize: 100, gap: 10, resizeHandlePositions: ["se"] })
    );

  it("should keep id 0", () => {
    const { result } = setup();

    act(() => result.current.addPanel({ id: 0 }));

    expect(result.current.exportState().map((p) => p.id)).toEqual([0]);
  });

  it("should generate distinct string ids when id is not provided", () => {
    const { result } = setup();

    act(() => {
      result.current.addPanel({});
      result.current.addPanel({});
    });

    const [a, b] = result.current.exportState().map((p) => p.id);
    expect(typeof a).toBe("string");
    expect(typeof b).toBe("string");
    expect(a).not.toBe(b);
  });
});

describe("panel element ref", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("should drag the new element after removing and re-adding a panel with the same id", () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {
          // no-op stub
        }
        disconnect() {
          // no-op stub
        }
      }
    );
    let controls!: ReturnType<typeof usePanelGridControls>;
    const Probe = () => {
      controls = usePanelGridControls();
      return null;
    };
    const { container } = render(
      <PanelGridProvider panels={[{ id: "a", x: 0, y: 0, w: 1, h: 1 }]} columnCount={4} gap={8}>
        <Probe />
        <PanelGridRenderer>{() => null}</PanelGridRenderer>
      </PanelGridProvider>
    );

    const original = container.querySelector('[data-panel-id="a"]');

    // Separate acts: batched in one render, React would keep the same element.
    act(() => controls.removePanel("a"));
    act(() => controls.addPanel({ id: "a", w: 1, h: 1 }));

    const el = container.querySelector('[data-panel-id="a"]');
    try {
      expect(el).not.toBeNull();
      expect(el).not.toBe(original);
      fireEvent.mouseDown(el as HTMLElement);
      expect(el?.classList.contains("panelgrid-panel--dragging")).toBe(true);
    } finally {
      fireEvent.mouseUp(document);
    }
  });
});

describe("mouse button", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.classList.remove("panelgrid-dragging", "panelgrid-resizing");
  });

  const setup = (rearrangement?: () => never) => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {
          // no-op stub
        }
        disconnect() {
          // no-op stub
        }
      }
    );
    const { container } = render(
      <PanelGridProvider
        panels={[{ id: "a", x: 0, y: 0, w: 1, h: 1 }]}
        columnCount={4}
        gap={8}
        resizeHandlePositions={["se"]}
        rearrangement={rearrangement}
      >
        <PanelGridRenderer>{() => null}</PanelGridRenderer>
      </PanelGridProvider>
    );
    return {
      panel: container.querySelector('[data-panel-id="a"]') as HTMLElement,
      handle: container.querySelector(".panelgrid-resize-handle") as HTMLElement,
    };
  };

  it.each([1, 2])("should not start a drag on button %i", (button) => {
    const { panel } = setup();
    try {
      fireEvent.mouseDown(panel, { button });
      expect(panel.classList.contains("panelgrid-panel--dragging")).toBe(false);
      expect(document.body.classList.contains("panelgrid-dragging")).toBe(false);
    } finally {
      fireEvent.mouseUp(document);
    }
  });

  it.each([1, 2])("should not start a resize or a drag from the handle on button %i", (button) => {
    const { panel, handle } = setup();
    try {
      fireEvent.mouseDown(handle, { button });
      expect(document.body.classList.contains("panelgrid-resizing")).toBe(false);
      expect(panel.classList.contains("panelgrid-panel--dragging")).toBe(false);
      expect(document.body.classList.contains("panelgrid-dragging")).toBe(false);
    } finally {
      fireEvent.mouseUp(document);
    }
  });

  it("should still start a drag on left click", () => {
    const { panel } = setup();
    try {
      fireEvent.mouseDown(panel, { button: 0 });
      expect(panel.classList.contains("panelgrid-panel--dragging")).toBe(true);
    } finally {
      fireEvent.mouseUp(document);
    }
  });

  it("should start a resize on left click", () => {
    const { handle } = setup();
    try {
      fireEvent.mouseDown(handle, { button: 0 });
      expect(document.body.classList.contains("panelgrid-resizing")).toBe(true);
    } finally {
      fireEvent.mouseUp(document);
    }
  });

  it("should end a drag when a context menu opens", () => {
    const { panel } = setup();
    try {
      fireEvent.mouseDown(panel, { button: 0, ctrlKey: true });
      fireEvent.contextMenu(panel);
      expect(panel.classList.contains("panelgrid-panel--dragging")).toBe(false);
      expect(document.body.classList.contains("panelgrid-dragging")).toBe(false);
    } finally {
      fireEvent.mouseUp(document);
    }
  });

  it("should end a resize when a context menu opens", () => {
    const { panel, handle } = setup();
    try {
      fireEvent.mouseDown(handle, { button: 0, ctrlKey: true });
      fireEvent.contextMenu(handle);
      expect(document.body.classList.contains("panelgrid-resizing")).toBe(false);
      expect(panel.style.cursor).toBe("");
    } finally {
      fireEvent.mouseUp(document);
    }
  });

  it("should ignore a second mousedown while a resize is active", () => {
    const { panel, handle } = setup();
    try {
      fireEvent.mouseDown(handle, { button: 0 });
      fireEvent.mouseDown(handle, { button: 0 });
      fireEvent.mouseUp(document);
      expect(panel.style.cursor).toBe("");
      expect(document.body.classList.contains("panelgrid-resizing")).toBe(false);
    } finally {
      fireEvent.mouseUp(document);
    }
  });

  it("should start a new drag after one ended by a context menu", () => {
    const { panel } = setup();
    try {
      fireEvent.mouseDown(panel, { button: 0, ctrlKey: true });
      fireEvent.contextMenu(panel);
      fireEvent.mouseDown(panel, { button: 0 });
      expect(panel.classList.contains("panelgrid-panel--dragging")).toBe(true);
    } finally {
      fireEvent.mouseUp(document);
    }
  });

  it("should end a drag when panel content stops contextmenu propagation", () => {
    const { panel } = setup();
    panel.addEventListener("contextmenu", (e) => e.stopPropagation());
    try {
      fireEvent.mouseDown(panel, { button: 0, ctrlKey: true });
      fireEvent.contextMenu(panel);
      expect(document.body.classList.contains("panelgrid-dragging")).toBe(false);
    } finally {
      fireEvent.mouseUp(document);
    }
  });

  it("should ignore a second mousedown while a drag is active", () => {
    const { panel } = setup();
    try {
      fireEvent.mouseDown(panel, { button: 0 });
      fireEvent.mouseDown(panel, { button: 0 });
      fireEvent.mouseUp(document);
      expect(document.body.classList.contains("panelgrid-dragging")).toBe(false);
      expect(panel.classList.contains("panelgrid-panel--dragging")).toBe(false);
    } finally {
      fireEvent.mouseUp(document);
    }
  });

  it("should finish a drag and allow the next one even if rearrangement throws", () => {
    const { panel } = setup(() => {
      throw new Error("boom");
    });
    // jsdom reports listener errors through window "error" events; a user listener keeps vitest from treating them as uncaught.
    const onError = vi.fn((e: ErrorEvent) => e.preventDefault());
    window.addEventListener("error", onError);
    try {
      fireEvent.mouseDown(panel, { button: 0 });
      fireEvent.mouseUp(document);
      expect(onError).toHaveBeenCalled();
      expect(document.body.classList.contains("panelgrid-dragging")).toBe(false);
      fireEvent.mouseDown(panel, { button: 0 });
      expect(panel.classList.contains("panelgrid-panel--dragging")).toBe(true);
    } finally {
      fireEvent.mouseUp(document);
      window.removeEventListener("error", onError);
    }
  });

  it("should finish a resize and allow the next one even if rearrangement throws", () => {
    const { panel, handle } = setup(() => {
      throw new Error("boom");
    });
    const onError = vi.fn((e: ErrorEvent) => e.preventDefault());
    window.addEventListener("error", onError);
    try {
      fireEvent.mouseDown(handle, { button: 0 });
      fireEvent.mouseUp(document);
      expect(onError).toHaveBeenCalled();
      expect(document.body.classList.contains("panelgrid-resizing")).toBe(false);
      expect(panel.style.cursor).toBe("");
      fireEvent.mouseDown(handle, { button: 0 });
      expect(document.body.classList.contains("panelgrid-resizing")).toBe(true);
    } finally {
      fireEvent.mouseUp(document);
      window.removeEventListener("error", onError);
    }
  });
});
