import type { FaceMetricBreakdown, Point3D } from "@/lib/types";

function distance(a: Point3D, b: Point3D) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function normalize(value: number, min: number, max: number) {
  return clamp((value - min) / (max - min));
}

function angle(a: Point3D, b: Point3D) {
  return Math.atan2(b.y - a.y, b.x - a.x);
}

function round(value: number) {
  return Math.round(value * 10) / 10;
}

export function buildFaceMetrics(landmarks: Point3D[]) {
  const faceWidth = distance(landmarks[234], landmarks[454]);
  const faceHeight = distance(landmarks[10], landmarks[152]);
  const jawWidth = distance(landmarks[172], landmarks[397]);
  const nose = landmarks[1];

  const symmetryPairs: Array<[number, number]> = [
    [33, 263],
    [61, 291],
    [70, 300],
    [159, 386],
    [172, 397],
  ];

  const symmetry =
    symmetryPairs.reduce((total, [left, right]) => {
      const leftDistance = distance(landmarks[left], nose);
      const rightDistance = distance(landmarks[right], nose);
      const imbalance =
        Math.abs(leftDistance - rightDistance) /
        Math.max(leftDistance, rightDistance, 0.0001);
      return total + (1 - clamp(imbalance, 0, 1));
    }, 0) / symmetryPairs.length;

  const eyeTilt =
    (angle(landmarks[33], landmarks[133]) + angle(landmarks[362], landmarks[263])) /
    2;

  const widthRatio = faceWidth / faceHeight;
  const jawRatio = jawWidth / faceWidth;
  const mouthBalance =
    1 -
    clamp(
      Math.abs(distance(landmarks[61], nose) - distance(landmarks[291], nose)) /
        Math.max(distance(landmarks[61], nose), distance(landmarks[291], nose), 0.0001),
    );

  const structure =
    normalize(widthRatio, 0.62, 0.88) * 0.45 +
    normalize(jawRatio, 0.66, 0.97) * 0.55;

  const harmony = symmetry * 0.72 + mouthBalance * 0.28;
  const presence = normalize(eyeTilt, -0.12, 0.22);

  const composite =
    harmony * 0.34 +
    structure * 0.28 +
    presence * 0.18 +
    normalize(widthRatio, 0.6, 0.9) * 0.1 +
    normalize(jawRatio, 0.65, 1) * 0.1;

  const overallScore = round(54 + composite * 41);

  const metrics: FaceMetricBreakdown = {
    symmetry: round(symmetry * 100),
    structure: round(structure * 100),
    harmony: round(harmony * 100),
    presence: round(presence * 100),
    widthRatio: round(widthRatio),
    jawRatio: round(jawRatio),
    eyeTilt: round((eyeTilt * 180) / Math.PI),
  };

  const verdict =
    overallScore >= 86
      ? "Apex presence"
      : overallScore >= 78
        ? "Main character energy"
        : overallScore >= 70
          ? "Sharp form"
          : overallScore >= 62
            ? "Solid frame"
            : "Early heat";

  return { overallScore, verdict, metrics };
}
