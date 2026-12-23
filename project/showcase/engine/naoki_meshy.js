import { naokiPerformance } from "./naoki_face.js";

// Positions are in the two-metre Meshy rest mesh, before skinning.
// Preserve the supplied artwork at neutral and mask features only during acting.
export function attachNaokiActing(material, opts = {}) {
  const { pbrLinear = false, keepOriginalScan = false, restScale = 1.0 } = opts;
  const expression = { value: new Float32Array(4) };
  const speech = { value: new Float32Array(4) };
  const gaze = { value: new Float32Array(4) };
  const mood = { value: new Float32Array(4) };
  const extra = { value: new Float32Array(4) };
  const browLift = { value: 0 };
  const base = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey;
  const rsKey = Number(restScale || 1).toFixed(4);
  material.customProgramCacheKey = () =>
    `${pbrLinear ? "naoki-meshy-pbr-face-v1" : "naoki-meshy-face-v2"}-${rsKey}${prevKey ? `-${prevKey()}` : ""}`;
  material.onBeforeCompile = (shader, renderer) => {
    base.call(material, shader, renderer);
    shader.uniforms.expression = expression;
    shader.uniforms.mood = mood;
    shader.uniforms.speech = speech;
    shader.uniforms.gaze = gaze;
    shader.uniforms.extra = extra;
    shader.uniforms.browLift = browLift;
    const rs = Number(restScale || 1).toFixed(6);
    shader.vertexShader = "varying vec3 restPoint; uniform float browLift; uniform vec4 extra;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", `#include <begin_vertex>
      restPoint = position * ${rs};
      float brow = length((vec2(abs(restPoint.x),restPoint.y)-vec2(.177,1.487))/vec2(.133,.069));
      float browMask = (1.-smoothstep(.45,1.,brow))*smoothstep(.18,.29,restPoint.z);
      float innerTilt = clamp((.18-abs(restPoint.x))*8.,-1.,1.);
      float asymTilt = restPoint.x >= 0. ? 1. : -1.;
      transformed.y += (browLift + extra.x*innerTilt + extra.y*asymTilt)*browMask/max(.001,${rs});`);
    const flattenBlock = keepOriginalScan ? "" : /* glsl */ `
      if (restPoint.y < 1.05 && paint.b > paint.r + .14 && paint.g > paint.r+.06) {
        bool sleeve = abs(restPoint.x) > .245 && restPoint.y > .53;
        if (sleeve || (paint.b > .61 && paint.r < .55)) {
          paint = mix(paint,vec3(.395,.657,.895),sleeve ? .98 : .72);
        }
      }
      if (paint.r > .70 && paint.r > paint.g+.09 && paint.g > paint.b+.19)
        paint = mix(paint,vec3(.95,.745,.35),.80);
      if (paint.r > .71 && paint.g > .45 && paint.g > paint.b && paint.b > .39 &&
          (restPoint.y < 1.02 || restPoint.y > 1.44))
        paint = mix(paint,vec3(.98,.763,.66),.76);
      if (restPoint.y > 1.57 && paint.r < .36 && paint.g < .32)
        paint = mix(paint,vec3(.252,.19,.195),.76);
      // Soften occlusion baked into the wrists, retaining the fingertip creases.
      if (abs(restPoint.x) > .35 && restPoint.y < .60 && paint.r > paint.g+.12 && paint.b > paint.g*.64) {
        float wrist = smoothstep(.465,.523,restPoint.y);
        paint = mix(paint,vec3(.98,.763,.66),.24+.68*wrist);
      }
      // Remove baked shadows between the legs while retaining toe lines.
      if (restPoint.y < .37 && paint.r > paint.g+.1 && paint.r > paint.b+.09)
        paint = mix(paint,vec3(.98,.763,.66),.94*smoothstep(.046,.096,restPoint.y));
      // Keep the original toe marks only on the front of the foot.
      // UV gutters on the shin and heel otherwise look like extra toes.
      if ((restPoint.y < .238 || (restPoint.y < .379 && paint.b < .58)) && abs(restPoint.x) > .068) {
        float toe = smoothstep(.055,.095,restPoint.z)*(1.-smoothstep(.047,.084,restPoint.y));
        paint = mix(vec3(.98,.763,.66),paint,toe);
      }
      if (abs(restPoint.x)>.35 && restPoint.y < .568+.36*(abs(restPoint.x)-.44))
        paint = vec3(.95,.745,.35);`;
    const skinLit = keepOriginalScan ? "vec3(.882,.608,.488)" : "vec3(.98,.763,.66)";
    const lidSkinExpr = keepOriginalScan
      ? "mix(vec3(.845,.565,.455),vec3(.892,.618,.498),smoothstep(-.55,.65,eye.y))"
      : skinLit;
    const eyeCenter = keepOriginalScan ? "vec2(.179,1.307)" : "vec2(.181,1.31)";
    const eyeRadius = keepOriginalScan ? "vec2(.102,.103)" : "vec2(.108,.115)";
    const bareMix = keepOriginalScan ? "0.0" : "bare";
    shader.fragmentShader = "varying vec3 restPoint; uniform vec4 expression, mood, speech, gaze, extra;\n" +
      shader.fragmentShader.replace("#include <color_fragment>", /* glsl */ `
      #include <color_fragment>
      vec3 paint = ${pbrLinear ? "pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2))" : "diffuseColor.rgb"};
      ${flattenBlock}
      diffuseColor.rgb = paint;
      if (restPoint.z > .19 && restPoint.y > 1.025) {
        vec2 p = vec2(abs(restPoint.x),restPoint.y);
        vec3 skin = ${skinLit};
        vec3 ink = vec3(.21,.095,.078);
        vec2 eye = (p - ${eyeCenter})/${eyeRadius};
        vec3 lidSkin = ${lidSkinExpr};
        float isSkinPaint = smoothstep(.07, .16, paint.r - paint.b) * smoothstep(.34, .48, paint.r);
        float eyeSocket = mix(1.0, 1.0 - isSkinPaint, smoothstep(.48, .84, length(eye)));
        float closed = restPoint.x > 0. ? expression.x : expression.y;
        float edge = (1.-smoothstep(.92,1.03,length(eye))) * eyeSocket;
        float lid = .04 + (.23-.31*mood.y)*(1.-eye.x*eye.x) + mood.x*.48*eye.x;
        float limit = mix(1.15,lid,closed);
        float cover = smoothstep(limit-.06,limit+.05,eye.y);
        float line = 1.-smoothstep(.025,.095,abs(eye.y-limit));
        // The scan has a narrow UV seam across the bridge and below the lip.
        // Blend only bare skin in rest space, outside brow, eye and mouth ink.
        vec2 bridge = (p-vec2(0.,1.436))/vec2(.084,.154);
        vec2 chin = (p-vec2(0.,1.068))/vec2(.112,.032);
        float bare = 1.-smoothstep(.84,1.,min(length(bridge),length(chin)));
        vec3 color = mix(paint,skin,${bareMix});
        vec2 pupilScale = vec2(.44, .51) * (1. - .18 * mood.z);
        vec2 pupil = eye - vec2(-.14 + sign(restPoint.x)*gaze.x*.32,gaze.y*.28);
        if (length(gaze.xy) > .001 || mood.z > .05) {
          float pd = length(pupil / pupilScale);
          float iris = 1. - smoothstep(.92, 1.04, pd);
          vec3 irisTone = mix(vec3(.085,.038,.028), vec3(.24,.115,.075), smoothstep(.46, .95, pd));
          float glint1 = 1. - smoothstep(.13, .22, length((pupil / pupilScale) - vec2(-.30, .32)));
          float glint2 = 1. - smoothstep(.07, .14, length((pupil / pupilScale) - vec2(.24, -.26)));
          irisTone = mix(irisTone, vec3(.98,.97,.96), clamp(glint1 * .92 + glint2 * .45, 0., 1.) * iris);
          vec3 sclera = mix(vec3(.965,.958,.95), irisTone, iris);
          color = mix(color, sclera, (1.-smoothstep(.70,.80,length(eye*vec2(1.02,1.08)))) * eyeSocket);
        }
        // Starburst eye sparkle catchlight for amazed/awe expressions
        if (extra.w > .02) {
          float sp1 = 1.-smoothstep(.10,.20,length(pupil - vec2(-.14, .18)));
          float sp2 = 1.-smoothstep(.05,.12,length(pupil - vec2(.16, -.12)));
          color = mix(color, vec3(1.0), clamp((sp1 + .7*sp2)*extra.w, 0., 1.) * (1.-smoothstep(.75,.85,length(eye))) * eyeSocket);
        }
        float lower = restPoint.x > 0. ? gaze.z : gaze.w;
        float bottom = -1.1 + lower*1.12;
        cover = max(cover,1.-smoothstep(bottom-.05,bottom+.04,eye.y));
        line = max(line, (1.-smoothstep(.02,.08,abs(eye.y-bottom)))*lower);
        color = mix(color,lidSkin,edge*max(cover,smoothstep(.85,1.,closed)));
        color = mix(color,ink,edge*line*smoothstep(0.,.25,max(closed,lower)));
        vec2 cheek = (p-vec2(.227,1.16))/vec2(.082,.046);
        color = mix(color,vec3(.98,.39,.36),mood.w*.65*(1.-smoothstep(.6,1.25,length(cheek))));
        vec2 tear = (p-vec2(.205,1.171))/vec2(.031,.043);
        color = mix(color,vec3(.65,.88,1.),smoothstep(.52,.78,mood.y)*(1.-smoothstep(.75,1.,length(tear))));
        float rimSheen = smoothstep(.15,.48,mood.y)*(1.-smoothstep(.55,.85,mood.y));
        color = mix(color,vec3(.92,.96,1.),.55*rimSheen*(1.-smoothstep(.16,.34,length(eye-vec2(-.22,-.58))))*eyeSocket);
        vec2 mouth = p-vec2(0.,1.137);
        float open = expression.z;
        float frown = expression.w;
        float tongueOut = extra.z;
        float blend = smoothstep(.015,.2,max(speech.x,max(open,max(frown,tongueOut))));
        float w = mix(.086,.054,mood.z)+.012*speech.y;
        float u = mouth.x/w;
        float v = mouth.y - (.024-.045*frown-.021*speech.z)*(u*u-.5)-speech.w*restPoint.x*.18;
        float h = .006 + max(open, tongueOut*.65)*.047*sqrt(max(0.,1.-u*u));
        float inside = (1.-smoothstep(h-.003,h+.003,abs(v)))*(1.-smoothstep(.94,1.04,u));
        vec3 lips = mix(vec3(.34,.09,.08),vec3(.96,.44,.41),smoothstep(.005,.016,-v)*max(open, tongueOut*.5));
        lips = mix(lips,vec3(.99,.96,.91),max(mood.x,speech.y)*(1.-smoothstep(.007,.015,abs(v-.004))));
        float lipMask = 1.-smoothstep(.76,1.04,length((mouth - vec2(0., .010))/vec2(.154,.086)));
        float smileBand = 1.-smoothstep(.026,.054,abs(mouth.y-.012));
        float eraseAmt = max(inside, smileBand * smoothstep(.08, .30, max(open, max(frown, max(tongueOut, speech.x)))));
        vec3 mouthSkin = ${keepOriginalScan ? "vec3(.862,.585,.472)" : "skin"};
        color = mix(color,mix(mouthSkin,lips,inside),blend*lipMask*eraseAmt);
        if (tongueOut > .02) {
          vec2 tp = (mouth - vec2(0., -.024 - .014*tongueOut)) / vec2(.040, .048*tongueOut);
          float tShape = 1. - smoothstep(.88, 1.04, length(tp));
          float tEdge = (1. - smoothstep(.02, .12, abs(length(tp) - .94))) * smoothstep(.2, .8, tongueOut);
          float tCrease = (1. - smoothstep(0., .010, abs(mouth.x))) * smoothstep(-.1, .5, -tp.y) * tShape;
          vec3 tCol = mix(vec3(.94, .42, .44), vec3(.72, .22, .25), tCrease * .45);
          tCol = mix(tCol, ink, tEdge * .85);
          color = mix(color, tCol, tShape * smoothstep(.05, .3, tongueOut));
        }
        diffuseColor.rgb = ${pbrLinear ? "pow(max(color, vec3(0.0)), vec3(2.2))" : "color"};
      } else {
        diffuseColor.rgb = ${pbrLinear ? "pow(max(paint, vec3(0.0)), vec3(2.2))" : "paint"};
      }`);
  };
  return (clip, progress, time, face, mouth) => {
    const beat = (at,width) => Math.max(0,1-Math.abs(progress-at)/width);
    const pickup = clip.endsWith("_pickup");
    const catching = clip.endsWith("_catch");
    const surprise = catching ? beat(.13,.13) : pickup ? beat(.23,.18) : 0;
    const delight = pickup ? beat(.83,.16) : catching ? beat(.92,.08) :
      /cradle|high_arm_sway/.test(clip) ? beat(.54,.31) : 0;
    const reaction = !face && (surprise || delight)
      ? {"Mouth O":.57*surprise, Laugh:.42*delight, Smile:.52*delight} : null;
    const { eyes, lips } = naokiPerformance(clip, progress, time, face, mouth ?? reaction);
    browLift.value = face ? (face.browLift ?? 0) : .019*surprise+.009*delight;
    extra.value.set([
      face?.browTilt ?? 0,
      face?.browAsym ?? 0,
      face?.tongue ?? 0,
      face?.sparkle ?? 0,
    ]);
    const close = e => Math.max(e.Blink, e.SmileLid, e.Squint*.72, e.Angry*.78);
    const { Angry, Tears, Flush } = eyes.L;
    const cryOpen = face?.mood === "cry" ? Tears * .93 : 0;
    const fear = face?.mood === "fear" ? face.intensity : 0;
    const amount = (...keys) => Math.min(1,keys.reduce((v,k)=>v+(lips[k] || 0),0));
    const wide = amount("Mouth I","Mouth E","Mouth SZ","Grin","Snarl");
    const round = amount("Mouth O","Mouth U");
    const sharp = amount("Tatapan tajam");
    const grin = amount("Smile","Grin","Smirk.L","Smirk.R");
    const open = Math.min(1,Math.max(Angry*.55,cryOpen,fear*.72,
      amount("Jaw Open","Mouth A","Laugh","Tertawa") + .74*amount("Mouth O") +
      .5*amount("Mouth E","Jaw Mid","Mouth L","Quiver") + .39*amount("Mouth U") +
      .28*amount("Mouth TD","Mouth I","Grin","Snarl") + .15*amount("Mouth FV","Mouth SZ")));
    const consonant = amount("Mouth MBP","Mouth FV","Mouth TD","Mouth SZ","Mouth L");
    expression.value.set([Math.max(sharp*.7,close(eyes.L)),Math.max(sharp*.7,close(eyes.R)),
      open,Math.max(cryOpen,Angry,amount("Frown","Quiver"))]);
    mood.value.set([Math.max(Angry,sharp),Tears,Math.max(fear,round),Flush]);
    speech.value.set([Math.max(grin,consonant,wide,round),wide,Math.max(consonant,round),
      amount("Smirk.L")-amount("Smirk.R")]);
    const focus = Math.min(1,progress*6,(1-progress)*6);
    const down = /pickup|cradle|carry|lift_from_ball|book/.test(clip);
    const lookX = /_47_point$/.test(clip) ? -.85 : /_49_present$/.test(clip) ? .64 :
      pickup ? -.46 : catching ? .72*beat(.08,.14) : 0;
    const lookY = pickup ? -.83+.68*delight : down ? -.8 : catching ? Math.max(-.42,1-progress*6) : 0;
    const follow = face ? 0 : focus*(1-eyes.L.Blink);
    gaze.value.set([eyes.L.LookRight-eyes.L.LookLeft+follow*lookX,eyes.L.LookUp-eyes.L.LookDown+follow*lookY,
      1-(face?.blinkBotL ?? .9)/.9,1-(face?.blinkBotR ?? .9)/.9]);
  };
}


// Temporary world-space corrections keep the source animations reusable.
export function poseMeshyArms(bones, clip, phase, intensity = 0, isCat = false, contact = null) {
  const crawl = /_(walk_to_crawl|crawl_to_stand|feline)$/.test(clip);
  const raised = clip.endsWith("_high_arm_sway");
  const present = clip.endsWith("_49_present");
  if (isCat && !raised && !present) return;
  const pointing = clip.endsWith("_47_point");
  if (!contact && !pointing && !crawl && !raised && !present && !clip.startsWith("EX_")) return;
  if (!bones.has("Root") || ["L","R"].some(side =>
    ["UpperArm","Forearm","Hand"].some(part => !bones.has(part+side)))) return;
  const bone = name => bones.get(name).bone;
  const left = bone("UpperArmL");
  const point = b => b.getWorldPosition(b.position.clone());
  const lateral = point(left).sub(point(bone("UpperArmR")));
  lateral.y = 0;
  lateral.normalize();
  const up = lateral.clone().set(0,1,0);
  const forward = lateral.clone().cross(up);
  const height = point(left).y - point(bone("Root")).y;
  const mix = contact ? contact.mix : pointing ? Math.min(1,phase*4,(1-phase)*4) :
    crawl ? Math.min(1,Math.max(0,(.68-height)/.28)) : raised || present ? 1 : intensity;
  if (!mix) return;
  const saved = [];
  function aim(name, target) {
    const {bone:part,restQuat} = bones.get(name);
    saved.push([part,part.quaternion.clone()]);
    const parent = part.parent.getWorldQuaternion(part.quaternion.clone()).invert();
    target = target.clone().normalize().applyQuaternion(parent);
    // Start free gestures from bind roll so the sleeve doesn't twist shut.
    const base = ((raised || present || pointing || contact) && restQuat) || part.quaternion;
    const current = up.clone().applyQuaternion(base);
    const delta = part.quaternion.clone().setFromUnitVectors(current,target);
    part.quaternion.slerp(delta.multiply(base),mix);
  }
  for (const sign of [1,-1]) {
    const side = sign > 0 ? "L" : "R";
    const step = sign*Math.sin(phase*Math.PI*6);
    const direction = (x,y,z) => lateral.clone().multiplyScalar(sign*x).addScaledVector(up,y).addScaledVector(forward,z);
    if (contact) {
      if (!contact.arms[side]) continue;
      const [upper,lower,palm] = contact.arms[side];
      aim("UpperArm"+side,upper);
      aim("Forearm"+side,lower);
      aim("Hand"+side,palm);
      continue;
    }
    if (pointing) {
      if (side==="L") continue;
      const reach=direction(1,.24+.05*step,.33);
      for (const part of ["UpperArm","Forearm","Hand"]) aim(part+side,reach);
      continue;
    }
    if (present) {
      if (isCat && side === "R") continue; // Preserve the authored paw on hip.
      // Keep the original lift timing, with one continuous arc through the
      // elbow and palm. Let the opposite arm settle beside the waist.
      const shoulder = point(bone("UpperArm"+side));
      const elbow = point(bone("Forearm"+side));
      const wrist = point(bone("Hand"+side));
      const length = shoulder.distanceTo(elbow) + elbow.distanceTo(wrist);
      const lift = Math.max(-.5,Math.min(.8,(wrist.y-shoulder.y)/Math.max(.001,length)));
      if (side === "L") {
        // One reach axis prevents the elbow from folding against the lift.
        const reach = direction(.94,lift,.28);
        for (const part of ["UpperArm","Forearm","Hand"]) aim(part+side,reach);
      } else {
        aim("UpperArm"+side,direction(.72,-1,.18));
        aim("Forearm"+side,direction(-.38,-.86,.59));
        aim("Hand"+side,direction(-.28,-1,.25));
      }
      continue;
    }
    const upper = crawl ? direction(.15,-1,.14+step*.28) :
      raised ? direction(isCat ? 1.04 : .84,.78+step*.13,.2) : direction(.62,-.72,.35);
    const lower = crawl ? direction(.04,-1,.44+step*.3) :
      raised ? upper : direction(-.56,.6,1);
    aim("UpperArm"+side,upper);
    aim("Forearm"+side,lower);
    const wave = raised && !isCat ? direction(.65+.4*step,1,.19) : lower;
    aim("Hand"+side,crawl ? direction(0,-.32,1) : wave);
  }
  return () => { for (const [part,q] of saved) part.quaternion.copy(q); };
}

// Halo bones point along local +Y. Limit swing in forearm space, leaving
// palm roll intact. Fade in with elevation so hanging hands stay relaxed.
export function softenRaisedWrists(bones) {
  const saved = [];
  for (const side of ["L","R"]) {
    const upper = bones.get("UpperArm"+side)?.bone;
    const lower = bones.get("Forearm"+side)?.bone;
    const hand = bones.get("Hand"+side)?.bone;
    if (!upper || !lower || hand?.parent !== lower) continue;
    const shoulder = upper.getWorldPosition(upper.position.clone());
    const elbow = lower.getWorldPosition(lower.position.clone());
    const wrist = hand.getWorldPosition(hand.position.clone());
    const length = shoulder.distanceTo(elbow) + elbow.distanceTo(wrist);
    if (length < 1e-6) continue;
    const t = Math.min(1,Math.max(0,((wrist.y-shoulder.y)/length+.55)/.48));
    if (!t) continue;
    const axis = hand.position.clone().set(0,1,0);
    const palm = axis.clone().applyQuaternion(hand.quaternion);
    const angle = palm.angleTo(axis);
    const limit = Math.PI/7;
    if (angle <= limit) continue;
    const q = hand.quaternion;
    saved.push([q,q.clone()]);
    const aligned = q.clone().setFromUnitVectors(palm,axis).multiply(q);
    q.slerp(aligned,t*t*(3-2*t)*(1-limit/angle));
  }
  return () => { for (const [q,original] of saved) q.copy(original); };
}

// Match only the two sleeve caps from naoki_v2/hoodie.py. The seam triangles
// use the same atlas swatch, so also check the ellipsoid in bind space.
export function fitSleeveCaps({attributes: {position:p, uv}}) {
  for (let i=0; i<p.count; i++) {
    if (uv.getX(i)!==800/2048 || uv.getY(i)!==416/2048) continue;
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    const radius = Math.hypot((Math.abs(x)-.268)/.129,(y-.866)/.119,(z+.032)/.122);
    if (Math.abs(radius-1) > .0001) continue;
    p.setXYZ(i,x,y+.056*Math.max(0,(y-.747)/.238),z);
  }
  p.needsUpdate=true;
}

// Correct the outward toe angle in the bind mesh, before any clip rotates the ankle.
export function alignNaokiFeet(geometry) {
  const p = geometry.attributes.position;
  for (let i=0; i<p.count; i++) {
    const y=p.getY(i);
    if (y>=.146) continue;
    const side=Math.sign(p.getX(i));
    const t=Math.min(1,(.146-y)/.088);
    const blend=t*t*(3-2*t);
    const x=Math.abs(p.getX(i))-.19;
    const z=p.getZ(i)+.025;
    const angle=.34*blend;
    const c=Math.cos(angle), s=Math.sin(angle);
    p.setXYZ(i,side*(.19+(x*c-z*s)*(1-.085*blend)),y,x*s+z*c-.025);
  }
  p.needsUpdate=true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
}
