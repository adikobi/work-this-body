import type { Exercise } from "./exercises";
import type { Motion, Pose } from "./rig";

// [torso, thighR, shinR, thighL, shinL, upperArmR, foreR, upperArmL, foreL]
const f = (...keys: Pose[]): Motion => ({ front: true, pin: { joint: "hip", x: 100, y: 84 }, keys });
const arms = (u: number, l = u): Pose => [180, 8, 8, -8, -8, u, l, -u, -l];
const front: Record<string, Motion> = {
  "lateral-raise": f(arms(10), arms(88)),
  "arm-circles": f(arms(74), arms(106)),
  "raise-side-opens": f(arms(10), arms(172), arms(90)),
  "wall-angels": f(arms(90, 180), arms(155, 175)),
  "step-jacks": f([180,3,3,-3,-3,8,8,-8,-8], [180,22,22,-22,-22,165,175,-165,-175]),
  "step-touch": f([180,24,24,-3,-3,30,60,-30,-60], [180,3,3,-3,-3,20,50,-20,-50], [180,3,3,-24,-24,30,60,-30,-60], [180,3,3,-3,-3,20,50,-20,-50]),
  "sumo-squat": f([180,22,18,-22,-18,20,-100,-20,100], [180,68,-4,-68,4,20,-100,-20,100]),
  "standing-side-bend": f([180,8,8,-8,-8,170,175,-35,35], [205,8,8,-8,-8,-155,-135,-35,35]),
};
export const motionOf = (e: Exercise) => front[e.id] ?? e.motion;
