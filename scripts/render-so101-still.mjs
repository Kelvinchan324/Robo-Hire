import fs from "node:fs";
import sharp from "sharp";
import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {bindFleet} from "../src/components/fleetHero.ts";

import {bindGo2} from "../src/components/go2Hero.ts";

async function render(id, slot) {
// Orthographic still for visitors with reduced motion or no WebGL.
const data=fs.readFileSync("public/images/"+id+"-hero.glb");
const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),"");

let pose=()=>{};
if(slot===undefined){
  bindFleet(scene,"so101");
  scene.rotation.x=.12;
}else{
  // Keep the chassis upright and rotate only the articulated parts.
  const angle=slot*Math.PI/3, side=Math.cos(angle)>0?-1:1;
  let aim;
  if(id==="go2")aim=bindGo2(scene);
  else if(id==="microduck"){
    const head=scene.getObjectByName("Gaze");
    aim=(x,y)=>head.rotation.set(y,x,0,"YXZ");
  }else aim=bindFleet(scene,id).pose;
  const heading={go2:.78,microduck:0,aloha:.48,so101:Math.PI/2-.69,pupper:Math.PI/2-.94,openduck:Math.PI/2-1.36}[id];
  const duck=id.endsWith("duck");
  const azimuth=side*(duck?.26:id==="aloha"?.38:.68);
  scene.quaternion.premultiply(new T.Quaternion().setFromEuler(new T.Euler(.11,azimuth-heading,0,"ZXY")));
  pose=frame=>{
    // The marker starts at twelve o'clock, on a radius 17% of the stage width.
    const t=2*Math.PI*frame/frames;
    const dx=.17*Math.sin(t)-.3565*Math.cos(angle);
    const dy=-.17*Math.cos(t)-.3565*Math.sin(angle);
    const yaw=Math.atan2(dx,.3)-azimuth;
    const pitch=Math.atan2(dy,Math.hypot(.3,dx));
    aim(duck?yaw:yaw*1.38, pitch*(duck?.66:.46));
  };
}
const count=slot===undefined?1:frames;
const bounds=new T.Box3();
for(let frame=0;frame<count;frame++){
  pose(frame);
  bounds.union(new T.Box3().setFromObject(scene,true));
}
for(let frame=0;frame<count;frame++){
  pose(frame);
  const input=await rasterize(scene,bounds,slot);
  if(slot!==undefined)layers.push({input,left:160*slot,top:160*frame});
}
}
async function rasterize(scene,bounds,slot){
scene.updateMatrixWorld(true);
const size=slot===undefined?1200:320, pixels=Buffer.alloc(size*size*4), depth=new Float32Array(size*size).fill(-Infinity);
const light=new T.Vector3(1,2,1).normalize();

const center=bounds.getCenter(new T.Vector3()),span=bounds.getSize(new T.Vector3());
const scale=size*.91/Math.max(span.x,span.y);
scene.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const {index,attributes}=mesh.geometry;
  const points=Array.from({length:attributes.position.count},(_,i)=>{
    const p=new T.Vector3().fromBufferAttribute(attributes.position,i).applyMatrix4(mesh.matrixWorld).sub(center).multiplyScalar(scale);
    return p.set(p.x+size/2,size/2-p.y,p.z);
  });
  for(let i=0;i<(index?.count??attributes.position.count);i+=3){
    const [a,b,c]=[0,1,2].map(j=>points[index?index.getX(i+j):i+j]);
    const u=b.clone().sub(a),v=c.clone().sub(a),n=u.clone().cross(v);
    if(n.z>=0)continue;
    const det=n.z;
    n.normalize();n.y*=-1;
    const color=mesh.material.color.clone().multiplyScalar(.42+.75*Math.max(0,-n.dot(light))).convertLinearToSRGB();
    const rgb=color.toArray().map(k=>Math.min(255,Math.round(k*255)));
    for(let y=Math.ceil(Math.min(a.y,b.y,c.y));y<=Math.max(a.y,b.y,c.y);y++)
    for(let x=Math.ceil(Math.min(a.x,b.x,c.x));x<=Math.max(a.x,b.x,c.x);x++){
      const s=((x-a.x)*v.y-(y-a.y)*v.x)/det,t=((y-a.y)*u.x-(x-a.x)*u.y)/det;
      if(s<0||t<0||s+t>1)continue;
      const z=a.z+s*u.z+t*v.z,k=y*size+x;
      if(z<=depth[k])continue;
      depth[k]=z;
      pixels.set(rgb,k*4);pixels[k*4+3]=255;
    }
  }
});
const image=sharp(pixels,{raw:{width:size,height:size,channels:4}});
if(slot!==undefined)return image.resize(160).png().toBuffer();
await image.resize(720).png().toFile("public/images/so101-cad.png");

}

const frames=32, layers=[];
await render("so101");
for(const [slot,id] of ["go2","microduck","openduck","pupper","so101","aloha"].entries()){
  await render(id,slot);
  console.log(id);
}
await sharp({create:{width:960,height:160*frames,channels:4,background:"#00000000"}})
  .composite(layers).webp({quality:81}).toFile("public/images/airb-fleet.webp");
