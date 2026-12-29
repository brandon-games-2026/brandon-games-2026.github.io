// World units and seconds. Simulation and rendering sample the same opening
// at the same travel distance, including during pause and frame drops.
export const spacing=16.5, start=19
export const flightSpeed=score=>15+Math.min(6,score*.30)

export function makeCourse(random=Math.random){
  const course=[]
  function reset(){
    course.length=0
    for(const target of [5.65,6.45,4.96])append(target)
  }
  function append(target){
    const i=course.length
    const moving=i>=5 && (i%4===1 || (i>=10 && i%4===3))
    const amplitude=moving ? Math.min(.86,.42+i*.021)*(random()<.5?1:-1) : 0
    course.push({at:start+i*spacing, target, amplitude, center:target,
      half:2.33-Math.min(.61,.049*i)-Math.min(.23,.013*Math.max(i-12,0))+(moving ? .095:0)})
  }
  function gate(i,distance){
    while(i>=course.length){
      const last=course.at(-1).target
      const delta=(.86+random()*Math.min(1.45,.65+course.length*.07))*(random()<.5?1:-1)
      append(last+delta>8.25 || last+delta<3.25 ? last-delta : last+delta)
    }
    const g=course[i]
    g.center=g.target+g.amplitude*Math.sin(((distance??g.at)-g.at)*.15)
    return g
  }
  reset()
  return {gate,reset}
}
