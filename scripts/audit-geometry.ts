import { classicWorks } from '../src/classicWorks';
import { expandedWorks } from '../src/expandedWorks';

type Point = { x: number; y: number };
const failures: string[] = [];
let totalSteps = 0;
let diagrammedSteps = 0;
let invalidSteps = 0;

function validPoint(point: Point): boolean {
  return Number.isFinite(point.x) && Number.isFinite(point.y)
    && point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1;
}

function polygonArea(points: Point[]): number {
  return Math.abs(points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length];
    return sum + point.x * next.y - next.x * point.y;
  }, 0)) / 2;
}

const catalogWorks = [...classicWorks, ...expandedWorks];

for (const work of catalogWorks) {
  if (!work.steps.length) failures.push(`${work.id}: no folding steps`);
  work.steps.forEach((step, index) => {
    totalSteps += 1;
    if (!step.geometry) return;
    diagrammedSteps += 1;
    const geometry = step.geometry;
    const prefix = `${work.id} / step ${index + 1} (${step.title})`;
    let valid = true;

    if (geometry.schemaVersion !== 1 || geometry.coordinateSystem !== 'normalized-0-1') {
      failures.push(`${prefix}: unsupported geometry schema or coordinate system`);
      valid = false;
    }
    if (!Array.isArray(geometry.paperPolygon) || geometry.paperPolygon.length < 3
      || geometry.paperPolygon.some(point => !validPoint(point))
      || polygonArea(geometry.paperPolygon) <= 1e-6) {
      failures.push(`${prefix}: invalid paper polygon`);
      valid = false;
    }
    const creaseIds = new Set<string>();
    for (const crease of geometry.creases) {
      if (!crease.id || creaseIds.has(crease.id)
        || !validPoint(crease.start) || !validPoint(crease.end)
        || (crease.start.x === crease.end.x && crease.start.y === crease.end.y)
        || !['valley', 'mountain', 'reverse'].includes(crease.fold)) {
        failures.push(`${prefix}: invalid or duplicate crease "${crease.id}"`);
        valid = false;
      }
      creaseIds.add(crease.id);
    }
    if (!valid) invalidSteps += 1;
  });
}

console.log(`Origami geometry audit: ${catalogWorks.length} works, ${totalSteps} steps`);
console.log(`Diagrammed: ${diagrammedSteps}/${totalSteps}; missing diagrams: ${totalSteps - diagrammedSteps}`);
if (failures.length) {
  console.error(`Geometry errors: ${failures.length}`);
  failures.forEach(failure => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log('All registered geometry passed structural validation.');
}
