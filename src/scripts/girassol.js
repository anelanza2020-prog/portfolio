import * as T from 'three';
// Girassol — superfícies paramétricas com luz de estúdio calculada por vértice.
(() => {
  const button=document.querySelector('.sun'), canvas=button.querySelector('canvas')
  const {sin,cos,pow,sqrt,PI,min,max}=Math, tau=2*PI, V=T.Vector3
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1.25,1.25,1.38,-1.92,.1,20)
  camera.position.z=6
  const head=new T.Group(), petals=new T.Group(), stem=new T.Group()
  scene.add(stem,head); head.add(petals)
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const over=(a,b,q)=>a.map((v,i)=>v+(b[i]-v)*q)
  const clamp=x=>max(0,min(1,x))
  let seed=7384
  function random(){seed=seed*16807%2147483647;return seed/2147483647}
  // Store the same lit surfaces for the WebGL and software paths.
  function skin(parent,nu,nv,surface,color,gloss=.26,orientation=1){
    const pos=[],rgb=[],index=[],norm=new V(),p=new V(),du=new V(),dv=new V()
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
      let u=i/nu,v=j/nv,k=i*(nv+1)+j
      if(i<nu&&j<nv)index.push(k,k+nv+1,k+1,k+1,k+nv+1,k+nv+2)
      const point=surface(u,v)
      pos.push(...point)
      let a=.0002,b=max(a,min(1-a,u)),c=max(a,min(1-a,v))
      du.fromArray(surface(b+a,c)).sub(p.fromArray(surface(b-a,c)))
      dv.fromArray(surface(b,c+a)).sub(p.fromArray(surface(b,c-a)))
      norm.crossVectors(du,dv).normalize().multiplyScalar(orientation)
      let [x,y,z]=norm.toArray()
      // Softbox above left, bounce from below and a narrow right rim.
      let key=clamp(-.48*x+.68*y+.55*z),shine=clamp(-.31*x+.45*y+.837*z)
      let rim=pow(clamp(.80*x+.48*y+.36*z),5)
      let l=.58+.49*key+.13*rim+.10*max(0,-y)
      let spec=gloss*(.42*pow(shine,9)+.63*pow(shine,52)+.53*rim+.16*pow(1-Math.abs(z),3))
      let dye=color(u,v,point)
      for(let h=0;h<3;h++){
        let ch=dye[h]*[.82+l*.29,l,l*.97][h]/255
        ch=clamp(ch+(1-.82*ch)*spec*(h==2?.86:1))
        rgb.push(ch<=.04045?ch/12.92:pow((ch+.055)/1.055,2.4))
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setIndex(index)
    parent.add(new T.Mesh(g,mat))
  }
  // Inflated fluted petals with curled ends. The golden back row fills the gaps.
  for(let row=1;row>=0;row--){
    let count=14
    for(let i=0;i<count;i++){
      let a=tau*(i+row*.51)/count+.09+random()*.045,dx=cos(a),dy=sin(a)
      let len=.81+random()*.08-row*.067,w=.199+random()*.023-row*.009,twist=random()*.09-.045
      let curl=random()*.105-.072,bend=(random()-.5)*.11
      skin(petals,44,32,(u,v)=>{
        let f=pow(max(0,sin(PI*u)),.51)*(.72+.47*u), theta=tau*v
        let r=.225+len*u, s=w*f*cos(theta)+bend*u*u
        let z=.027+.095*sin(PI*u)+curl*u*u+.105*f*sin(theta)-.031*f*sin(theta)**12+twist*f*cos(theta)-.157*row
        return [dx*r-dy*s,dy*r+dx*s,z]
      },(u,v)=>{
        let t=clamp((u-.1)*1.65),fold=sin(tau*v)
        let base=over([241,108,0],[255,204+11*sin(a*3),7],t)
        let shade=clamp(.52+u*.96)*(.93+.07*fold)*(1-.115*row)
        return [base[0]*(.86+.14*shade),base[1]*shade,base[2]+7*fold]
      },.34,-1)
    }
  }
  const solid=c=>()=>c
  function oval(parent,center,r,c,gloss=.15,n=32,angle=0){
    skin(parent,n,n*2,(u,v)=>{
      let x=r[0]*sin(u*PI)*cos(v*tau),y=r[1]*sin(u*PI)*sin(v*tau)
      return [center[0]+x*cos(angle)-y*sin(angle),center[1]+x*sin(angle)+y*cos(angle),center[2]+r[2]*cos(u*PI)]
    },typeof c==='function'?c:solid(c),gloss)
  }
  oval(head,[0,0,.118],[.504,.504,.233],(u)=>over([98,54,23],[46,21,10],clamp(u*2.6)),.14,52)
  // Three rows of individually rounded seeds follow the outer edge of the disk.
  for(let i=0;i<3;i++){
    let r=.404+.033*i,n=51+i*4
    for(let j=0;j<n;j++){
      let a=(j+i*.4)*tau/n,b=random()
      oval(head,[r*cos(a),r*sin(a),.12+.232*sqrt(1-(r/.505)**2)],[.024,.023,.021],[79+b*32,39+b*22,13+b*10],.14,6,a)
    }
  }
  const ivory=[255,244,179]
  for(let sign of [-1,1])oval(head,[sign*.126,.072,.345],[.035,.09,.021],ivory,.2,18,sign*.03)
  const mouth=t=>{
    let a=(t-.5)*2.14
    return [.228*sin(a),.058-.238*cos(a),.12+.233*sqrt(1-((.228*sin(a))**2+(.058-.238*cos(a))**2)/.504**2)+.004]
  }
  skin(head,52,14,(u,v)=>{
    let [x,y,z]=mouth(u),a=(u-.5)*2.14
    return [x-.019*sin(a)*cos(tau*v),y+.019*cos(a)*cos(tau*v),z+.019*sin(tau*v)]
  },solid(ivory),.16,-1)
  for(let i of [0,1])oval(head,mouth(i),[.019,.019,.019],ivory,.16,10)

  // A curved stem and two folded leaves.
  const stalk=t=>.215*sin(t*3.92)+.055*t
  skin(stem,60,36,(u,v)=>[stalk(u)+.065*cos(v*tau),-2.5*u,-.22+.063*sin(v*tau)],u=>over([12,59,23],[58,143,46],clamp((u-.29)*5)),.20,-1)
  for(let sign of [1,-1]){
    let start=sign===1?1.58:1.8,base=stalk(start/2.5),reach=sign===1?.94:1.06
    skin(stem,50,44,(u,v)=>{
      let f=pow(max(0,sin(u*PI)),.77),c=cos(v*tau),s=sin(v*tau)
      let x=base+sign*(reach*u-.125*c*f)
      let y=-start+u*(sign===1?.78:.57)+f*(.117+.255*c)
      let z=-.2+.145*f*s+.13*f*Math.abs(c)+.025*f*c-.05*u
      return [x,y,z]
    },(u,v)=>{
      let ridge=pow(sin(v*tau),100)
      let green=over([8,78,30],[101,177,37],clamp(.32+u*.56+cos(v*tau)*.29))
      return over(green,[160,194,45],ridge*.6)
    },.25,-sign)
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let gl
  try{gl=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})}catch{}
  const touch=matchMedia('(max-width:760px), (pointer:coarse)')
  const target={x:0,y:0,spin:0,travel:0,scroll:0},now={...target}
  let visible=true,frame=0,lastFrame=0
  function pose(){
    const scroll=now.scroll
    const progress=touch.matches?now.travel:0
    const sway=sin(progress*PI*2)
    head.rotation.set(.015-now.y*.18+scroll*.12+sway*.11,-.27+now.x*.34+.43*sin(progress*PI),.155+now.x*.09+scroll*.24-.32*progress)
    petals.rotation.z=now.spin-progress*1.65
    head.position.x=now.x*.058+.067*sway
    stem.rotation.z=-now.x*.019+.047*sway
  }
  function fit(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const width=max(2.45,3.07*w/h), height=width*h/w
    camera.left=-width/2;camera.right=width/2
    camera.top=1.19+(height-3.07)*.33;camera.bottom=camera.top-height
    camera.updateProjectionMatrix()
    pose()
    if(gl){
      const ratio=min(touch.matches?1.65:2,devicePixelRatio||1)
      if(gl.getPixelRatio()!==ratio)gl.setPixelRatio(ratio)
      gl.setSize(w,h,false);gl.render(scene,camera)
    }else{software(w,h)}
  }
  // Depth-buffered projection when hardware acceleration is unavailable.
  function software(w,h){
    const rate=min(2,1300/h),W=canvas.width=Math.round(w*rate),H=canvas.height=Math.round(h*rate)
    const ctx=canvas.getContext('2d')
    if(!ctx)return
    const pixels=ctx.createImageData(W,H),data=pixels.data,depth=new Float32Array(W*H).fill(-Infinity)
    const sv=W/(camera.right-camera.left),v=new V()
    scene.updateMatrixWorld(true)
    scene.traverse(o=>{
      if(!o.geometry)return
      let g=o.geometry,attr=g.attributes,tri=g.index.array,pt=[],col=attr.color.array
      for(let i=0;i<attr.position.count;i++){
        v.fromBufferAttribute(attr.position,i).applyMatrix4(o.matrixWorld)
        pt.push([(v.x-camera.left)*sv,(camera.top-v.y)*sv,v.z])
      }
      for(let i=0;i<tri.length;i+=3){
        const a=tri[i],b=tri[i+1],c=tri[i+2],[x0,y0,z0]=pt[a],[x1,y1,z1]=pt[b],[x2,y2,z2]=pt[c]
        const den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
        if(Math.abs(den)<1e-7)continue
        const bottom=min(H-1,max(y0,y1,y2)),right=min(W-1,max(x0,x1,x2))
        for(let y=max(0,Math.ceil(min(y0,y1,y2)));y<=bottom;y++)for(let x=max(0,Math.ceil(min(x0,x1,x2)));x<=right;x++){
          let s=((y1-y2)*(x-x2)+(x2-x1)*(y-y2))/den,t=((y2-y0)*(x-x2)+(x0-x2)*(y-y2))/den,q=1-s-t
          if(s<0||t<0||q<0)continue
          let k=y*W+x,z=s*z0+t*z1+q*z2
          if(z<=depth[k])continue
          depth[k]=z
          for(let m=0;m<3;m++){
            let l=col[3*a+m]*s+col[3*b+m]*t+col[3*c+m]*q
            data[4*k+m]=255*(l<.00313?12.92*l:1.055*pow(l,1/2.4)-.055)
          }
          data[k*4+3]=255
        }
      }
    })
    ctx.putImageData(pixels,0,0)
  }
  function tick(time){
    frame=0
    if(!visible||reduced.matches||!gl){lastFrame=0;return}
    const dt=lastFrame?min(40,time-lastFrame):1000/60
    lastFrame=time
    const follow=1-Math.exp(-dt/(touch.matches?145:86))
    const turn=1-Math.exp(-dt/(touch.matches?185:115))
    let more=false
    for(let k in now){
      now[k]+=(target[k]-now[k])*(k==='travel'||k==='scroll'?follow:turn)
      if(Math.abs(target[k]-now[k])>.0006)more=true
      else now[k]=target[k]
    }
    pose();gl.render(scene,camera)
    if(more)wake()
    else lastFrame=0
  }
  function wake(){if(!frame&&visible&&gl&&!reduced.matches)frame=requestAnimationFrame(tick)}
  function track(){
    const r=button.getBoundingClientRect()
    visible=r.bottom>0&&r.top<innerHeight
    if(!r.height)return
    const mobile=touch.matches&&!reduced.matches
    target.scroll=mobile||reduced.matches?0:clamp(-r.top/r.height)
    // Use the entire visible journey, starting as soon as the page moves.
    const start=min(innerHeight,r.top+window.scrollY)
    target.travel=mobile?clamp((start-r.top)/max(1,start+r.height*.36)):0
    if(!gl){
      const bend=sin(target.travel*PI*2)*4.2
      canvas.style.rotate=mobile?bend+'deg':''
      return
    }
    if(!visible){now.travel=target.travel;now.scroll=target.scroll;return}
    wake()
  }
  window.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||!visible)return
    target.x=2*e.clientX/innerWidth-1;target.y=2*e.clientY/innerHeight-1;wake()
  },{passive:true})
  button.addEventListener('click',()=>{
    if(reduced.matches)return
    target.spin+=tau*3/14
    if(!gl){now.spin=target.spin;fit()}
    wake()
  })
  window.addEventListener('scroll',track,{passive:true})
  touch.addEventListener('change',track)
  reduced.addEventListener('change',()=>{target.x=target.y=now.x=now.y=now.travel=now.scroll=0;track();fit()})
  new ResizeObserver(()=>{track();fit()}).observe(button)
  fit();track()
})()
