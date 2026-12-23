// Garden-only progression. Daily and ghost boards never construct this object.
const companions = [
  {name:'Pip',tier:0,unlock:0,perk:'Every star peg gives an extra seed.'},
  {name:'Posy',tier:2,unlock:50,perk:'Gold Rush lasts three drops longer.'},
  {name:'Sunny',tier:5,unlock:150,perk:'Shake recharges in four merges.'},
  {name:'Cap',tier:7,unlock:300,perk:'Every tenth drop is a wild seed.'}
];
class Garden {
  constructor(friend, emit) {
    this.friend=friend;
    this.emit=emit;
    this.charge=0;
    this.rush=0;
    this.rushes=0;
    this.stars=0;
    this.growth=0;
    this.target=2;
    this.shakes=0;
    this.power=0;
    this.cost=friend===2?4:7;
    this.bonus=0;
    this.wild=0;
    this.completed=0;
    this.progress=0;
    this.orders=[
      ['Hit pegs',12,'wild seed'],
      ['Merge pairs',4,'+3 seeds'],
      ['Hit special pegs',5,'wild seed'],
      ['Merge pairs',8,'+4 seeds'],
      ['Hit pegs',40,'wild seed']
    ];
  }
  get order(){return this.orders[this.completed%this.orders.length];}
  extra(S,n){
    this.bonus+=n;
    S.bag+=n;
  }
  tick(S,kind,x,y){
    if(this.order[0]!==kind || ++this.progress<this.order[1])return;
    const prize=this.order[2];
    if(prize==='wild seed')this.wild++;
    else this.extra(S,parseInt(prize));
    this.completed++;
    this.progress=0;
    this.emit({k:'order',x,y,prize});
  }
  fill(S,n){
    if(this.rush)return;
    this.charge+=n;
    if(this.charge<100)return;
    this.charge=0;
    this.rush=this.friend===1?11:8;
    this.rushes++;
    this.extra(S,2);
    this.emit({k:'rush'});
  }
  peg(S,p){
    this.tick(S,'Hit pegs',p.x,p.y);
    if(p.t!=='leaf')this.tick(S,'Hit special pegs',p.x,p.y);
    this.fill(S,1);
    if(this.target!==p.i)return;
    this.stars++;
    if(this.stars%5===0)this.growth++;
    const n=this.friend===0?2:1;
    this.extra(S,n);
    this.target=(p.i+3+(this.stars%4))%16;
    this.fill(S,14);
    this.emit({k:'starPeg',x:p.x,y:p.y,n});
  }
  merge(S,x,y){
    this.tick(S,'Merge pairs',x,y);
    this.fill(S,3+Math.min(S.chain,4));
    this.power=Math.min(this.cost,this.power+1);
  }
  drop(S,b){
    if(this.wild || (this.friend===3 && S.drops%10===0)){
      if(this.wild)this.wild--;
      b.m.push('rainbow');
      this.emit({k:'wild',x:b.x,y:b.y});
    }
    if(this.rush){
      this.rush--;
      if(!b.m.includes('gold'))b.m.push('gold');
      b.goldRush=true;
      S.cool=20;
    }else{
      S.cool=36;
      this.fill(S,3);
    }
  }
  shake(S){
    if(this.power<this.cost || S.over)return false;
    this.power=0;
    this.shakes++;
    S.overT=0;
    for(const b of S.B){
      if(!b.inJar)continue;
      b.vx=(S.rng()-.5)*620;
      b.vy=-150-S.rng()*230;
    }
    return true;
  }
}
