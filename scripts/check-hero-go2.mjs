import fs from "node:fs";
import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {bindGo2} from "../src/components/go2Hero.ts";
const data=fs.readFileSync("public/images/go2-hero.glb");
const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),"");
const pose=bindGo2(scene);
const feet=["FL","FR","RL","RR"].map(id=>scene.getObjectByName(id+"_calf"));
function positions(){
  scene.updateMatrixWorld(true);
  return feet.map(f=>f.localToWorld(new T.Vector3(0,0,-213)));
}
pose(0,0);
const rest=positions();
for(const yaw of [-1.13,0,1.13])for(const pitch of [-.22,0,.29]){
  pose(yaw,pitch);
  const error=Math.max(...positions().map((p,i)=>p.distanceTo(rest[i])));
  const box=new T.Box3().setFromObject(scene,true);
  console.log(yaw,pitch,error.toFixed(5),box.min.toArray().map(Math.round),box.max.toArray().map(Math.round));
  if(!(error<.001))throw Error("Foot drift");
}
