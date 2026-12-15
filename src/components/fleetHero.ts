import * as T from "three";

type Pose = (yaw:number, pitch:number)=>void;

// The exporter bakes the neutral pose in MuJoCo's Z-up coordinates.
export function bindFleet(model:T.Object3D,id:string) {
  function joint(name:string){
    const node=model.getObjectByName(name);
    if(!node) throw Error("Missing joint "+name);
    return node;
  }
  let pose:Pose;
  if(id==="aloha"){
    const arms=["left","right"].map(side=>[1,2,3,4].map(i=>joint(side+"_link"+i)));
    pose=(yaw,pitch)=>{
      for(const [base,shoulder,elbow,wrist] of arms){
        base.rotation.z=.65*yaw;
        shoulder.rotation.x=pitch*.65;
        elbow.rotation.x=pitch*.55;
        wrist.rotation.x=-pitch*.35;
      }
    };
  }else if(id==="so101"){
    const base=joint("shoulder"),arm=joint("upper_arm"),wrist=joint("wrist"),elbow=joint("lower_arm");
    pose=(yaw,pitch)=>{
      base.rotation.z=yaw*.83;
      arm.rotation.y=pitch*.55;
      elbow.rotation.y=pitch*.5;
      wrist.rotation.y=pitch*.4;
    };
  }else if(id==="openduck"){
    const neck=joint("neck_yaw_assembly"),head=joint("head_pitch_to_yaw"),face=joint("head_assembly");
    pose=(yaw,pitch)=>{
      neck.rotation.z=yaw;
      head.rotation.y=pitch;
      face.rotation.x=.085*Math.sin(yaw);
    };
  }else{
    const body=joint("base_link");
    const legs=["front_l","front_r","back_l","back_r"].map(side=>{
      const hip=joint("leg_"+side+"_2"),knee=joint("leg_"+side+"_3");
      const origin=hip.parent!.position.clone().add(hip.position);
      const upper=knee.position.clone(),lower=new T.Vector3().fromArray(knee.userData.foot);
      const foot=origin.clone().add(upper).add(lower);
      const a=upper.length(),b=lower.length();
      // Solve the knee in the original bend plane, keeping each paw fixed.
      const bend=upper.clone().cross(lower).normalize();
      return (inverse:T.Quaternion)=>{
        const target=foot.clone().applyQuaternion(inverse).sub(origin);
        const distance=target.length();
        const along=(a*a-b*b+distance*distance)/(2*distance);
        const across=Math.sqrt(Math.max(0,a*a-along*along));
        const offset=target.clone().cross(bend).setLength(across);
        const thigh=target.clone().setLength(along).add(offset);
        hip.quaternion.setFromUnitVectors(upper.clone().normalize(),thigh.clone().normalize());
        knee.quaternion.setFromUnitVectors(lower.clone().normalize(),target.sub(thigh).normalize())
          .premultiply(hip.quaternion.clone().invert());
      };
    });
    pose=(yaw,pitch)=>{
      body.rotation.set(0,pitch*.52,yaw*.21,"ZYX");
      const inverse=body.quaternion.clone().invert();
      legs.forEach(solve=>solve(inverse));
    };
  }
  const root=model.children[0];
  const pivot=new T.Group();
  model.add(pivot);
  pivot.add(root);
  pivot.rotation.set(-Math.PI/2,({aloha:.48,so101:-.69,pupper:-.94,openduck:-1.36}[id] ?? 0),0,"YXZ");
  const bounds=new T.Box3();
  for(const x of [-1.14,-.55,0,.55,1.14])for(const y of [-.22,0,.29]){
    pose(x,y);
    bounds.union(new T.Box3().setFromObject(model,true));
  }
  pose(0,0);
  const size=bounds.getSize(new T.Vector3());
  const scale=268/size.y;
  model.scale.setScalar(scale);
  model.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-scale);
  model.position.y+=138;
  return {pose,halfWidth:size.x*scale*.59,depth:size.z*scale};
}
