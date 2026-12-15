"use client";

import {bindFleet} from "./fleetHero";
import type {SimRobotId} from "./UnitreeGo2MujocoSim";
import {bindGo2} from "./go2Hero";
import {useEffect, useRef} from "react";
import * as THREE from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";

function disposeRobot(scene: THREE.Object3D) {
  scene.traverse(obj=>{
    if(obj instanceof THREE.Mesh){
      obj.geometry.dispose();
      for(const mat of [obj.material].flat()) mat.dispose();
    }
  });
}

export function HeroRobot({src,alt,id,onReady}:{src:string;alt:string;id:SimRobotId;onReady:(id:SimRobotId)=>void}) {
  const go2=id==="go2";
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const host=ref.current!;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    let stop=()=>{};
    function start(){
      stop();
      if(reduced.matches){onReady(id);return;}
      let disposed=false, frame=0, visible=true;
      const abort=new AbortController();
      const options={signal:abort.signal};
      let renderer: THREE.WebGLRenderer | undefined;
      let model: THREE.Object3D | undefined;
      let ground: THREE.Mesh | undefined;
      let resize: ResizeObserver | undefined, observer: IntersectionObserver | undefined;
      stop=()=>{
        if(disposed)return;
        disposed=true;
        abort.abort();
        cancelAnimationFrame(frame);
        resize?.disconnect();
        observer?.disconnect();
        if(model)disposeRobot(model);
        if(ground)disposeRobot(ground);
        renderer?.dispose();
        renderer?.domElement.remove();
        delete host.dataset.ready;
      };
      const shutdown=stop;
      async function setup(){
        const response=await fetch("/images/"+id+"-hero.glb",options);
        if(!response.ok)throw Error("Model unavailable");
        const gltf=await new GLTFLoader().parseAsync(await response.arrayBuffer(),"/images/");
        if(disposed){disposeRobot(gltf.scene);return}
        model=gltf.scene;
        const head=model.getObjectByName("Gaze");
        const fleet=go2||id==="microduck"?null:bindFleet(model,id);
        const pose=go2?bindGo2(model):fleet?.pose;
        if(!pose&&!head)throw Error("Missing head");
        if(id==="microduck")model.scale.setScalar(0.68);
        const view=renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
        view.setPixelRatio(Math.min(devicePixelRatio,1.75));
        const canvas=view.domElement;
        canvas.setAttribute("aria-hidden","true");
        canvas.addEventListener("webglcontextlost",shutdown,options);
        host.appendChild(canvas);
        const world=new THREE.Scene();
        const camera=new THREE.OrthographicCamera(-105,105,155,-155,1,1500);
        camera.position.set(0,190,740);
        camera.lookAt(0,138,0);
        const key=new THREE.DirectionalLight(0xfff6e9,2.05);
        key.position.set(4,7,4);
        const rim=new THREE.DirectionalLight(0x99cfff,2.4);
        rim.position.set(-3,3,-4);
        world.add(model,key,rim,new THREE.HemisphereLight(0xf7fcff,0xb0c1dd,1.55));
        const shadow=new THREE.Mesh(new THREE.PlaneGeometry(180,110),new THREE.ShaderMaterial({
          transparent:true,depthWrite:false,
          vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader:"varying vec2 v;void main(){gl_FragColor=vec4(.04,.08,.16,.29*(1.-smoothstep(.08,.5,length(v-.5))));}"
        }));
        shadow.rotation.x=-Math.PI/2;
        shadow.position.set(0,1,7);
        if(go2){shadow.scale.set(1.65,2.8,1);shadow.rotation.z=-.78;}
        if(id==="microduck")shadow.scale.setScalar(0.68);
        if(fleet)shadow.scale.set(fleet.halfWidth/100,fleet.depth/110,1);
        world.add(shadow);
        ground=shadow;
        let yaw=0,pitch=0,targetYaw=0,targetPitch=0,last=0;
        let pointer: {x:number;y:number}|null=null;
        function schedule(){
          if(!disposed && !frame && visible && !document.hidden)frame=requestAnimationFrame(draw);
        }
        function draw(now:number){
          frame=0;
          if(!visible||document.hidden||disposed)return;
          if(pointer){
            const b=host.getBoundingClientRect();
            const unit=Math.max(b.height,220);
            targetYaw=Math.atan((pointer.x-b.left-b.width/2)/(unit*.78))*.72;
            targetPitch=THREE.MathUtils.clamp(Math.atan((pointer.y-b.top-b.height*(go2 || id==="pupper" || id==="so101" ? .4 : .15))/(unit*.77))*.43,-.22,.29);
          }
          const gain=1-Math.exp(-Math.min(48,now-last)/90);
          last=now;
          yaw+=(targetYaw-yaw)*gain;
          pitch+=(targetPitch-pitch)*gain;
          if(pose)pose(yaw,pitch);
          else head!.rotation.set(pitch,yaw,-.07*Math.sin(yaw),"YXZ");
          view.render(world,camera);
          if(!host.dataset.ready){host.dataset.ready="true";onReady(id);}
          if(Math.abs(yaw-targetYaw)+Math.abs(pitch-targetPitch)>.0005)schedule();
        }
        function reset(){
          pointer=null;
          targetYaw=targetPitch=0;
          schedule();
        }
        function aim(e:PointerEvent){
          if(!visible||e.buttons && e.pointerType==="mouse")return;
          pointer={x:e.clientX,y:e.clientY};
          schedule();
        }
        resize=new ResizeObserver(()=>{
          const w=host.clientWidth,h=host.clientHeight;
          if(!w||!h)return;
          const halfH=go2?Math.max(132,198*h/w):Math.max(160,(fleet?.halfWidth ?? 105)*h/w);
          camera.top=halfH; camera.bottom=-halfH;
          camera.right=halfH*w/h; camera.left=-camera.right;
          camera.updateProjectionMatrix();
          view.setSize(w,h,false);
          schedule();
        });
        resize.observe(host);
        observer=new IntersectionObserver(([entry])=>{
          visible=entry.isIntersecting;
          if(!visible)reset();else schedule();
        });
        observer.observe(host);
        window.addEventListener("pointermove",aim,options);
        window.addEventListener("pointerdown",aim,options);
        window.addEventListener("pointerup",e=>{if(e.pointerType!=="mouse")reset()},options);
        window.addEventListener("pointercancel",reset,options);
        document.documentElement.addEventListener("pointerleave",reset,options);
        window.addEventListener("blur",reset,options);
        document.addEventListener("visibilitychange",reset,options);
        window.addEventListener("scroll",schedule,{...options,passive:true});
      }
      setup().catch(()=>{if(!disposed){shutdown();onReady(id);}});
    }
    start();
    reduced.addEventListener("change",start);
    return ()=>{reduced.removeEventListener("change",start);stop()};
  },[go2,id,onReady]);
  return <div className={go2?"hero-duck hero-go2":"hero-duck"} ref={ref}>
    <img src={src} alt={alt} draggable={false} fetchPriority="high"/>
  </div>;
}
