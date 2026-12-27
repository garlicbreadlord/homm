// The lanes of Harrow's old town, on the hill west of the river: the plan that city.js lays out. Buildings in src/oldtown.js.
// Lanes are narrower than a car needs, so nobody drives here (robotaxi.js and traffic.js want 5.5 m).
export const OLD={x0:-452,x1:-249,z0:-196,z1:196,cx:-338,cz:0};           // the quarter itself
export const SQUARE={x:-330,z:0,w:44,d:58};                               // before the cathedral, which stands to the west of it
export const CHURCH={x:-385,z:0};
export const COBBLE=[[OLD.x0,OLD.x1,OLD.z0,OLD.z1]];
export const inOld=(x,z,m=0)=>x>OLD.x0-m&&x<OLD.x1+m&&z>OLD.z0-m&&z<OLD.z1+m;
// id, name, kind, points, what the ends meet
const QUAY=[1,1]; // the side of the two quay roads that looks west
const LANES=[
  ['l1','4TH LANE','cobb',[[-246,1],[-266,7],[-287,-3],[-309,1]]],
  ['l2','6TH LANE','cobb',[[-240,-104],[-266,-108],[-296,-88],[-318,-62],[-328,-27]],'dock0'],
  ['l3','2ND LANE','cobb',[[-240,104],[-268,92],[-296,88],[-320,60],[-329,27]],'dock1'],
  ['l4','A LANE','cobbn',[[-296,-88],[-281,-62],[-294,-32],[-287,-3]],'l2','l1'],
  ['l5','B LANE','cobbn',[[-287,-3],[-279,28],[-294,56],[-296,88]],'l1','l3'],
  ['l6','C LANE','cobb',[[-318,-62],[-350,-68],[-388,-62],[-420,-36],[-430,2],[-421,42],[-390,66],[-352,70],[-320,60]],'l2','l3'],
  ['l7','7TH LANE','cobbn',[[-296,-88],[-310,-118],[-342,-136],[-378,-128],[-402,-100],[-398,-56]],'l2','l6'],
  ['l8','8TH LANE','cobb',[[-240,-147],[-264,-154],[-290,-142],[-310,-118]],'dock0','l7'],
  ['l9','1ST LANE','cobbn',[[-296,88],[-308,116],[-340,134],[-378,126],[-402,98],[-396,62]],'l3','l6'],
  ['l10','D LANE','cobb',[[-240,147],[-264,154],[-290,140],[-308,116]],'dock1','l9'],
  ['l11','E LANE','cobbn',[[-240,-52],[-262,-48],[-281,-62]],'dock0','l4'],
  ['l12','F LANE','cobbn',[[-240,52],[-260,46],[-283,42]],'dock1','l5']];
export function lanes(road){for(const[id,name,kind,pts,a,b]of LANES)road(id,name,kind,pts,{...(a?{a}:{}),...(b?{b}:{})})}
const MIX=[['ot_shop','ot_crest','ot_tall2','ot_shop3','ot_wide2','ot_slim2','ot_shop2'],['ot_crest2','ot_tall','ot_shop2','ot_corner','ot_slim','ot_shop','ot_wide'],['ot_tall2','ot_shop3','ot_slim2','ot_crest','ot_shop','ot_corner2','ot_shop2','ot_tall']];
const EVERY=['ot_shop2','ot_tall','ot_slim'];
export function oldLots({byId,tryLot}){
  // walks along a lane in half metres and closes the row: a kind that fits stands as near to the lane as its bend allows
  const at=(r,s,sd,k)=>{for(const set of[.05,.4,.8,1.3,1.9]){const l=tryLot(r,s,sd,k,{set,gap:.01,back:.3,tag:k});if(l)return l}return null},HW=k=>({shop:3.4,tall:2.9,cres:4.3,slim:2.5,corn:4.6,wide:5.8})[k.slice(3,7)];
  const row=(id,sd,L,from=1,to=1)=>{const r=byId[id];let n=0,s=from;while(s<r.len-to){let l=null;for(const k of[L[n%L.length],L[(n+1)%L.length],...EVERY]){for(let u=0;u<2.6&&!l;u+=.4)if(l=at(r,s+HW(k)+u,sd,k))s+=u+2*HW(k)-.3;if(l)break}if(l)n++;else s+=1}};
  const one=(id,at,sd,k)=>{const r=byId[id];for(let j=0;j<24;j++)for(const set of[.05,.5,1.2])if(tryLot(r,r.len*at+(j%2?-j:j)*.7,sd,k,{set,gap:.01,back:.3,tag:k}))return};
  one('l1',.6,1,'ot_pub');one('l3',.5,-1,'ot_corner');one('l2',.55,1,'ot_corner');one('l6',.3,-1,'ot_pub');
  // the quay: the first row that one sees from the bridges
  for(const id of['dock0','dock1'])row(id,id==='dock0'?QUAY[0]:QUAY[1],['ot_crest','ot_shop3','ot_tall2','ot_wide','ot_shop','ot_corner2','ot_crest2'],2,2);
  ['l1','l2','l3','l6','l4','l5','l8','l10','l7','l9','l11','l12'].forEach((id,i)=>{for(const sd of[1,-1])row(id,sd,MIX[(i+(sd>0))%3])})}
