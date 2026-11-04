import { Vector3 } from "three";

/** Latitude/longitude → point sur une sphère, cohérent avec le placage UV de THREE.SphereGeometry. */
export function latLngToVector3(lat: number, lng: number, radius = 1): Vector3 {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  return new Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

/** Points d'un arc « en vol » entre deux positions, soulevé proportionnellement à la distance. */
export function arcPoints(from: Vector3, to: Vector3, radius = 1, segments = 64): Vector3[] {
  const a = from.clone().normalize();
  const b = to.clone().normalize();
  const angle = a.angleTo(b);
  const lift = 0.06 + angle * 0.22;
  const points: Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    // interpolation sphérique (slerp) puis élévation en cloche
    const s = Math.sin(angle);
    const p = a
      .clone()
      .multiplyScalar(Math.sin((1 - t) * angle) / s)
      .add(b.clone().multiplyScalar(Math.sin(t * angle) / s))
      .normalize()
      .multiplyScalar(radius * (1 + lift * Math.sin(Math.PI * t)));
    points.push(p);
  }
  return points;
}
