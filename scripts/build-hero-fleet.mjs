import fs from "node:fs";
import init from "mujoco-js";
import * as T from "three";
import {GLTFExporter} from "three/examples/jsm/exporters/GLTFExporter.js";
import {mergeVertices,toCreasedNormals} from "three/examples/jsm/utils/BufferGeometryUtils.js";
const m=await init(), F=m.FS;
for(const [id,dir] of Object.entries({aloha:"aloha_mini",so101:"so101",openduck:"openduck",pupper:"pupper_v3"})){
 const root="public/mujoco/"+dir;
 F.mkdir("/"+dir);
 for(const file of fs.readdirSync(root,{recursive:true})){
 const path=root+"/"+file, dest="/"+dir+"/"+file.replaceAll("\\","/");
 if(fs.statSync(path).isDirectory()) F.mkdir(dest);
 else F.writeFile(dest,fs.readFileSync(path));
 }
 const a=m.MjModel.loadFromXML("/"+dir+"/scene.xml"),d=new m.MjData(a);
 if(a.nkey)m.mj_resetDataKeyframe(a,d,0);
 const arm=[0,1.9,-1.45,-.45,0,.18];
 if(id==="aloha")d.qpos.set([...arm,...arm],7);
 if(id==="so101")d.qpos.set([0,-.45,.72,.65,0,.25]);
 if(id==="openduck")d.qpos.set([0,0,-.2,.42,-.22,.08,-.08,0,0,0,0,.2,.42,-.22],7);
 m.mj_forward(a,d);
 const name=i=>new TextDecoder().decode(a.names.slice(i,a.names.indexOf(0,i)));

 const scene=new T.Scene(),nodes=[scene],cache=new Map();
 const vec=(arr,i)=>new T.Vector3().fromArray(arr,i*3).multiplyScalar(1000);
 for(let i=1;i<a.nbody;i++){
   const n=new T.Group(),p=a.body_parentid[i];
   n.name=name(a.name_bodyadr[i]);
   n.position.copy(vec(d.xpos,i).sub(vec(d.xpos,p)));
   nodes[p].add(n);
   nodes.push(n);

 }
 if(id==="pupper")for(let i=0;i<a.nsite;i++){
   const leg=nodes[a.site_bodyid[i]];
   if(name(a.name_siteadr[i]).endsWith("foot_site"))leg.userData.foot=vec(d.site_xpos,i).sub(vec(d.xpos,a.site_bodyid[i])).toArray();
 }
for(let i=0;i<a.ngeom;i++){
  if(a.geom_type[i]!==7||a.geom_group[i]===3)continue;
  const id=a.geom_dataid[i];
  if(!cache.has(id)){
    const idStep=dir==="aloha_mini"?.75:dir==="openduck"?.08:.32;
    const points=[],idx=[],weld=new Map(),lookup=[];
    for(let v=a.mesh_vertadr[id];v<a.mesh_vertadr[id]+a.mesh_vertnum[id];v++){
      const xyz=Array.from(a.mesh_vert.slice(v*3,v*3+3),x=>1000*x);
      const key=xyz.map(x=>Math.round(x/(idStep))).join(",");
      if(!weld.has(key)){weld.set(key,points.length/3);points.push(...xyz)}
      lookup.push(weld.get(key));
    }
    for(let f=a.mesh_faceadr[id];f<a.mesh_faceadr[id]+a.mesh_facenum[id];f++){
      const [x,y,z]=[0,1,2].map(j=>lookup[a.mesh_face[f*3+j]]);
      if(x!==y&&y!==z&&x!==z)idx.push(x,y,z);
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(points,3));
    g.setIndex(idx);
    cache.set(id,mergeVertices(toCreasedNormals(g,Math.PI/4),.0001));
  }

  const mat=a.geom_matid[i],rgba=mat<0?a.geom_rgba.slice(i*4,i*4+4):a.mat_rgba.slice(mat*4,mat*4+4);
  const color=new T.Color().fromArray(rgba).convertSRGBToLinear();
  const mesh=new T.Mesh(cache.get(id),new T.MeshStandardMaterial({color,metalness:.1,roughness:.46}));
  const body=a.geom_bodyid[i];
  mesh.position.copy(vec(d.geom_xpos,i).sub(vec(d.xpos,body)));
  mesh.quaternion.setFromRotationMatrix(new T.Matrix4().fromArray([...d.geom_xmat.slice(i*9,i*9+3),0,...d.geom_xmat.slice(i*9+3,i*9+6),0,...d.geom_xmat.slice(i*9+6,i*9+9),0,0,0,0,1]).transpose());
  nodes[body].add(mesh);
}
globalThis.FileReader=class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}
};
const glb=await new GLTFExporter().parseAsync(scene,{binary:true});
fs.writeFileSync("public/images/"+id+"-hero.glb",Buffer.from(glb));
console.log(id,glb.byteLength);
}
