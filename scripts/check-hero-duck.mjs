import fs from "node:fs";
import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
const data=fs.readFileSync("public/images/microduck-hero.glb");
const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),"");
const head=scene.getObjectByName("Gaze");
const lens=new T.Object3D();lens.position.set(0,20,82);head.add(lens);
const camera=new T.OrthographicCamera(-98,98,155,-155,1,1500);
camera.position.set(0,190,740);camera.lookAt(0,138,0);camera.updateMatrixWorld();
scene.updateMatrixWorld(true);
const fixed=scene.children.filter(c=>c!==head).map(c=>[c,c.matrixWorld.clone()]);
for(const x of [-1.13,0,1.13])for(const y of [-.22,0,.29]){
head.rotation.set(y,x,-.07*Math.sin(x),"YXZ");
scene.updateMatrixWorld(true);
const p=lens.getWorldPosition(new T.Vector3());
let maxX=0,maxY=0;const v=new T.Vector3();
scene.traverse(o=>{if(!o.isMesh)return;
const a=o.geometry.attributes.position;
for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(camera);maxX=Math.max(maxX,Math.abs(v.x));maxY=Math.max(maxY,Math.abs(v.y))}
});
console.log(x,y,p.toArray().map(Math.round),maxX.toFixed(3),maxY.toFixed(3));
if(!(maxX<1&&maxY<1)||Math.sign(x)!==Math.sign(p.x)||fixed.some(([c,m])=>!m.equals(c.matrixWorld)))process.exitCode=1;
}
