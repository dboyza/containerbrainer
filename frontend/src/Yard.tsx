import type { Module } from "./api";
import { two } from "./Load";

/**
 * The course as a container yard, drawn in isometric projection from the learner's
 * own record: one container per module, one lane per phase, in the phase's paint.
 * The module to continue with hangs from the crane.
 */

export type YardModule = Pick<Module, "id" | "title" | "phase"> & {
  done: number;
  total: number;
};

type Solid = {
  x: number;
  y: number;
  z: number;
  l: number;
  w: number;
  h: number;
};

const UNIT = 41;
const LENGTH = 3.1;
const WIDTH = 1.3;
const HEIGHT = 1.28;
const LANE = 2.45;
const LANES = 6;
const BEAM = 6;
const YARD_LENGTH = 3 * (LENGTH + 0.22);

const at = (x: number, y: number, z = 0): [number, number] => [
  462 + (x - y) * UNIT * 0.87,
  146 + (x + y) * UNIT * 0.44 - z * UNIT,
];
const point = (x: number, y: number, z = 0) =>
  at(x, y, z)
    .map((value) => value.toFixed(1))
    .join(",");
const face = (...corners: [number, number, number][]) =>
  corners.map((corner) => point(...corner)).join(" ");

function faces({ x, y, z, l, w, h }: Solid) {
  const [far, near, top] = [x + l, y + w, z + h];
  return {
    side: face([x, near, z], [far, near, z], [far, near, top], [x, near, top]),
    end: face([far, y, z], [far, near, z], [far, near, top], [far, y, top]),
    top: face([x, y, top], [far, y, top], [far, near, top], [x, near, top]),
  };
}

/** A plain painted beam or leg of the crane. */
function Beam(solid: Solid) {
  const shape = faces(solid);
  return (
    <>
      <polygon points={shape.side} fill="#e0a512" />
      <polygon points={shape.end} fill="#9c6c00" />
      <polygon points={shape.top} fill="#ffd970" />
    </>
  );
}

function Container({
  module,
  x,
  y,
  z,
  tone,
  order,
  onOpen,
}: {
  module: YardModule;
  x: number;
  y: number;
  z: number;
  tone: string;
  order: number;
  onOpen: () => void;
}) {
  const shape = faces({ x, y, z, l: LENGTH, w: WIDTH, h: HEIGHT });
  const [far, near, top] = [x + LENGTH, y + WIDTH, z + HEIGHT];
  const rib = (index: number) => x + 0.22 + index * 0.2;
  // Ribs start after the number, which needs a calm ground.
  const ribs = Array.from({ length: 14 }, (_, index) => index).filter(
    (index) => rib(index) > x + 1.02,
  );
  const upright = (px: number, inset = 0.13) =>
    `M${point(px, near, z + inset)}L${point(px, near, top - inset)}`;
  const rod = (py: number) =>
    `M${point(far, py, z + 0.08)}L${point(far, py, top - 0.08)}`;
  const [nx, ny] = at(x + 0.16, near, z + 0.36);
  return (
    <g
      className={`yard-box paint-${module.phase} ${tone}`}
      style={{ animationDelay: `${order * 18}ms` }}
      onClick={onOpen}
    >
      <title>{`${two(module.id)} ${module.title}: ${module.done} of ${module.total} practiced`}</title>
      <polygon className="yard-side" points={shape.side} />
      <polygon className="yard-end" points={shape.end} />
      <polygon className="yard-top" points={shape.top} />
      <path
        className="yard-ribs"
        d={ribs.map((i) => upright(rib(i))).join("")}
      />
      <path
        className="yard-ribs lit"
        d={ribs.map((i) => upright(rib(i) + 0.06)).join("")}
      />
      <path
        className="yard-ribs"
        d={Array.from({ length: 9 }, (_, i) => x + 0.35 + i * 0.3)
          .map(
            (px) =>
              `M${point(px, y + 0.12, top)}L${point(px, near - 0.12, top)}`,
          )
          .join("")}
      />
      <path
        className="yard-seam"
        d={`${rod(y + WIDTH / 2)}M${point(x, near, z + 0.1)}L${point(far, near, z + 0.1)}`}
      />
      <path
        className="yard-rod"
        d={[0.2, 0.45, 0.85, 1.1].map((py) => rod(y + py)).join("")}
      />
      <path
        className="yard-edge"
        d={`M${point(x, near, top)}L${point(far, near, top)}L${point(far, y, top)}`}
      />
      <text
        className="yard-number"
        transform={`matrix(.87 .44 0 1 ${nx.toFixed(1)} ${ny.toFixed(1)})`}
      >
        {two(module.id)}
      </text>
    </g>
  );
}

export function Yard({
  modules,
  next,
  fresh,
  onOpen,
}: {
  modules: YardModule[];
  /** The module to continue with. */
  next?: number;
  /** A new learner sees the whole yard in full paint. */
  fresh: boolean;
  onOpen: (module: YardModule) => void;
}) {
  const lanes = Array.from({ length: LANES }, (_, index) => {
    const phase = LANES - 1 - index;
    const y = index * LANE;
    const boxes = modules
      .filter((module) => module.phase === phase)
      .map((module, slot) => ({
        module,
        x: (slot % 3) * (LENGTH + 0.22),
        z: slot < 3 ? 0 : HEIGHT,
      }));
    return { phase, y, boxes };
  });
  const edge = LANES * LANE;
  let order = 0;
  return (
    <svg className="yard" viewBox="-30 40 890 600" aria-hidden="true">
      <polygon
        className="yard-floor"
        points={face(
          [-1.7, -1, 0],
          [YARD_LENGTH + 1.5, -1, 0],
          [YARD_LENGTH + 1.5, edge + 0.3, 0],
          [-1.7, edge + 0.3, 0],
        )}
      />
      <path
        className="yard-lines"
        d={lanes
          .map(
            ({ y }) =>
              `M${point(-1.5, y - 0.55)}L${point(YARD_LENGTH + 1.3, y - 0.55)}`,
          )
          .join("")}
      />
      {lanes.map(({ phase, y, boxes }) => {
        const lifted = boxes.find(({ module }) => module.id === next);
        const shadowed = boxes.filter(({ z }) => z === 0);
        const raised = lifted
          ? { x: lifted.x, z: boxes.length > 1 ? 3.35 : 2.35 }
          : null;
        return (
          <g key={phase}>
            {shadowed.map(({ module, x }) => (
              <polygon
                key={module.id}
                className="yard-shadow"
                points={face(
                  [x - 0.05, y, 0],
                  [x + LENGTH + 0.45, y, 0],
                  [x + LENGTH + 0.45, y + WIDTH + 0.5, 0],
                  [x - 0.05, y + WIDTH + 0.5, 0],
                )}
              />
            ))}
            {raised && (
              <Beam x={-0.85} y={y + 0.1} z={0} l={0.24} w={0.24} h={BEAM} />
            )}
            {boxes
              .filter((box) => box !== lifted)
              .sort((a, b) => a.z - b.z || a.x - b.x)
              .map(({ module, x, z }) => (
                <Container
                  key={module.id}
                  module={module}
                  x={x}
                  y={y}
                  // A box above the lifted one's slot settles into it.
                  z={lifted?.z === 0 && lifted.x === x ? 0 : z}
                  tone={
                    module.total > 0 && module.done === module.total
                      ? "loaded"
                      : fresh
                        ? "fresh"
                        : "waiting"
                  }
                  order={order++}
                  onOpen={() => onOpen(module)}
                />
              ))}
            {lifted && raised && (
              <>
                <Beam
                  x={YARD_LENGTH + 0.5}
                  y={y + 0.1}
                  z={0}
                  l={0.24}
                  w={0.24}
                  h={BEAM}
                />
                <g className="yard-load">
                  <Container
                    module={lifted.module}
                    x={raised.x}
                    y={y}
                    z={raised.z}
                    tone="lifted"
                    order={order++}
                    onOpen={() => onOpen(lifted.module)}
                  />
                  <Beam
                    x={raised.x + 0.1}
                    y={y + 0.5}
                    z={raised.z + HEIGHT}
                    l={LENGTH - 0.2}
                    w={0.3}
                    h={0.16}
                  />
                </g>
                <path
                  className="yard-cable"
                  d={[0.75, LENGTH - 0.75]
                    .map(
                      (dx) =>
                        `M${point(raised.x + dx, y + 0.65, raised.z + HEIGHT + 0.16)}L${point(raised.x + LENGTH / 2 + (dx < 1 ? -0.4 : 0.4), y + 0.65, BEAM)}`,
                    )
                    .join("")}
                />
                <Beam
                  x={-0.95}
                  y={y + 0.1}
                  z={BEAM}
                  l={YARD_LENGTH + 1.8}
                  w={0.3}
                  h={0.32}
                />
                <Beam
                  x={raised.x + LENGTH / 2 - 0.5}
                  y={y + 0.02}
                  z={BEAM - 0.1}
                  l={1}
                  w={0.62}
                  h={0.5}
                />
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
