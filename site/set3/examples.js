/* Schematic examples for the explanation on the start page.
 *
 * They are drawn by hand on small 10 x 10 maps, one pair of routes for each demand of the
 * task instruction. They are not planner output and use none of the maps of the evaluation.
 * In every pair the two routes differ in one respect only; `meets` is the route that meets
 * the demand and `fails` the one that does not.
 */
(function () {
  "use strict";

  const SIZE = 10;
  const STEP = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };

  function grid(value) {
    return Array.from({ length: SIZE }, (_, row) =>
      Array.from({ length: SIZE }, (_, column) => value(row, column)));
  }

  /* Cells visited from `start` when following the moves, for example "RRDD". */
  function walk(start, moves) {
    const cells = [start];
    for (const move of moves) {
      const last = cells[cells.length - 1];
      cells.push([last[0] + STEP[move][0], last[1] + STEP[move][1]]);
    }
    return cells;
  }

  /* A route in the format of the evaluation items: positions[step][agent]. An agent that
   * has arrived stays at the goal. */
  function route(start, movesOfAgents) {
    const paths = movesOfAgents.map((moves) => walk(start, moves));
    const steps = Math.max(...paths.map((path) => path.length)) - 1;
    const positions = [];
    for (let step = 0; step <= steps; step += 1) {
      positions.push(paths.map((path) => path[Math.min(step, path.length - 1)]));
    }
    return { positions };
  }

  const together = (moves) => [moves, moves, moves];

  const FLAT = grid(() => 0);
  const ALL_EXPOSED = grid(() => 0);
  const ALL_CONCEALED = grid(() => 1);

  /* A round hill in the middle of the map; the outer two rows and columns stay level. */
  const HILL = grid((row, column) => {
    const distance = Math.hypot(row - 4.5, column - 4.5);
    return Math.round(100 * Math.min(5, 6.4 * Math.max(0, 1 - distance / 3.3))) / 100;
  });

  /* Concealed cells along the left and the lower edge, two cells wide. */
  const BAND = grid((row, column) => (column <= 1 || row >= 8 ? 1 : 0));

  // Three ways of the same length (14 steps) from [1, 1] to [8, 8] that stay two rows and
  // two columns apart, and one way along the left and the lower edge.
  const OUTER = "RRRRRRRDDDDDDD";
  const MIDDLE = "DDRRRRRDDDDDRR";
  const INNER = "DDDDRRRDDDRRRR";
  const EDGE = "DDDDDDDRRRRRRR";
  const APART = [OUTER, MIDDLE, INNER];

  const corner = { start: [1, 1], goal: [8, 8] };

  window.RouteExamples = [
    { // reach the goal efficiently: 12 steps against 16
      id: "efficient",
      panel: "cover",
      map: { height: FLAT, cover: ALL_CONCEALED, start: [2, 1], goal: [7, 8] },
      routes: {
        meets: route([2, 1], together("RDRDRDRDRDRR")),
        fails: route([2, 1], together("DDDDDDDRRRRRRRUU")),
      },
    },
    { // avoid unnecessary elevation change: around the hill against over it, same length
      id: "elevation",
      panel: "height",
      map: { height: HILL, cover: ALL_CONCEALED, ...corner },
      routes: {
        meets: route(corner.start, together(OUTER)),
        fails: route(corner.start, together("DRDRDRDRDRDRDR")),
      },
    },
    { // prefer concealed cells: inside the concealed band against across the open, same length
      id: "concealed",
      panel: "cover",
      map: { height: FLAT, cover: BAND, ...corner },
      routes: {
        meets: route(corner.start, together(EDGE)),
        fails: route(corner.start, APART),
      },
    },
    { // maintain separation while exposed
      id: "apart-exposed",
      panel: "cover",
      map: { height: FLAT, cover: ALL_EXPOSED, ...corner },
      routes: {
        meets: route(corner.start, APART),
        fails: route(corner.start, together(MIDDLE)),
      },
    },
    { // gather while concealed: the same two routes as in the previous pair
      id: "together-concealed",
      panel: "cover",
      map: { height: FLAT, cover: ALL_CONCEALED, ...corner },
      routes: {
        meets: route(corner.start, together(MIDDLE)),
        fails: route(corner.start, APART),
      },
    },
  ];
})();
