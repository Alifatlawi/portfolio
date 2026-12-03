import type { SectionName } from "@/lib/types";

export type ScreenKey = "projects" | "about" | "stack" | "experience" | "now";

export type Stop = {
  key: "home" | ScreenKey;
  /** Node name of the screen plane in workspace.glb. */
  mesh: string | null;
  /** Header link this stop lights up, if any. */
  section: SectionName | null;
  /** Element id the header link jumps to (first stop of each section). */
  anchor?: string;
  /** Short label for the tour index. */
  label: string;
  /** Where the screen sits on the desk, for the tour index. */
  device: string;
  /** Design size of the DOM panel, matching the screen's aspect ratio. */
  base: [number, number];
};

// The tour, in scroll order. Index 0 is the wide hero shot.
export const STOPS: Stop[] = [
  { key: "home", mesh: null, section: "Home", label: "Desk", device: "", base: [0, 0] },
  { key: "projects", mesh: "Screen_MacOS", section: "Projects", anchor: "projects", label: "Projects", device: "MacBook", base: [1100, 711] },
  { key: "about", mesh: "Screen_About", section: "About", anchor: "about", label: "About", device: "Ultrawide", base: [1240, 519] },
  { key: "stack", mesh: "Screen_Left_Code", section: "About", label: "Stack", device: "Left monitor", base: [1120, 630] },
  { key: "experience", mesh: "Screen_Projects", section: "Experience", anchor: "experience", label: "Experience", device: "Vertical monitor", base: [440, 782] },
  { key: "now", mesh: "Screen_Top_Viewport", section: "Contact", label: "Now", device: "Top monitor", base: [1040, 585] },
];

/** Scroll distance between two stops, in viewport heights. */
export const SEGMENT_VH = 130;

/** Half-width of the still "docked" window around each stop, in stop units. */
export const DWELL = 0.24;
