import fs from "node:fs";
import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {bindFleet} from "../src/components/fleetHero.ts";
for(const id of ["aloha","so101","pupper","openduck"]){
 const data=fs.readFileSync("public/images/"+id+"-hero.glb");
 const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),"");
 const {pose,halfWidth,depth}=bindFleet(scene,id);
 const feet=()=>["front_l","front_r","back_l","back_r"].map(side=>{
   const k=scene.getObjectByName("leg_"+side+"_3");
   return k.localToWorld(new T.Vector3().fromArray(k.userData.foot));
 });
 const rest=id==="pupper"?feet():[];
 for(const x of [-1.13,-.5,0,.5,1.13])for(const y of [-.22,0,.29]){
   pose(x,y);
   const box=new T.Box3().setFromObject(scene,true);
   if(!(box.min.x>=-halfWidth && box.max.x<=halfWidth && box.min.y>=-6 && box.max.y<=282))throw Error(JSON.stringify({box,halfWidth,x,y}));
   if(rest.length && feet().some((v,i)=>v.distanceTo(rest[i])>.001))throw Error("paw drift");
 }
 console.log(id,halfWidth,depth);
}
