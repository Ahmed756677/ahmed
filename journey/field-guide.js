import { text } from './language.js';
import { places, regionAt, pointFor, pathX } from './places.js';
import { catalogue, stories, totalEntries } from './stories.js';
import { canStand, angleToward, overlookAt, beginTour } from './motion.js';
import { nearbyBarriers } from './barriers.js';

const saveKey='suhail.fieldbook.v1';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.s-b.s);
const reach=state=>state.boating?3.96:2.76;
const corners=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

// Plan only on a guide request or when rejoining from a side street. A route
// stays inside the district, including at the overlook, bridges and jetty.
// Movement still goes through the simulation and its exact contact tests.
export function pathToSite(state,goal,stop=reach(state)-.69) {
  const index=state.index,blocks=nearbyBarriers[index];
  const r=state.boating?.92:.54;
  const allowed=(x,s)=>regionAt(s)===index&&s<overlookAt-.5&&canStand(x,s,blocks,r);
  const step=.72;
  const open=[],seen=new Map();
  const start={x:state.x,s:state.s,u:0,v:0,g:0,f:0};
  function push(node) {
    let i=open.length;
    open.push(node);
    while(i>0){
      const parent=(i-1)>>1;
      if(open[parent].f<=node.f)break;
      open[i]=open[parent];
      i=parent;
    }
    open[i]=node;
  }
  function pop() {
    const node=open[0],last=open.pop();
    if(open.length){
      let i=0;
      while(i*2+1<open.length){
        let next=2*i+1;
        if(next+1<open.length&&open[next+1].f<open[next].f)next++;
        if(open[next].f>=last.f)break;
        open[i]=open[next];
        i=next;
      }
      open[i]=last;
    }
    return node;
  }
  const key=(u,v)=>u+v*512;
  const valid=new Map();
  function pass(u,v){
    const id=key(u,v);
    if(!valid.has(id))valid.set(id,allowed(start.x+u*step,start.s+v*step));
    return valid.get(id);
  }
  function sight(a,b){
    const n=Math.ceil(distance(a,b)/.26);
    for(let i=1;i<n;i++){
      const t=i/n;
      if(!allowed(a.x+(b.x-a.x)*t,a.s+(b.s-a.s)*t))return false;
    }
    return true;
  }
  push(start);
  seen.set(0,start);
  while(open.length&&seen.size<18000){
    const from=pop();
    if(seen.get(key(from.u,from.v))!==from)continue;
    if(distance(from,goal)<=stop){
      const points=[];
      for(let n=from;n;n=n.parent)points.push({x:n.x,s:n.s});
      const result=[];
      // Pull taut through the open lanes, but keep the turns through alleys.
      for(let k=points.length-1;k>0;){
        let next=0;
        while(next<k-1&&!sight(points[k],points[next]))next++;
        result.push(points[next]);
        k=next;
      }
      return result;
    }
    for(const [dx,ds] of corners){
      const u=from.u+dx,v=from.v+ds,id=key(u,v);
      const g=from.g+(dx&&ds?Math.SQRT2:1)*step;
      if(g>=(seen.get(id)?.g??Infinity)-.001||!pass(u,v))continue;
      if(dx&&ds&&(!pass(from.u+dx,from.v)||!pass(from.u,from.v+ds)))continue;
      const next={x:start.x+step*u,s:start.s+step*v,u,v,g,parent:from};
      next.f=g+distance(next,goal);
      seen.set(id,next);
      push(next);
    }
  }
  return null;
}

export function createFieldGuide(state,storage){
  const progress=new Map();
  try{
    const record=JSON.parse(storage?.getItem(saveKey)??'{}');
    for(const [id,entry] of catalogue){
      const n=record?.[id];
      if(Number.isInteger(n)&&n>0&&n<=entry.sites.length)progress.set(id,n);
    }
  }catch{ /* Missing or malformed storage leaves the original eight stars alone. */ }
  let returning=null,pinned=null,route=null,blocked=false,previous=Infinity,stall=0;
  const stage=task=>progress.get(task.id)??0;
  const done=task=>stage(task)===task.sites.length;
  let discoveries=stories.map(region=>region.filter(done).length);
  // Never expose the title, object or story of an undiscovered secret.
  // Rebuild the display shelf only when another keepsake is collected.
  function album() {
    return stories.map((region,index)=>({name:places[index].name,
      objects:region.map(task=>done(task)?{
        slot:task.slot,id:task.id,title:task.title,artefact:task.artefact,reward:task.reward
      }:null)}));
  }
  let keepsakes=album();
  const current=task=>task.sites[Math.min(stage(task),task.sites.length-1)];
  const canExplore=()=>!state.flight&&!state.handoff;
  function available(id){
    const task=catalogue.get(id);
    return canExplore()&&task?.index===state.index&&!done(task)?task:null;
  }
  function stop(clear=false){
    if(route&&state.target===route[0])state.target=null;
    if(returning)state.auto=false;
    returning=null;
    if(clear)pinned=null;
    route=null;
    blocked=false;
    stall=0;
    previous=Infinity;
  }
  function track(id,guide=false) {
    if(id===null){stop(true);return true;}
    const task=available(id);
    if(!task||task.secret)return false;
    stop();
    pinned=id;
    state.auto=false;
    state.guidedArrival=false;
    state.target=null;
    state.speed=0;
    state.turnRate=0;
    if(guide&&distance(state,current(task))>reach(state)){
      const path=pathToSite(state,current(task));
      if(!path?.length)blocked=true;
      else {route=path;state.target=route[0];}
    }
    return true;
  }
  function followTrail(){
    const running=state.auto;
    stop(true);
    if(running){state.auto=false;return true;}
    beginTour(state);
    const index=state.index;
    const goal=pointFor(index);
    const missed=!state.earned.has(index)&&state.distance>3.5&&goal.s<=state.s+2;
    if(!missed&&Math.abs(state.x-pathX(state.s))<=1.28)return true;
    // A detour can finish behind a wall or beyond the district's star.
    // Complete the detour in normal travel time before handing the reins
    // back to the long-distance controller. A star always waits for E.
    const star=missed||state.nextStop===index;
    const s=star?goal.s-.86:Math.min(state.s,overlookAt-1.2);
    const path=pathToSite(state,{x:pathX(s),s},.69);
    if(!path?.length){state.auto=false;return false;}
    if(star)state.nextStop=index;
    returning=star?'star':'path';
    route=path;
    state.speed=state.turnRate=0;
    state.target=route[0];
    return true;
  }
  function advance(input,dt) {
    if(!pinned&&!returning)return;
    const task=available(pinned);
    if(returning?!state.auto:(!task||state.auto)){stop(true);return;}
    if(!route)return;
    if(Math.abs(input.x)+Math.abs(input.y)>.055){stop();return;}
    const target=route[0];
    if(returning==='star'&&state.distance<3.13){
      stop();
      state.guidedArrival=true;
      state.speed=state.turnRate=0;
      return;
    }
    if(task&&distance(state,current(task))<reach(state)-.23){
      stop();
      state.speed=state.turnRate=0;
      return;
    }
    const left=distance(state,target);
    if(left<.26){
      route.shift();previous=Infinity;stall=0;
      if(!route.length){
        const resume=returning==='path',arrived=returning==='star';
        stop();
        if(resume)beginTour(state);
        if(arrived){
          state.guidedArrival=state.distance<=3.5;
          state.speed=state.turnRate=0;
        }
        return;
      }
      state.target=route[0];
    }else{
      stall=left<previous-.001?0:stall+dt;
      previous=left;
      if(stall>1.8||state.target!==target){stop();blocked=true;return;}
    }
    if(!input.looking&&!state.reduced){
      const goal=route[0];
      state.yaw=angleToward(state.yaw,Math.atan2(goal.x-state.x,goal.s-state.s),1-Math.exp(-dt*3.8));
    }
  }
  function describe(task) {
    const point=current(task);
    const d=distance(state,point),complete=done(task);
    const within=!complete&&d<=reach(state);
    const hidden=task.secret&&!complete;
    const bearing=Math.atan2(point.x-state.x,point.s-state.s)-state.yaw;
    const p=task.puzzle;
    return {id:task.id,secret:task.secret,done:complete,within,
      title:hidden?text('Hidden find','سرّ مخفي'):task.title,
      summary:task.summary,clue:point.clue,action:point.action,site:hidden&&!within?'':point.site,
      step:Math.min(stage(task)+1,task.sites.length),steps:task.sites.length,
      distance:Math.round(d),bearing:Math.atan2(Math.sin(bearing),Math.cos(bearing))*180/Math.PI,
      puzzle:p&&!complete&&stage(task)===task.sites.length-1?
        {type:p.type,prompt:p.prompt,options:p.options,length:p.length}:null,
      slot:complete?task.slot:null,artefact:complete?task.artefact:'',reward:complete?task.reward:''};
  }
  function view() {
    if(!canExplore())return null;
    const index=state.index;
    const items=stories[index].map(describe);
    let near=null;
    for(const item of items)if(item.within&&(!near||item.id===pinned||(near.id!==pinned&&item.distance<near.distance)))near=item;
    const count=discoveries.reduce((sum,n)=>sum+n,0);
    return {index,region:places[index].name,keepsakes,count,total:totalEntries,areaCount:discoveries[index],
      items,pinned,nearby:near?.id??null,guided:!!route&&!returning,blocked};
  }
  function discover(id,answer=[]) {
    const task=available(id);
    if(!task||distance(state,current(task))>reach(state))return {ok:false,done:false,
      message:text('Get closer to the site.','اقترب من الموقع.'),item:task?describe(task):null};
    const puzzle=task.puzzle;
    if(puzzle&&stage(task)===task.sites.length-1&&
       (!Array.isArray(answer)||answer.length!==puzzle.answer.length||puzzle.answer.some((n,i)=>answer[i]!==n))){
      return {ok:false,done:false,item:describe(task),
        message:text('Check the clue and try again.','راجع التلميح وجرّب مرة ثانية.')};
    }
    stop(true);
    state.target=null;
    state.auto=false;
    state.speed=state.turnRate=0;
    progress.set(id,stage(task)+1);
    const complete=done(task);
    if(!complete)pinned=id;
    else {
      discoveries=discoveries.map((n,index)=>index===task.index?n+1:n);
      keepsakes=album();
    }
    let message=complete?task.reward:current(task).clue;
    try{storage.setItem(saveKey,JSON.stringify(Object.fromEntries(progress)));}
    catch{message+=text(' Saved for this visit only.',' التقدّم محفوظ لهذه الزيارة فقط.');}
    return {ok:true,done:complete,item:describe(task),message};
  }
  return {track,advance,discover,followTrail,stop,view,stage,done,current,get pinned(){return pinned},get discoveries(){return discoveries}};
}
