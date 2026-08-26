export type Point = {
  x: number;
  y: number;
};

export type Viewport = Point & {
  zoom: number;
};
