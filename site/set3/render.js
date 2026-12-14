/* Drawing of one route on two maps (elevation on the left, cover on the right).
 *
 * The six time marks are spread over the duration of the longer of the two routes in the
 * pair, so they are the same steps for both routes. Paths of different agents are drawn
 * side by side so that agents on the same cells remain visible. A step view shows every
 * agent's position at one chosen step.
 *
 * drawExample draws one small map with one route for the explanation on the start page.
 */
(function () {
  "use strict";

  const W = 1040;
  const H = 590;
  const GRID = 496;
  const GRID_Y = 40;
  const GRID_XS = [12, 532];
  const AGENT_COLORS = ["#D55E00", "#0072B2", "#CC79A7", "#009E73"];
  const PALETTES = {
    height: [[43, 73, 121], [72, 132, 86], [188, 173, 118], [245, 245, 238]],
    cover: [[255, 251, 230], [183, 220, 187], [67, 141, 111], [16, 71, 52]],
  };
  const HEIGHT_MAX = 5;

  function interpolateColor(palette, value) {
    const bounded = Math.max(0, Math.min(1, Number(value)));
    const scaled = bounded * (palette.length - 1);
    const lower = Math.min(palette.length - 2, Math.floor(scaled));
    const fraction = scaled - lower;
    const rgb = palette[lower].map((channel, index) =>
      Math.round(channel * (1 - fraction) + palette[lower + 1][index] * fraction));
    return `rgb(${rgb.join(",")})`;
  }

  /* size: side of the square grid in canvas units; top: its upper edge. */
  function geometry(map, size = GRID, top = GRID_Y) {
    const rows = map.height.length;
    const columns = map.height[0].length;
    return { rows, columns, cell: size / columns, cellH: size / rows, size, top };
  }

  function cellCenter(gridX, position, g) {
    return [gridX + (position[1] + 0.5) * g.cell, g.top + (position[0] + 0.5) * g.cellH];
  }

  /* Last step of a route (all agents at the goal). */
  function lastStep(route) {
    return route.positions.length - 1;
  }

  /* Number of steps of the longer route of the pair. */
  function pairSteps(item) {
    return Math.max(lastStep(item.routes.A), lastStep(item.routes.B));
  }

  /* Six time steps spread evenly from 0 to the last step; duplicates removed for very short routes. */
  function markTimes(steps, count = 6) {
    const times = [];
    for (let index = 0; index < count; index += 1) {
      const time = Math.round((steps * index) / (count - 1));
      if (!times.includes(time)) times.push(time);
    }
    return times;
  }

  function frameAt(route, time) {
    return route.positions[Math.min(time, route.positions.length - 1)];
  }

  /* First step at which each agent is at the goal. */
  function arrivalSteps(route, goal) {
    const count = route.positions[0].length;
    const arrival = Array(count).fill(route.positions.length - 1);
    for (let agent = 0; agent < count; agent += 1) {
      for (let time = 0; time < route.positions.length; time += 1) {
        const position = route.positions[time][agent];
        if (position[0] === goal[0] && position[1] === goal[1]) {
          arrival[agent] = time;
          break;
        }
      }
    }
    return arrival;
  }

  /* Centres for circles; agents on the same cell are placed around the cell centre. */
  function circleCenters(gridX, positions, g, spread) {
    const groups = new Map();
    positions.forEach((position, agent) => {
      if (!position) return;
      const key = `${position[0]},${position[1]}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(agent);
    });
    const centers = Array(positions.length).fill(null);
    for (const agents of groups.values()) {
      const base = cellCenter(gridX, positions[agents[0]], g);
      agents.forEach((agent, index) => {
        if (agents.length === 1) {
          centers[agent] = base;
        } else {
          const angle = -Math.PI / 2 + (2 * Math.PI * index) / agents.length;
          centers[agent] = [base[0] + spread * Math.cos(angle), base[1] + spread * Math.sin(angle)];
        }
      });
    }
    return centers;
  }

  function drawStar(ctx, cx, cy, outer, inner) {
    ctx.beginPath();
    for (let index = 0; index < 10; index += 1) {
      const angle = -Math.PI / 2 + (index * Math.PI) / 5;
      const radius = index % 2 === 0 ? outer : inner;
      const x = cx + radius * Math.cos(angle);
      const y = cy + radius * Math.sin(angle);
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = "#ffcd00";
    ctx.fill();
    ctx.strokeStyle = "#101010";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawMapPanel(ctx, values, gridX, kind, g, labels) {
    const palette = PALETTES[kind];
    ctx.fillStyle = "#141414";
    ctx.font = `700 ${g.compact ? 16 : 21}px system-ui, -apple-system, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(kind === "height" ? labels.elevation : labels.cover, gridX, g.top - (g.compact ? 9 : 12));
    for (let row = 0; row < g.rows; row += 1) {
      for (let column = 0; column < g.columns; column += 1) {
        const value = Number(values[row][column]);
        ctx.fillStyle = interpolateColor(palette, kind === "height" ? value / HEIGHT_MAX : value);
        ctx.fillRect(gridX + column * g.cell, g.top + row * g.cellH, g.cell + 0.5, g.cellH + 0.5);
      }
    }
    ctx.strokeStyle = "rgba(35, 35, 35, 0.5)";
    ctx.lineWidth = 1;
    for (let offset = 1; offset < g.rows; offset += 1) {
      const y = g.top + offset * g.cellH;
      ctx.beginPath();
      ctx.moveTo(gridX, y);
      ctx.lineTo(gridX + g.size, y);
      ctx.stroke();
    }
    for (let offset = 1; offset < g.columns; offset += 1) {
      const x = gridX + offset * g.cell;
      ctx.beginPath();
      ctx.moveTo(x, g.top);
      ctx.lineTo(x, g.top + g.size);
      ctx.stroke();
    }
    ctx.strokeStyle = "#080808";
    ctx.lineWidth = 2;
    ctx.strokeRect(gridX, g.top, g.size, g.size);
    if (g.compact) return; // the examples share one legend instead of a colour bar under each map

    const barY = g.top + g.size + 12;
    for (let pixel = 0; pixel < g.size; pixel += 2) {
      ctx.fillStyle = interpolateColor(palette, pixel / (g.size - 1));
      ctx.fillRect(gridX + pixel, barY, 2, 12);
    }
    ctx.strokeStyle = "#282828";
    ctx.lineWidth = 1;
    ctx.strokeRect(gridX, barY, g.size, 12);
    ctx.fillStyle = "#202020";
    ctx.font = "17px system-ui, -apple-system, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText(kind === "height" ? labels.low : labels.exposed, gridX, barY + 31);
    ctx.textAlign = "right";
    ctx.fillText(kind === "height" ? labels.high : labels.concealed, gridX + g.size, barY + 31);
    ctx.textAlign = "left";
  }

  /* Paths. Each agent's line is shifted by a few pixels so that agents that walk on the
   * same cells appear as separate lines. `upto` limits the path to the first steps. */
  function drawPaths(ctx, gridX, route, g, upto, alpha) {
    const count = route.positions[0].length;
    const shift = Math.min(5, g.cell * 0.16);
    const width = Math.max(2, Math.min(3.6, g.cell * 0.12));
    const last = Math.min(upto, route.positions.length - 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const pass of ["halo", "colour"]) {
      for (let agent = 0; agent < count; agent += 1) {
        const offset = (agent - (count - 1) / 2) * shift;
        ctx.beginPath();
        for (let time = 0; time <= last; time += 1) {
          const [x, y] = cellCenter(gridX, route.positions[time][agent], g);
          if (time === 0) ctx.moveTo(x + offset, y + offset);
          else ctx.lineTo(x + offset, y + offset);
        }
        if (pass === "halo") {
          ctx.strokeStyle = "rgba(255,255,255,0.92)";
          ctx.lineWidth = width + 2.6;
        } else {
          ctx.strokeStyle = AGENT_COLORS[agent % AGENT_COLORS.length];
          ctx.lineWidth = width;
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawStartGoal(ctx, gridX, map, g) {
    const [sx, sy] = cellCenter(gridX, map.start, g);
    const [gx, gy] = cellCenter(gridX, map.goal, g);
    const radius = Math.max(6, Math.min(12, g.cell * 0.38));
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 2;
    ctx.fillRect(sx - radius, sy - radius, radius * 2, radius * 2);
    ctx.strokeRect(sx - radius, sy - radius, radius * 2, radius * 2);
    drawStar(ctx, gx, gy, radius * 1.15, radius * 0.5);
  }

  function drawNumberedCircle(ctx, x, y, radius, colour, text, outline) {
    if (outline) {
      ctx.beginPath();
      ctx.arc(x, y, radius + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "#111111";
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = outline ? 2.4 : 1.8;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 ${Math.round(radius * 1.25)}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y + 0.5);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }

  /* Time marks on the cover map: where each agent is at each of the common time steps.
   * An agent that has already reached the goal is not marked again. */
  function drawTimeMarks(ctx, gridX, route, map, g, times) {
    const arrival = arrivalSteps(route, map.goal);
    const radius = Math.max(5, Math.min(10, g.cell * 0.32));
    times.forEach((time, markIndex) => {
      const frame = frameAt(route, time);
      const shown = frame.map((position, agent) => (time > 0 && time >= arrival[agent] ? null : position));
      const centers = circleCenters(gridX, shown, g, Math.min(8, g.cell * 0.26));
      centers.forEach((center, agent) => {
        if (!center) return;
        drawNumberedCircle(ctx, center[0], center[1], radius,
          AGENT_COLORS[agent % AGENT_COLORS.length], String(markIndex), false);
      });
    });
  }

  /* Positions of all agents at one step, drawn on both maps. */
  function drawStepPositions(ctx, gridX, route, g, time) {
    const frame = frameAt(route, time);
    const radius = Math.max(7, Math.min(12.5, g.cell * 0.4));
    const centers = circleCenters(gridX, frame, g, Math.min(10, g.cell * 0.32));
    centers.forEach((center, agent) => {
      drawNumberedCircle(ctx, center[0], center[1], radius,
        AGENT_COLORS[agent % AGENT_COLORS.length], String(agent + 1), true);
    });
  }

  /* view: {mode: "full"} shows the complete route with time marks;
   *       {mode: "step", t} shows the positions at step t. */
  function draw(canvas, item, arm, view, labels) {
    const ratio = 2;
    if (canvas.width !== W * ratio || canvas.height !== H * ratio) {
      canvas.width = W * ratio;
      canvas.height = H * ratio;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = "#f8f8f6";
    ctx.fillRect(0, 0, W, H);
    const route = item.routes[arm];
    const g = geometry(item.map);
    drawMapPanel(ctx, item.map.height, GRID_XS[0], "height", g, labels);
    drawMapPanel(ctx, item.map.cover, GRID_XS[1], "cover", g, labels);
    const steps = pairSteps(item);
    if (view.mode === "step") {
      for (const gridX of GRID_XS) {
        drawPaths(ctx, gridX, route, g, lastStep(route), 0.28);
        drawPaths(ctx, gridX, route, g, view.t, 1);
        drawStartGoal(ctx, gridX, item.map, g);
        drawStepPositions(ctx, gridX, route, g, view.t);
      }
    } else {
      for (const gridX of GRID_XS) {
        drawPaths(ctx, gridX, route, g, lastStep(route), 1);
        drawStartGoal(ctx, gridX, item.map, g);
      }
      drawTimeMarks(ctx, GRID_XS[1], route, item.map, g, markTimes(steps));
    }
  }

  /* One small map with one route, for the explanation on the start page. `example.panel`
   * says which map is shown ("height" or "cover"); as in the items, time marks are drawn on
   * the cover map only. */
  const EXAMPLE = { size: 300, pad: 8, top: 30, marks: 5 };
  const EXAMPLE_WIDTH = EXAMPLE.size + 2 * EXAMPLE.pad;
  const EXAMPLE_HEIGHT = EXAMPLE.top + EXAMPLE.size + EXAMPLE.pad;

  function drawExample(canvas, example, arm, labels) {
    const ratio = 2;
    if (canvas.width !== EXAMPLE_WIDTH * ratio || canvas.height !== EXAMPLE_HEIGHT * ratio) {
      canvas.width = EXAMPLE_WIDTH * ratio;
      canvas.height = EXAMPLE_HEIGHT * ratio;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = "#f8f8f6";
    ctx.fillRect(0, 0, EXAMPLE_WIDTH, EXAMPLE_HEIGHT);
    const route = example.routes[arm];
    const g = geometry(example.map, EXAMPLE.size, EXAMPLE.top);
    g.compact = true;
    const kind = example.panel === "height" ? "height" : "cover";
    drawMapPanel(ctx, example.map[kind], EXAMPLE.pad, kind, g, labels);
    drawPaths(ctx, EXAMPLE.pad, route, g, lastStep(route), 1);
    drawStartGoal(ctx, EXAMPLE.pad, example.map, g);
    if (kind === "cover") {
      const steps = Math.max(...Object.values(example.routes).map(lastStep));
      drawTimeMarks(ctx, EXAMPLE.pad, route, example.map, g, markTimes(steps, EXAMPLE.marks));
    }
  }

  window.RouteRender = { draw, drawExample, pairSteps, markTimes, AGENT_COLORS, PALETTES };
})();
