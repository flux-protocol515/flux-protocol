type Point = readonly [x: number, y: number];

/** One slanted bar of the mark. `layer` is its depth order: higher sits further in front. */
export type LogoBar = { id: string; color: string; layer: number; points: readonly Point[] };

export const LOGO_MARK_SIZE = { width: 532, height: 507 } as const;

/** The FLUX mark, y pointing down. The flat logo, the icon and the 3D logo all use these shapes. */
export const LOGO_BARS: readonly LogoBar[] = [
  {
    id: "stem",
    color: "#6b7080",
    layer: 0,
    points: [
      [204.5, 0],
      [302, 0],
      [97.5, 507],
      [0, 507],
    ],
  },
  {
    id: "top",
    color: "#ffffff",
    layer: 1,
    points: [
      [257, 0],
      [532, 0],
      [491.5, 99.5],
      [216.5, 99.5],
    ],
  },
  {
    id: "middle",
    color: "#b4b8c4",
    layer: 1,
    points: [
      [257, 142.5],
      [455.5, 142.5],
      [415.5, 242],
      [216.5, 242],
    ],
  },
];
