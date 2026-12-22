// All positions on the illustrated layers use the 1536 × 1024 source coordinates.
const el = selector => document.querySelector(selector);
const journey=el('.journey'), screenBox=el('.screen'), intro=el('.intro');
const original=el('.intro img'), canvas=el('#waterfront'), film=el('.film');
const copy=el('.intro .wrap'), ending=el('.end-scene'), board=el('#board');
const captions=[...document.querySelectorAll('.captions article')];
const ctx=canvas.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const {sin,cos,PI}=Math;
const clamp=t=>Math.min(1,Math.max(0,t));
const mix=(a,b,t)=>a+(b-a)*t;
function smooth(a,b,t){
    const u=clamp((t-a)/(b-a));
    return u*u*(3-2*u);
}
function image(url){
    const img=new Image();
    img.src=url;
    return img.decode().then(()=>img);
}
let day,night,width,height,offset,start,span,topY,dpr;
let current=0,target=0,frame=0,lastTime=0,active=false;
const silhouette=new Path2D(`M308 846 Q309 834 337 833 L337 776 Q322 767 324 744 Q325 724 349 723
Q457 704 582 693 L636 620 Q645 600 741 595 L741 580 Q744 572 755 573 L762 559 Q770 555 837 558
Q846 558 851 575 Q875 568 872 594 L874 598 Q984 602 1021 624 Q1050 635 1080 695 L1172 706
Q1184 707 1183 727 L1184 779 Q1202 778 1194 803 Q1194 813 1172 813 L1134 821 L1119 819
Q1117 896 1079 895 Q1043 898 1029 850 L861 883 L839 886 Q823 961 775 959 L740 959
Q701 957 686 900 L478 901 Q462 941 415 936 Q378 935 366 887 L319 882 Q307 879 309 871 L313 862Z`);
const shadow=new Path2D('M307 944 Q308 939 441 928 L704 890 1123 864 Q1232 862 1190 873 L766 969 Q285 952 307 944');
const paint=(img)=>ctx.drawImage(img,0,0,1536,1024);
let cab,particles=[];
function prepareCab(){
    cab=document.createElement('canvas');
    cab.width=1536;cab.height=1024;
    const brush=cab.getContext('2d');
    brush.clip(silhouette);
    brush.drawImage(original,0,0,1536,1024);
}
function dot(x,y,r,c){
    ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill();
}
function glow(x,y,r,color){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
}
function wheel(x,y,rx,ry,turn){
    // Rotate only the inset hub in its own inclined plane. The tire stays in the wheel arch.
    ctx.save();
    ctx.translate(x,y);ctx.rotate(.09);ctx.scale(rx,ry);
    ctx.beginPath();ctx.arc(0,0,1,0,2*PI);ctx.clip();
    ctx.rotate(turn);ctx.scale(1/rx,1/ry);ctx.rotate(-.09);ctx.translate(-x,-y);
    ctx.drawImage(cab,x-55,y-72,110,144,x-55,y-72,110,144);
    ctx.translate(x,y);ctx.rotate(.09);ctx.scale(rx,ry);
    ctx.globalAlpha=smooth(0,8,Math.abs(turn));
    ctx.strokeStyle='#fff5bd95';ctx.lineWidth=.045;
    for(let n=0;n<3;n++){
        ctx.beginPath();ctx.arc(0,0,.78,n*PI*2/3,n*PI*2/3+.48);ctx.stroke();
    }
    ctx.restore();
}
function drawTaxi(p,dark,travel){
    ctx.fillStyle='#051f22ad';ctx.fill(shadow);
    paint(cab);
    ctx.save();ctx.clip(silhouette);
    wheel(765,881,30,54,-travel/78);
    wheel(1088,831,20,38,-travel/78);
    const reflection=(travel*1.4)%1440;
    ctx.save();ctx.globalAlpha=smooth(.09,.17,p);
    ctx.transform(1,0,-.42,1,reflection-50,0);
    const highlight=ctx.createLinearGradient(0,0,120,0);
    highlight.addColorStop(0,'#fffbd100');highlight.addColorStop(.5,'#fffbd146');highlight.addColorStop(1,'#fffbd100');
    ctx.fillStyle=highlight;ctx.fillRect(0,580,120,250);ctx.restore();
    if(dark>0){
        const shade=ctx.createLinearGradient(0,558,0,938);
        shade.addColorStop(0,'#08355655');shade.addColorStop(.5,'#0e254b61');shade.addColorStop(1,'#001327bf');
        ctx.globalAlpha=dark;ctx.fillStyle=shade;ctx.fillRect(285,545,938,432);
        ctx.globalAlpha=1;
    }
    ctx.restore();
    const lights=smooth(.46,.555,p);
    if(!lights)return;
    ctx.save();ctx.globalAlpha=lights;ctx.globalCompositeOperation='lighter';
    for(const [x,y] of [[342,750],[376,750],[621,759],[655,760]]){
        const beam=ctx.createLinearGradient(x,y,x-490,y+125);
        beam.addColorStop(0,'#fff4a039');beam.addColorStop(1,'#ffcc6a00');
        ctx.beginPath();ctx.moveTo(x,y-12);ctx.lineTo(x-500,y+20);ctx.lineTo(x-510,y+260);ctx.lineTo(x,y+14);
        ctx.fillStyle=beam;ctx.fill();
        glow(x,y,87,'#ffb735ab');dot(x,y,15,'#fff5ca');
    }
    glow(807,578,88,'#ffba414a');glow(1181,751,43,'#ff4516b3');
    ctx.restore();
}
function atmosphere(p,dark){
    const descent=smooth(.12,.28,p);
    ctx.save();
    const sx=1128-61*descent, sy=190+206*descent;
    ctx.globalAlpha*=1-smooth(.38,.51,p);
    glow(sx,sy,158,'#ffb5265e');
    dot(sx,sy,82-8*descent,descent>.52?'#ff9b35':'#ffbd05');
    ctx.globalAlpha*=1-smooth(.34,.46,p);
    for(let i=0;i<3;i++){
        const x=1245+36*i-1150*smooth(.05,.52,p);
        const y=272-27*i-113*sin(p*6);
        const beat=6*sin(p*140+i);
        ctx.beginPath();ctx.moveTo(x-15,y+beat);
        ctx.quadraticCurveTo(x-6,y-6,x,y+2);
        ctx.quadraticCurveTo(x+6,y-5,x+15,y+beat);
        ctx.strokeStyle='#124c44';ctx.lineWidth=3;ctx.stroke();
    }
    ctx.restore();
    ripples(p,false);
}
function ripples(p,isNight){
    const intensity=ctx.globalAlpha;
    ctx.save();
    for(let i=0;i<105;i++){
        const x=(i*277)%1290,y=640+(i*89)%67;
        ctx.globalAlpha=(.25+.22*sin(i+p*130))*intensity;
        ctx.fillStyle=isNight?'#ffcf68':'#fff7cf';
        ctx.fillRect(x+sin(i+p*52+coast*.004)*14,y,7+12*sin(i+p*51),1.7);
    }
    ctx.restore();
}


// The rear of the cab is farther from the camera. Street markings, posts
// and wheel rotations share one distance, with perspective along the curb.
let asphalt,coast=0,stops=[];
function createAsphalt(){
    asphalt=document.createElement('canvas');
    asphalt.width=512;asphalt.height=192;
    const g=asphalt.getContext('2d');
    for(let i=0;i<17500;i++){
        g.fillStyle=i%2?'#fff6cc35':'#07172541';
        g.fillRect(Math.random()*512,Math.random()*192,1+Math.random()*3,1);
    }
}
function rgb(a,b,t){
    return 'rgb('+a.map((v,i)=>Math.round(mix(v,b[i],t))).join(',')+')';
}
function street(p,travel,dark,s,vh){
    const warm=smooth(.29,.45,p)*(1-smooth(.46,.6,p));
    const water=1-smooth(.35,.42,p)+smooth(.625,.695,p);
    const horizon=height-vh*(.19+.017*water);
    const tilt=Math.min(.102,vh/width*.14);
    const lane=width*.5;
    const road=(x)=>horizon-(x-lane)*tilt;
    const speed=travel*s;
    const unit=Math.max(.32,s);
    function repeat(gap,factor,draw){
        const period=unit*gap;
        for(let x=(speed*factor)%period-period;x<width+period;x+=period){
            const perspective=1.22-.44*x/width;
            draw(x,road(x),perspective*unit);
        }
    }
    const stone=rgb([231,209,161],[63,80,85],dark);
    const asphaltColor=rgb([179,163-35*warm,125-45*warm],[17,38,49],dark);
    ctx.save();
    ctx.translate(0,road(0));ctx.transform(1,-tilt,0,1,0,0);
    const shade=ctx.createLinearGradient(0,0,0,vh*.28);
    shade.addColorStop(0,asphaltColor);shade.addColorStop(1,rgb([137,125,97],[5,23,32],dark));
    ctx.fillStyle=shade;ctx.fillRect(0,0,width,vh);
    ctx.globalAlpha=.6;
    ctx.fillStyle=ctx.createPattern(asphalt,'repeat');
    ctx.translate(speed%512,0);ctx.fillRect(-512,0,width+512,vh);
    ctx.restore();
    // The city curb and the waterfront railing move more slowly than the lane nearest the camera.
    ctx.save();
    ctx.beginPath();ctx.moveTo(0,road(0));ctx.lineTo(width,road(width));
    ctx.lineTo(width,road(width)-19*unit);ctx.lineTo(0,road(0)-29*unit);ctx.closePath();
    ctx.fillStyle=stone;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#132c3480';ctx.stroke();
    repeat(110,.73,(x,y,k)=>{
        ctx.fillStyle='#23352f65';ctx.fillRect(x,y-15*k,1.4*k,14*k);
    });
    ctx.globalAlpha=water;
    // The solid low parapet hides the fixed curb as the moving rails take over.
    ctx.save();
    ctx.translate(0,road(0));ctx.transform(1,-tilt,0,1,0,0);
    const lip=unit*64;
    ctx.fillStyle=rgb([112,133,111],[22,47,54],dark);
    ctx.fillRect(0,-lip,width,lip-20*unit);
    ctx.fillStyle=stone;ctx.fillRect(0,-lip,width,5*unit);
    ctx.fillStyle='#11282744';
    const spacing=145*unit;
    for(let x=(speed*.73)%spacing;x<width;x+=spacing)ctx.fillRect(x,-lip,2*unit,lip-20*unit);
    ctx.restore();
    ctx.strokeStyle=dark>.5?'#112831':'#153e39';
    for(const rise of [91,140]){
        ctx.beginPath();ctx.moveTo(0,road(0)-rise*unit*1.22);ctx.lineTo(width,road(width)-rise*unit*.78);
        ctx.lineWidth=5*unit;ctx.stroke();
    }
    repeat(165,.73,(x,y,k)=>{
        ctx.fillStyle=ctx.strokeStyle;
        ctx.fillRect(x-5*k,y-151*k,10*k,151*k-64*unit);
        ctx.fillRect(x-10*k,y-64*unit-12*k,20*k,12*k);
        dot(x,y-154*k,8*k,ctx.strokeStyle);dot(x-2*k,y-157*k,2.7*k,stone);
    });
    ctx.restore();
    repeat(445,1.25,(x,y,k)=>{
        const base=y+vh*.192;
        ctx.fillStyle=dark>.5?'#c2b583':'#ffefbf';
        ctx.beginPath();ctx.moveTo(x,base);ctx.lineTo(x+203*k,base-203*k*tilt);
        ctx.lineTo(x+191*k,base-203*k*tilt+8*k);ctx.lineTo(x-12*k,base+8*k);ctx.fill();
    });
    repeat(1390,.75,(x,y,k)=>{
        // A continuous row of lamps supplies near-field parallax.
        ctx.save();ctx.translate(x,y-mix(15*k,64*unit,water));ctx.scale(k,k);
        const iron=rgb([28,67,58],[6,27,37],dark);
        ctx.fillStyle=iron;
        ctx.fillRect(-14,-50,28,50);ctx.fillRect(-8,-94,16,80);
        ctx.fillRect(-5,-358,10,310);ctx.fillRect(-17,-363,34,10);
        ctx.fillRect(-19,-12,38,12);
        ctx.fillStyle='#ffdf983d';ctx.fillRect(-3,-344,2,250);
        dot(0,-387,30,iron);dot(0,-387,26,dark>.35?'#ffdc81':'#fbebc1');
        ctx.globalAlpha=dark;glow(0,-387,124,'#ffbc5677');glow(0,-387,42,'#fff0a5eb');
        ctx.restore();
    });
    if(dark>.1){
        ctx.save();ctx.globalAlpha=dark*.32;
        repeat(390,.55,(x,y,k)=>{
            ctx.save();ctx.translate(x,y);ctx.scale(.19,1);glow(0,0,180*k,'#ffbe63ab');ctx.restore();
        });
        ctx.restore();
    }
}
function backdrop(i,p,u,vh){
    const [img,focus,center,extent]=stops[i];
    const portrait=width/vh<.87;
    const header=offset+(portrait?Math.min(256,vh*.32):Math.min(vh*.15,99));
    const scale=Math.max((height-header)/extent,width/1650);
    const horizontal=(p-center)*scale*1440;
    const anchor=portrait ? .53 : .645;
    const x=width*anchor-focus*scale+horizontal;
    // Keep the bridge tower inside frame even on narrow portrait screens.
    const bridgeX=width*.55-1350*scale+horizontal;
    const origin=i===4 ? Math.max(width-1536*scale,portrait?bridgeX:x) : x;
    return {x:mix(start.x,origin,u),y:mix(start.y,height-extent*scale,u),s:mix(start.s,scale,u),img};
}
function scenery(base,i,p){
    ctx.save();layer(base);
    const img=base.img;
    const outsideTop=Math.max(0,(base.y-offset)/base.s);
    const sky=['#f8f6ef','#fff4e0','#efa26f','#0a243a','#031e2a'][i];
    const edge=['#30544b','#285550','#302e27','#081e2b','#031e2a'][i];
    const startX=-base.x/base.s,endX=startX+width/base.s;
    if(outsideTop){
        ctx.fillStyle=sky;ctx.fillRect(startX,-outsideTop-2,endX-startX,outsideTop+3);
    }
    if(startX<0||endX>1536){
        const fade=ctx.createLinearGradient(0,0,0,840);
        fade.addColorStop(0,sky);fade.addColorStop(i<2 ? .4 : .16,i<2?sky:edge);fade.addColorStop(1,edge);
        ctx.fillStyle=fade;ctx.fillRect(startX,0,endX-startX,1024);
        // Repeat only a narrow edge of architecture, never the ferry or the bridge.
        if(startX<0){
            ctx.save();ctx.scale(-1,1);
            ctx.drawImage(img,0,0,Math.min(90,-startX),1024,0,0,-startX,1024);
            ctx.restore();
        }
        if(endX>1536){
            ctx.save();ctx.translate(3072,0);ctx.scale(-1,1);
            ctx.drawImage(img,1446,0,90,1024,3072-endX,0,endX-1536,1024);
            ctx.restore();
        }
    }
    paint(img);
    if(outsideTop){
        const haze=ctx.createLinearGradient(0,-1,0,Math.min(110,outsideTop+28));
        haze.addColorStop(0,sky);haze.addColorStop(1,sky+'00');
        ctx.fillStyle=haze;ctx.fillRect(startX,-1,endX-startX,116);
    }
    if(i===0)atmosphere(p,0);
    if(i===1||i===4) ripples(p,i===4);
    if(i===2)glow(437,370,190,'#ff9d4166');
    if(i===3){
        glow(1035,605,172,'#ffb34a4d');glow(390,487,195,'#ff856744');
    }
    if(i===4)traceRoutes(.57+.17*clamp((p-.69)/.14));
    ctx.restore();
}
// Trace the bridge deck, embankment and lane markings in the same world coordinates.
const routes=[
    new Path2D('M1536 464 Q1290 489 1022 570'),
    new Path2D('M0 623 C500 618 953 646 1390 645'),
    new Path2D('M1510 714 Q1520 753 0 918'),
    new Path2D('M1530 752 Q1320 841 0 1010')
];
function traceRoutes(p){
    ctx.save();ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=smooth(.57,.665,p)*(1-smooth(.718,.85,p))*.84;
    ctx.lineCap='round';
    routes.forEach((route,i)=>{
        const t=smooth(.57+i*.02,.722+i*.016,p);
        ctx.setLineDash([1600*t,2000]);
        ctx.strokeStyle=i%2?'#79efdf33':'#ffaf383d';ctx.lineWidth=9;ctx.stroke(route);
        ctx.strokeStyle=i%2?'#a5fff4':'#ffcd52';ctx.lineWidth=2;ctx.stroke(route);
    });
    ctx.restore();
}

// Sample lit windows and the actual cab silhouette, then give each particle a
// fixed destination. Reversing the scroll retraces the same path.
function prepareParticles(){
    const sampler=document.createElement('canvas');
    sampler.width=1536;sampler.height=1024;
    const brush=sampler.getContext('2d',{willReadFrequently:true});
    brush.drawImage(night,0,0,1536,1024);
    const pixels=brush.getImageData(0,0,1536,1024).data;
    let seed=2024;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<34000&&particles.length<1450;i++){
        const x=Math.floor(rand()*1536),y=Math.floor(140+rand()*560);
        if(pixels[(y*1536+x)*4]>136)particles.push({x,y,taxi:false});
    }
    for(let i=0;i<1250;i++){
        const x=310+rand()*885,y=558+rand()*399;
        if(brush.isPointInPath(silhouette,x,y))particles.push({x,y,taxi:true});
    }
    particles.forEach((pt,i)=>{
        const angle=rand()*PI*2, radius=Math.sqrt(-2*Math.log(.004+rand()*.996));
        Object.assign(pt,{group:i%3,dx:cos(angle)*radius,dy:sin(angle)*radius,delay:rand(),r:.6+rand()*1.6});
    });
}
function graph(p,background,vehicle){
    const phase=smooth(.63,.76,p);
    if(!phase)return;
    ctx.save();
    ctx.globalAlpha=smooth(.67,.87,p);
    ctx.fillStyle='#04262a';ctx.fillRect(0,0,width,height);
    const mobile=width<=760 && height-offset>440, usable=height-offset;
    const cx=width*(mobile ? .5:.72),cy=offset+usable*(mobile ? .735:.55);
    const unit=Math.min(width*(mobile ? .78:.415),usable*(mobile ? .44:.7));
    const clusters=[[-.26,.11,'#ffce49'],[.02,-.23,'#82e2c2'],[.282,.135,'#ff9466']];
    const final=smooth(.82,.99,p);
    ctx.globalAlpha=final;
    glow(cx,cy,unit*.87,'#16525095');
    for(const [a,b,color] of clusters){
        const x=cx+unit*a,y=cy+unit*b;
        glow(x,y,unit*.26,color+'2b');
        ctx.beginPath();ctx.arc(x,y,.181*unit,0,2*PI);
        ctx.strokeStyle=color+'52';ctx.lineWidth=1;ctx.stroke();
        dot(x,y,4,color);
    }
    const stride=width<600?2:1;
    for(let i=0;i<particles.length;i+=stride){
        const pt=particles[i],origin=pt.taxi?vehicle:background;
        const sx=pt.x*origin.s+origin.x,sy=pt.y*origin.s+origin.y;
        const [a,b,color]=clusters[pt.group];
        const t=smooth(.69+pt.delay*.085,.92+pt.delay*.066,p);
        const swirl=sin(t*PI)*unit;
        const x=mix(sx,cx+unit*(a+.078*pt.dx+.028*pt.dy),t)+swirl*.26*sin(pt.delay*45+t*4);
        const y=mix(sy,cy+unit*(b+.064*pt.dy),t)-swirl*(.3+.24*cos(i+t*5));
        ctx.globalAlpha=phase*(.4+.6*pt.delay);
        ctx.fillStyle=t<.28?'#ffdd82':color;
        const size=pt.r*(mobile?1:1.45);
        ctx.fillRect(x,y,size,size);
    }
    ctx.restore();
}
function layer({x,y,s}){
    ctx.setTransform(dpr*s,0,0,dpr*s,dpr*x,dpr*y);
}

// Each landmark stays legible for about one viewport of scrolling.
const cuts=[.245,.385,.52,.655];
const ranges=[[.119,.15,.21,.242],[.25,.276,.354,.383],[.39,.414,.49,.52],[.523,.55,.622,.653],[.66,.689,.767,.803]];
function draw(p){
    const u=smooth(.021,.149,p),vh=height-offset;
    const dark=smooth(.43,.57,p);
    const moving=smooth(.074,.175,p);
    const travel=coast+Math.max(0,p-.074)*10400*moving;
    const finalP=.63+.37*clamp((p-.776)/.224);
    const finale=smooth(.823,.947,finalP);
    ending.style.opacity=finale;
    ending.style.transform='translateY('+(24*(1-finale))+'px)';
    ending.style.pointerEvents=finale>.85?'auto':'none';
    ending.inert=finale<.85;
    captions.forEach((node,i)=>{
        const [a,b,c,d]=ranges[i],on=smooth(a,b,p),off=smooth(c,d,p);
        node.style.opacity=on-off;node.style.transform='translateY('+(18*(1-on-off))+'px)';
    });
    copy.style.opacity=1-smooth(.003,.088,p);
    copy.style.transform='translateY('+(-32*u)+'px)';
    copy.style.pointerEvents=p>.09?'none':'auto';
    original.style.opacity=1-smooth(.007,.019,p);
    film.style.opacity=smooth(0,.012,p);
    if(!p)return;
    const rect=start.rect;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    ctx.save();
    const left=rect.left*(1-u),top=mix(rect.top,offset,u);
    ctx.beginPath();ctx.rect(left,top,mix(rect.width,width,u),mix(rect.height,vh,u));ctx.clip();
    const index=cuts.filter(cut=>p>cut+.031).length;
    const base=backdrop(index,p,u,vh);
    const blend=index<4?smooth(cuts[index]-.031,cuts[index]+.031,p):0;
    scenery(base,index,p);
    if(blend>0){
        ctx.save();ctx.globalAlpha=blend;
        scenery(backdrop(index+1,p,u,vh),index+1,p);
        ctx.restore();
    }
    const targetScale=Math.min(width/1120,vh/885)*(1+.037*sin(22*p));
    const carScale=mix(start.s,targetScale,u);
    const drift=Math.min(width*.095,Math.max(0,(width-960*targetScale)*.35));
    const shift=drift*(.68*cos(9*p-1)+.3*sin(27*p));
    const spring=(1.55*sin(travel/65)+.8*sin(travel/28))*moving;
    const car={s:carScale,x:mix(start.x,width*.5+shift-754*targetScale,u),
        y:mix(start.y,height-vh*.063-960*targetScale+spring*targetScale,u)};
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.globalAlpha=smooth(.07,.153,p);
    if(ctx.globalAlpha>0)street(p,travel,dark,targetScale,vh);
    ctx.globalAlpha=1;
    layer(car);drawTaxi(p,dark,travel);
    ctx.restore();
    if(u<1){
        // Feather the original hero edges down to zero as the camera fills the screen.
        ctx.save();ctx.globalCompositeOperation='destination-out';
        const feather=(x1,y1,x2,y2)=>{
            const g=ctx.createLinearGradient(x1,y1,x2,y2);
            g.addColorStop(0,'#000');g.addColorStop(1,'transparent');
            ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
        };
        if(width>760)feather(left,0,left+rect.width*.22*(1-u),0);
        feather(0,top,0,top+rect.height*(width>760 ? .12 : .23)*(1-u));
        ctx.restore();
    }
    if(finalP>.63)graph(finalP,base,car);
}
function measure(){
    if(!active)return;
    const r=original.getBoundingClientRect(), box=screenBox.getBoundingClientRect();
    const style=getComputedStyle(original);
    const [px,py]=style.objectPosition.split(' ').map(n=>parseFloat(n)/100);
    const s=Math.max(r.width/1536,r.height/1024);
    width=box.width;height=box.height;
    const rect={top:r.top-box.top,left:r.left-box.left,width:r.width,height:r.height};
    start={rect,s,x:rect.left+(rect.width-1536*s)*px,y:rect.top+(rect.height-1024*s)*py};
    span=journey.offsetHeight-screenBox.offsetHeight;
    offset=Math.max(0,height-(span/9.6));
    topY=journey.getBoundingClientRect().top+scrollY+offset;
    journey.style.setProperty('--pin',-offset+'px');
    journey.style.setProperty('--offset',offset+'px');
    dpr=Math.min(1.65,devicePixelRatio,Math.sqrt(1800000/(width*height)));
    canvas.width=Math.ceil(width*dpr);canvas.height=Math.ceil(height*dpr);
    target=current=clamp((scrollY-topY)/span);
    draw(current);
    follow();
}
function animate(now){
    frame=0;
    if(!active||document.hidden)return;
    const dt=lastTime?Math.min(50,now-lastTime):16;
    lastTime=now;
    current=mix(current,target,1-Math.exp(-dt/94));
    if(Math.abs(target-current)<.00015)current=target;
    const driving=current>.108&&current<.805;
    if(driving)coast+=dt*.32;
    draw(current);
    if(current!==target||driving)frame=requestAnimationFrame(animate);
    else lastTime=0;
}
function follow(){
    if(!active)return;
    target=clamp((scrollY-topY)/span);
    if(!frame)frame=requestAnimationFrame(animate);
}
function mode(){
    active=!reduced.matches&&!!cab;
    journey.classList.toggle('ready',active);
    if(active)measure();
    else{
        for(const node of [film,original,copy,ending])node.removeAttribute('style');
        ending.inert=false;
    }
}
function jump(node,to){
    node.addEventListener('click',event=>{
        if(!active)return;
        event.preventDefault();
        window.scrollTo({top:to(),behavior:'smooth'});
    });
}
journey.id='depart';
jump(board,()=>topY+span*.174);
jump(el('.return'),()=>0);
addEventListener('scroll',follow,{passive:true});
addEventListener('resize',measure);
document.addEventListener('visibilitychange',follow);
reduced.addEventListener('change',mode);
async function loadTour(){
    const assets=canvas.dataset;
    const sources=[assets.day,assets.liberty,assets.flatiron,assets.times,assets.night];
    const [views]=await Promise.all([Promise.all(sources.map(image)),original.decode()]);
    [day,,,,night]=views;
    // Image, focal point (source pixels), scroll centre and vertical framing.
    stops=[[day,948,.174,1030],[views[1],985,.31,1024],[views[2],965,.45,1024],
        [views[3],960,.58,1024],[night,1210,.734,1024]];
    prepareCab();prepareParticles();createAsphalt();mode();
}
loadTour().catch(error=>console.warn('Animation indisponible, accueil statique.',error));
