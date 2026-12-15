import fs from "node:fs";
import {toCreasedNormals,mergeVertices} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import init from "mujoco-js";
import * as T from "three";
import {GLTFExporter} from "three/examples/jsm/exporters/GLTFExporter.js";

// Bake the project's Microduck standing pose, keeping the head independently articulated.
const m=await init(), F=m.FS, root="public/mujoco/microduck_replica";
F.mkdir("/assets");
for(const file of ["scene.xml","robot_walk.xml",...fs.readdirSync(root+"/assets").map(n=>"assets/"+n)])
  F.writeFile("/"+file,fs.readFileSync(root+"/"+file));
const model=m.MjModel.loadFromXML("/scene.xml"), d=new m.MjData(model);
m.mj_resetDataKeyframe(model,d,1);
m.mj_forward(model,d);
const name=i=>new TextDecoder().decode(model.names.slice(i,model.names.indexOf(0,i)));
const scene=new T.Scene(), head=new T.Group();
head.name="Gaze";
scene.add(head);
const groups=new Map();
for(let i=0;i<model.ngeom;i++){
  const id=model.geom_dataid[i];
  if(model.geom_type[i]!==7 || model.geom_group[i]===3) continue;
  const part=name(model.name_meshadr[id]);
  if(/pcb|speaker|battery|banana|seeed|np_f970/.test(part))continue;
  const moving=name(model.name_bodyadr[model.geom_bodyid[i]])==="jaw_soft";
  // Match the orange and white hardware photographed in microduck-action.jpg.
  const color=/foot_|ankle|^jaw|bottom_head|mouth|noenoeil/.test(part)?0xfc651b:
    /top_head|left_shell|right_shell|upper_leg|face_part/.test(part)?0xfaf8f2:
    /lens|xl330|motor|neck|yaw|trunk|hip/.test(part)?0x15191f:0x5d636b;
  const k=moving+":"+color;
  if(!groups.has(k))groups.set(k,{moving,color,pos:[],idx:[],weld:new Map()});
  const {pos,idx,weld}=groups.get(k);
  const verts=[], R=d.geom_xmat, p=d.geom_xpos;
  // MuJoCo forward/left/up to Three.js right/up/toward camera. Weld at 0.32 mm.
  for(let v=model.mesh_vertadr[id];v<model.mesh_vertadr[id]+model.mesh_vertnum[id];v++){
    const point=[1,2,0].map(axis=>{
      let a=p[i*3+axis];
      for(let j=0;j<3;j++)a+=R[i*9+axis*3+j]*model.mesh_vert[v*3+j];
      return a*1000;
    });
    const key=point.map(x=>Math.round(x/.32)).join(",");
    if(!weld.has(key)){weld.set(key,pos.length/3);pos.push(...point)}
    verts.push(weld.get(key));
  }
  for(let f=model.mesh_faceadr[id];f<model.mesh_faceadr[id]+model.mesh_facenum[id];f++){
    const [a,b,c]=[0,1,2].map(j=>verts[model.mesh_face[f*3+j]]);
    if(a!==b&&a!==c&&b!==c)idx.push(a,b,c);
  }
}
head.position.set(0,228,-9);
for(const {moving,color,pos,idx} of groups.values()){
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  geo.setIndex(idx);
  const smooth=mergeVertices(toCreasedNormals(geo,Math.PI/4),.0001);
  const mesh=new T.Mesh(smooth,new T.MeshStandardMaterial({color,roughness:.48}));
  mesh.name=(moving?"head_":"body_")+color.toString(16);
  if(moving)mesh.position.copy(head.position).negate();
  (moving?head:scene).add(mesh);
}
globalThis.FileReader=class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}
};
const glb=await new GLTFExporter().parseAsync(scene,{binary:true});
fs.writeFileSync("public/images/microduck-hero.glb",Buffer.from(glb));
console.log(glb.byteLength,new T.Box3().setFromObject(scene));
