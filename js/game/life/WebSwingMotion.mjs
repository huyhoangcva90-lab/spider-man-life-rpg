export const SWING_CYCLE = 9;
export const LIFE_HERO_SCALE = 1.15;
export const SWING_PHASES = Object.freeze({ shoot:1.7, swing:2.25, release:5.45, flip:6, land:7.8 });
// Defaults match the native Classic atlas. The renderer passes its actual anchors
// and clip durations, so actor scale/rotation and the tether share one transform.
// Hold the overhead-grip setup frame of the source swing attack; never run its
// attack timeline, hit events or later kicking frames in a life scene.
export const LIFE_SWING_CLIP = 'Attackswinging';
export const NATIVE_SWING_ANCHOR = Object.freeze([1,-71]);
export const CITY_TETHER = Object.freeze({ x: 600, y: 38, radius: 282, block: 1000 });

export function spritePoint(pose, point, scale = LIFE_HERO_SCALE) {
  const c = Math.cos(pose.angle || 0), s = Math.sin(pose.angle || 0);
  return { x:pose.x + scale * (point[0] * c - point[1] * s), y:pose.y + scale * (point[0] * s + point[1] * c) };
}

function hermite(a, b, va, vb, time, duration) {
  const u = time / duration, u2 = u * u, u3 = u2 * u;
  return { value:(2*u3-3*u2+1)*a + (u3-2*u2+u)*duration*va + (-2*u3+3*u2)*b + (u3-u2)*duration*vb,
    velocity:((6*u2-6*u)*a + (3*u2-4*u+1)*duration*va + (-6*u2+6*u)*b + (3*u2-2*u)*duration*vb)/duration };
}

function suspended(theta, angularVelocity, anchor, scale) {
  const angle = -theta * .35, angular = -angularVelocity * .35;
  const local = spritePoint({x:0,y:0,angle},anchor,scale);
  const { x, y, radius } = CITY_TETHER;
  const grip = {x:x + Math.sin(theta)*radius, y:y + Math.cos(theta)*radius};
  return { x:grip.x-local.x, y:grip.y-local.y, angle, grip,
    vx:radius*Math.cos(theta)*angularVelocity + local.y*angular,
    vy:-radius*Math.sin(theta)*angularVelocity - local.x*angular };
}

// This is presentation motion, with no physics collision or gameplay callbacks.
// Match outgoing/incoming velocities before release, then follow a ballistic arc.
export function webSwingPose(seconds = 0, stationary = false, {
  swingAnchor = NATIVE_SWING_ANCHOR, scale = LIFE_HERO_SCALE, flipDuration = .26, landDuration = .24
} = {}) {
  const total = Math.max(0, Number(seconds) || 0);
  if (stationary) return {x:200,y:350,clip:'Idle',action:'Idle',clipTime:total,angle:0};
  const t = total % SWING_CYCLE, offset = Math.floor(total/SWING_CYCLE)*CITY_TETHER.block;
  const start = suspended(-1,.38,swingAnchor,scale), end = suspended(.87,.59,swingAnchor,scale);
  const flightDuration = SWING_PHASES.land-SWING_PHASES.release;
  const ax = 2*(1128-end.x-end.vx*flightDuration)/(flightDuration*flightDuration);
  const gravity = 2*(350-end.y-end.vy*flightDuration)/(flightDuration*flightDuration);
  let pose;
  if (t < SWING_PHASES.shoot) {
    const run = hermite(140,260,0,90,t,SWING_PHASES.shoot);
    pose = {x:run.value,y:350,clip:'Sprint',action:'Rooftop Run',clipTime:t};
  } else if (t < SWING_PHASES.swing) {
    const elapsed=t-SWING_PHASES.shoot, duration=SWING_PHASES.swing-SWING_PHASES.shoot;
    pose = {x:hermite(260,start.x,90,start.vx,elapsed,duration).value,
      y:hermite(350,start.y,-350,start.vy,elapsed,duration).value,
      clip:'Powerair1',action:'Web Shoot',clipTime:elapsed,loopClip:false,
      web:{x:CITY_TETHER.x,y:CITY_TETHER.y,amount:Math.min(1,elapsed/.24)}};
  } else if (t < SWING_PHASES.release) {
    const elapsed=t-SWING_PHASES.swing;
    const theta=hermite(-1,.87,.38,.59,elapsed,SWING_PHASES.release-SWING_PHASES.swing);
    const body=suspended(theta.value,theta.velocity,swingAnchor,scale);
    pose = {...body,clip:LIFE_SWING_CLIP,action:'Swing',clipTime:0,loopClip:false,web:{x:CITY_TETHER.x,y:CITY_TETHER.y,amount:1}};
  } else if (t < SWING_PHASES.land) {
    const flight=t-SWING_PHASES.release;
    const released= t < SWING_PHASES.flip;
    const flipping= !released && t < SWING_PHASES.flip+flipDuration;
    pose = {x:end.x+end.vx*flight+.5*ax*flight*flight,y:end.y+end.vy*flight+.5*gravity*flight*flight,
      clip:released?'Jump':flipping?'Jumpapex':'Jumpfall',action:released?'Release':flipping?'Air Flip':'Landing',
      clipTime:released?flight:flipping?t-SWING_PHASES.flip:t-SWING_PHASES.flip-flipDuration,loopClip:false,
      ...(released?{releasedWeb:{fromX:end.grip.x,fromY:end.grip.y,toX:CITY_TETHER.x,toY:CITY_TETHER.y,fraction:flight/(SWING_PHASES.flip-SWING_PHASES.release)}}:{})};
  } else if (t < SWING_PHASES.land+landDuration) {
    const elapsed=t-SWING_PHASES.land;
    pose = {x:hermite(1128,1140,end.vx+ax*flightDuration,0,elapsed,landDuration).value,y:350,
      clip:'Land',action:'Landing',clipTime:elapsed,loopClip:false};
  } else pose = {x:1140,y:350,clip:'Idle',action:'Idle',clipTime:t-SWING_PHASES.land-landDuration};
  return {angle:0,...pose,x:pose.x+offset,
    ...(pose.grip?{grip:{x:pose.grip.x+offset,y:pose.grip.y}}:{}),
    ...(pose.web?{web:{...pose.web,x:pose.web.x+offset}}:{}),
    ...(pose.releasedWeb?{releasedWeb:{...pose.releasedWeb,fromX:pose.releasedWeb.fromX+offset,toX:pose.releasedWeb.toX+offset}}:{})};
}
