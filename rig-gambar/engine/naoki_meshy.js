import { naokiPerformance } from "./naoki_face.js";

// Positions are in the two-metre Meshy rest mesh, before skinning.
// Preserve the supplied artwork at neutral and mask features only during acting.
export function attachNaokiActing(material) {
  const expression = { value: new Float32Array(4) };
  const speech = { value: new Float32Array(4) };
  const gaze = { value: new Float32Array(4) };
  const mood = { value: new Float32Array(4) };
  const base = material.onBeforeCompile;
  material.customProgramCacheKey = () => "naoki-meshy-face-v1";
  material.onBeforeCompile = (shader, renderer) => {
    base.call(material, shader, renderer);
    shader.uniforms.expression = expression;
    shader.uniforms.mood = mood;
    shader.uniforms.speech = speech;
    shader.uniforms.gaze = gaze;
    shader.vertexShader = "varying vec3 restPoint;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\nrestPoint = position;");
    shader.fragmentShader = "varying vec3 restPoint; uniform vec4 expression, mood, speech, gaze;\n" +
      shader.fragmentShader.replace("#include <color_fragment>", /* glsl */ `
      #include <color_fragment>
      // Flatten baked gradients without recolouring the zipper, eyes or lip ink.
      vec3 paint = diffuseColor.rgb;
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
      diffuseColor.rgb = paint;
      if (restPoint.z > .19 && restPoint.y > 1.025) {
        vec2 p = vec2(abs(restPoint.x),restPoint.y);
        vec3 skin = vec3(.98,.763,.66);
        vec3 ink = vec3(.21,.095,.078);
        vec2 eye = (p - vec2(.181,1.31))/vec2(.108,.115);
        float closed = restPoint.x > 0. ? expression.x : expression.y;
        float edge = 1.-smoothstep(.97,1.095,length(eye));
        float lid = .04 + (.23-.31*mood.y)*(1.-eye.x*eye.x) + mood.x*.48*eye.x;
        float limit = mix(1.15,lid,closed);
        float cover = smoothstep(limit-.06,limit+.05,eye.y);
        float line = 1.-smoothstep(.025,.095,abs(eye.y-limit));
        // The scan has a narrow UV seam across the bridge and below the lip.
        // Blend only bare skin in rest space, outside brow, eye and mouth ink.
        vec2 bridge = (p-vec2(0.,1.436))/vec2(.084,.154);
        vec2 chin = (p-vec2(0.,1.068))/vec2(.112,.032);
        float bare = 1.-smoothstep(.84,1.,min(length(bridge),length(chin)));
        vec3 color = mix(diffuseColor.rgb,skin,bare);
        if (length(gaze.xy) > .001) {
          vec2 pupil = eye - vec2(-.15 + sign(restPoint.x)*gaze.x*.33,gaze.y*.30);
          float iris = 1.-smoothstep(.93,1.04,length(pupil/vec2(.44,.51)));
          vec3 sclera = mix(vec3(.99,.986,.985),vec3(.095,.03,.025),iris);
          color = mix(color,sclera,1.-smoothstep(.75,.84,length(eye)));
        }
        float lower = restPoint.x > 0. ? gaze.z : gaze.w;
        float bottom = -1.1 + lower*1.12;
        cover = max(cover,1.-smoothstep(bottom-.05,bottom+.04,eye.y));
        line = max(line, (1.-smoothstep(.02,.08,abs(eye.y-bottom)))*lower);
        color = mix(color,skin,edge*max(cover,smoothstep(.85,1.,closed)));
        color = mix(color,ink,edge*line*smoothstep(0.,.25,max(closed,lower)));
        vec2 cheek = (p-vec2(.227,1.16))/vec2(.082,.046);
        color = mix(color,vec3(.98,.39,.36),mood.w*.65*(1.-smoothstep(.6,1.25,length(cheek))));
        vec2 tear = (p-vec2(.205,1.171))/vec2(.031,.043);
        color = mix(color,vec3(.65,.88,1.),mood.y*(1.-smoothstep(.75,1.,length(tear))));
        vec2 mouth = p-vec2(0.,1.137);
        float open = expression.z;
        float frown = expression.w;
        float blend = smoothstep(.015,.2,max(speech.x,max(open,frown)));
        float w = mix(.086,.041,mood.z)+.012*speech.y;
        float u = mouth.x/w;
        float v = mouth.y - (.024-.045*frown-.021*speech.z)*(u*u-.5)-speech.w*restPoint.x*.18;
        float h = .006 + open*.047*sqrt(max(0.,1.-u*u));
        float inside = (1.-smoothstep(h-.003,h+.003,abs(v)))*(1.-smoothstep(.94,1.04,u));
        vec3 lips = mix(vec3(.34,.09,.08),vec3(.96,.44,.41),smoothstep(.005,.016,-v)*open);
        lips = mix(lips,vec3(.99,.96,.91),max(mood.x,speech.y)*(1.-smoothstep(.007,.015,abs(v-.004))));
        float lipMask = 1.-smoothstep(.88,1.1,length(mouth/vec2(.111,.066)));
        color = mix(color,mix(skin,lips,inside),blend*lipMask);
        diffuseColor.rgb=color;
      }`);
  };
  return (clip, progress, time, face, mouth) => {
    const { eyes, lips } = naokiPerformance(clip, progress, time, face, mouth);
    const close = e => Math.max(e.Blink, e.SmileLid, e.Squint*.72, e.Angry*.78);
    const { Angry, Tears, Flush } = eyes.L;
    const fear = face?.mood === "fear" ? face.intensity : 0;
    const amount = (...keys) => Math.min(1,keys.reduce((v,k)=>v+(lips[k] || 0),0));
    const wide = amount("Mouth I","Mouth E","Mouth SZ","Grin","Snarl");
    const round = amount("Mouth O","Mouth U");
    const sharp = amount("Tatapan tajam");
    const grin = amount("Smile","Grin","Smirk.L","Smirk.R");
    const open = Math.min(1,Math.max(Angry*.55,Tears*.93,fear*.8,
      amount("Jaw Open","Mouth A","Laugh","Tertawa") + .74*amount("Mouth O") +
      .5*amount("Mouth E","Jaw Mid","Mouth L","Quiver") + .39*amount("Mouth U") +
      .28*amount("Mouth TD","Mouth I","Grin","Snarl") + .15*amount("Mouth FV","Mouth SZ")));
    const consonant = amount("Mouth MBP","Mouth FV","Mouth TD","Mouth SZ","Mouth L");
    expression.value.set([Math.max(sharp*.7,close(eyes.L)),Math.max(sharp*.7,close(eyes.R)),
      open,Math.max(Tears,Angry,amount("Frown","Quiver"))]);
    mood.value.set([Math.max(Angry,sharp),Tears,Math.max(fear,round),Flush]);
    speech.value.set([Math.max(grin,consonant,wide,round),wide,Math.max(consonant,round),
      amount("Smirk.L")-amount("Smirk.R")]);
    gaze.value.set([eyes.L.LookRight-eyes.L.LookLeft,eyes.L.LookUp-eyes.L.LookDown,
      1-(face?.blinkBotL ?? .9)/.9,1-(face?.blinkBotR ?? .9)/.9]);
  };
}


// Temporary world-space corrections keep the source animations reusable.
export function poseMeshyArms(bones, clip, phase, intensity = 0) {
  const crawl = /_(walk_to_crawl|crawl_to_stand|feline)$/.test(clip);
  const raised = clip.endsWith("_high_arm_sway");
  if (!crawl && !raised && !clip.startsWith("EX_")) return;
  const bone = name => bones.get(name).bone;
  const left = bone("UpperArmL");
  const point = b => b.getWorldPosition(b.position.clone());
  const lateral = point(left).sub(point(bone("UpperArmR")));
  lateral.y = 0;
  lateral.normalize();
  const up = lateral.clone().set(0,1,0);
  const forward = lateral.clone().cross(up);
  const height = point(left).y - point(bone("Root")).y;
  const mix = crawl ? Math.min(1,Math.max(0,(.68-height)/.28)) : raised ? 1 : intensity;
  if (!mix) return;
  const saved = [];
  function aim(part, target) {
    saved.push([part,part.quaternion.clone()]);
    const parent = part.parent.getWorldQuaternion(part.quaternion.clone()).invert();
    target = target.clone().normalize().applyQuaternion(parent);
    const current = up.clone().applyQuaternion(part.quaternion);
    const delta = part.quaternion.clone().setFromUnitVectors(current,target);
    part.quaternion.slerp(delta.multiply(part.quaternion),mix);
  }
  for (const sign of [1,-1]) {
    const side = sign > 0 ? "L" : "R";
    const step = sign*Math.sin(phase*Math.PI*6);
    const direction = (x,y,z) => lateral.clone().multiplyScalar(sign*x).addScaledVector(up,y).addScaledVector(forward,z);
    const upper = crawl ? direction(.15,-1,.14+step*.28) :
      raised ? direction(.88,.54+step*.13,.2) : direction(.62,-.72,.35);
    const lower = crawl ? direction(.04,-1,.44+step*.3) :
      raised ? direction(.46,1,.23) : direction(-.56,.6,1);
    aim(bone("UpperArm"+side),upper);
    aim(bone("Forearm"+side),lower);
    aim(bone("Hand"+side),crawl ? direction(0,-.32,1) : lower);
  }
  return () => { for (const [part,q] of saved) part.quaternion.copy(q); };
}

// The scan has no finger joints. Use paired silhouette morphs below each cuff.
export function attachMeshyHands(body) {
  const geometry = body.geometry;
  const position = geometry.attributes.position;
  geometry.morphTargetsRelative = true;
  geometry.morphAttributes.position = ["Kepal","Buka","Tunjuk","Genggam"].map(name => {
    const delta = position.clone();
    delta.name = name;
    delta.array.fill(0);
    for (let i=0; i<position.count; i++) {
      const x=position.getX(i), y=position.getY(i), z=position.getZ(i);
      if (Math.abs(x)<.35 || y>.554) continue;
      const t=Math.min(1,(.554-y)/.104);
      const f=t*t*(3-2*t);
      const spread=name==="Buka";
      const index=name==="Tunjuk" ? Math.exp(-(((z-.055)/.034)**2)) : 0;
      const curl=spread ? -.23 : (name==="Genggam" ? .55 : 1)-1.42*index;
      delta.setXYZ(i,Math.sign(x)*f*(spread ? .009:-.023)*Math.abs(curl),
        f*.043*curl, f*(z-.016)*(spread ? .32:-.23));
    }
    return delta;
  });
  body.updateMorphTargets();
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
