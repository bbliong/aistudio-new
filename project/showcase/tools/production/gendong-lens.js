import * as T from "three";

// Focus distances are measured on the optical axis, not from the origin.
export function createLens(width,height) {
  const buffer = new T.WebGLRenderTarget(width,height,{
    samples: 4, depthTexture: new T.DepthTexture(width,height),
  });
  const quad = new T.Scene();
  const view = new T.OrthographicCamera(-1,1,1,-1,0,1);
  const uniforms = {
    beauty:{value:buffer.texture}, depthMap:{value:buffer.depthTexture},
    pixel:{value:new T.Vector2(1/width,1/height)},
    clip:{value:new T.Vector2()}, focus:{value:1}, aperture:{value:1}
  };
  quad.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
      uniform sampler2D beauty, depthMap;
      uniform vec2 pixel, clip;
      uniform float focus, aperture;
      varying vec2 st;
      float distanceAt(vec2 p){
        float z=texture2D(depthMap,p).x;
        return clip.x*clip.y / (clip.y-z*(clip.y-clip.x));
      }
      void main(){
        float d=distanceAt(st);
        float r=clamp((abs(1.-focus/d)-.095)*aperture,0.,9.);
        vec3 col=texture2D(beauty,st).rgb;
        float weight=1.;
        if(r>.55){
          vec2 dir=vec2(1.,0.);
          for(int i=0;i<20;i++){
            dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
            vec2 p=st+dir*pixel*r*sqrt((float(i)+.5)/20.);
            float w=smoothstep(-.18,-.02,(distanceAt(p)-d)/d);
            col+=texture2D(beauty,p).rgb*w;
            weight+=w;
          }
        }
        col/=weight;
        vec2 uv=st-.5;
        col*=1.04-.33*dot(uv,uv);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  })));
  const target = new T.Vector3();
  return (renderer,scene,cam,t,focusPoint) => {
    renderer.setRenderTarget(buffer);
    renderer.render(scene,cam);
    renderer.setRenderTarget(null);
    uniforms.clip.value.set(cam.near,cam.far);
    // Follow the camera mark, then pull from the miniature to Dad's reaction.
    cam.getWorldDirection(target).multiplyScalar(cam.userData.aimDistance).add(cam.position);
    if (focusPoint) target.copy(focusPoint);
    else if (focusPoint === undefined && t>=24.5 && t<29.1) {
      target.set(.29,2,.05).lerp(new T.Vector3(.84,2.38,-.43),T.MathUtils.smootherstep(t,26.12,26.76));
    }
    uniforms.focus.value=-target.applyMatrix4(cam.matrixWorldInverse).z;
    uniforms.aperture.value=cam.fov>=41 ? 11 : 16;
    renderer.render(quad,view);
  };
}
