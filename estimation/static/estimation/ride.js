// Le trajet illustré, dessiné sur un canvas 2D. Les coordonnées des calques sont
// celles des images sources, en 1536 × 1024.
import {clamp, mix, smooth} from './ui.js';

const {sin,cos,PI}=Math;
let canvas,ctx,width,height,ground,dpr=1,coast=0,stops=[],cab,night,asphalt;
const silhouette=new Path2D(`M308 846 Q309 834 337 833 L337 776 Q322 767 324 744 Q325 724 349 723
Q457 704 582 693 L636 620 Q645 600 741 595 L741 580 Q744 572 755 573 L762 559 Q770 555 837 558
Q846 558 851 575 Q875 568 872 594 L874 598 Q984 602 1021 624 Q1050 635 1080 695 L1172 706
Q1184 707 1183 727 L1184 779 Q1202 778 1194 803 Q1194 813 1172 813 L1134 821 L1119 819
Q1117 896 1079 895 Q1043 898 1029 850 L861 883 L839 886 Q823 961 775 959 L740 959
Q701 957 686 900 L478 901 Q462 941 415 936 Q378 935 366 887 L319 882 Q307 879 309 871 L313 862Z`);
const shadow=new Path2D('M307 944 Q308 939 441 928 L704 890 1123 864 Q1232 862 1190 873 L766 969 Q285 952 307 944');
const paint=(img)=>ctx.drawImage(img,0,0,1536,1024);
function dot(x,y,r,c){
    ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill();
}
function glow(x,y,r,color){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
}
function wheel(x,y,rx,ry,turn){
    // Seul le moyeu tourne, dans son plan incliné. Le pneu reste dans l’aile.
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
function drawTaxi(p,dark,travel,flash){
    ctx.fillStyle='#051f22ad';ctx.fill(shadow);
    ctx.drawImage(cab,0,0,1536,1024);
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
    const lights=Math.max(flash,smooth(.46,.555,p));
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


// Marquages, poteaux et roues avancent de la même distance, avec la perspective du trottoir.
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
    const horizon=ground-vh*(.19+.017*water);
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
    // Le trottoir et la rambarde défilent moins vite que la voie la plus proche.
    ctx.save();
    ctx.beginPath();ctx.moveTo(0,road(0));ctx.lineTo(width,road(width));
    ctx.lineTo(width,road(width)-19*unit);ctx.lineTo(0,road(0)-29*unit);ctx.closePath();
    ctx.fillStyle=stone;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#132c3480';ctx.stroke();
    repeat(110,.73,(x,y,k)=>{
        ctx.fillStyle='#23352f65';ctx.fillRect(x,y-15*k,1.4*k,14*k);
    });
    ctx.globalAlpha=water;
    // Le muret cache le trottoir fixe de l’image derrière la rambarde mobile.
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
        // La rangée de lampadaires donne la parallaxe du premier plan.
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
function backdrop(i,p,vh){
    const [img,focus,center,extent]=stops[i];
    const portrait=width/vh<.87;
    const header=portrait?Math.min(270,vh*.36):Math.min(vh*.16,110);
    const scale=Math.max((ground-header)/extent,width/1780);
    const horizontal=(p-center)*scale*1440;
    // Au départ, la ville se décale à droite pour laisser le ciel au titre.
    const anchor=portrait ? .53 : mix(.88,.645,smooth(.075,.16,p));
    const x=width*anchor-focus*scale+horizontal;
    // La tour du pont reste visible sur les écrans étroits.
    const bridgeX=width*.55-1350*scale+horizontal;
    const origin=i===4 ? Math.max(width-1536*scale,portrait?bridgeX:x) : x;
    return {x:origin,y:ground-extent*scale,s:scale,img};
}
function scenery(base,i,p){
    ctx.save();layer(base);
    const img=base.img;
    const outsideTop=Math.max(0,base.y/base.s);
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
        // Ne répète qu’une fine bande du décor, jamais le ferry ni le pont.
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
    if(i===4)traceRoutes(.57+.17*clamp((p-.69)/.11));
    ctx.restore();
}
// Trace le tablier du pont, le quai et la voie dans les coordonnées de l’image.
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

function layer({x,y,s}){
    ctx.setTransform(dpr*s,0,0,dpr*s,dpr*x,dpr*y);
}


// Points de départ du nuage : les fenêtres éclairées et la carrosserie du taxi.
export function sampleCity(count){
    const sampler=document.createElement('canvas');
    sampler.width=1536;sampler.height=1024;
    const brush=sampler.getContext('2d',{willReadFrequently:true});
    brush.drawImage(night,0,0,1536,1024);
    const pixels=brush.getImageData(0,0,1536,1024).data;
    const lit=[],body=[];
    while(lit.length<count*.6){
        const x=Math.floor(Math.random()*1536),y=Math.floor(140+Math.random()*560);
        if(pixels[(y*1536+x)*4]>120)lit.push([x,y,0]);
    }
    while(body.length<count-lit.length){
        const x=310+Math.random()*885,y=558+Math.random()*399;
        if(brush.isPointInPath(silhouette,x,y))body.push([x,y,1]);
    }
    return lit.concat(body);
}

// Chaque lieu reste lisible pendant environ un écran de défilement.
const cuts=[.245,.385,.52,.655];
export const ranges=[[.119,.15,.21,.242],[.25,.276,.354,.383],[.39,.414,.49,.52],[.523,.55,.622,.653],[.66,.689,.767,.803]];

// Le lieu suivant arrive en damier, comme la bande peinte sur les taxis.
function checker(t){
    const cell=Math.max(width,height)/13,cells=new Path2D();
    const columns=Math.ceil(width/cell),rows=Math.ceil(height/cell);
    for(let x=0;x<columns;x++)for(let y=0;y<rows;y++){
        const delay=.5*x/columns+.12*y/rows+((x+y)%2)*.16;
        const size=cell*smooth(delay,delay+.22,t)+.6;
        if(size>1)cells.rect((x+.5)*cell-size/2,(y+.5)*cell-size/2,size,size);
    }
    return cells;
}

/** Dessine le trajet. extra : entrée du taxi (0 à 1), rebond et appel de phares. */
export function drawRide(p,extra){
    const vh=ground;
    const dark=smooth(.43,.57,p);
    const moving=smooth(.074,.175,p);
    const travel=coast+Math.max(0,p-.074)*10400*moving+extra.enter*1500;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.globalAlpha=1;
    ctx.clearRect(0,0,width,height);
    const index=cuts.filter(cut=>p>cut+.031).length;
    const base=backdrop(index,p,vh);
    const blend=index<4?clamp((p-cuts[index]+.031)/.062):0;
    scenery(base,index,p);
    if(blend>0){
        ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clip(checker(blend));
        scenery(backdrop(index+1,p,vh),index+1,p);
        ctx.restore();
    }
    const wide=width>760;
    const s=Math.min(width/(wide?1300:1060),vh/(wide?940:885))*(1+.037*sin(22*p));
    const drift=Math.min(width*.095,Math.max(0,(width-960*s)*.35))*moving;
    const shift=drift*(.68*cos(9*p-1)+.3*sin(27*p));
    const spring=(1.55*sin(travel/65)+.8*sin(travel/28))*Math.max(moving,Math.min(1,extra.enter*4));
    const middle=wide?mix(.66,.52,moving):.5;
    const car={s,x:width*middle+shift-754*s+extra.enter*width*1.1,
        y:ground-vh*.045-960*s+(spring-extra.hop)*s};
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.globalAlpha=smooth(.078,.15,p);
    if(ctx.globalAlpha>0)street(p,travel,dark,s,vh);
    ctx.globalAlpha=1;
    layer(car);drawTaxi(p,dark,travel,extra.flash);
    return {car,base,dark};
}
export const drive=distance=>{coast+=distance;};
export function sizeRide(w,h,floor){
    width=w;height=h;ground=floor;
    dpr=Math.min(1.65,devicePixelRatio,Math.sqrt(2200000/(w*h)));
    canvas.width=Math.ceil(w*dpr);canvas.height=Math.ceil(h*dpr);
}
export async function loadRide(node,folder){
    canvas=node;ctx=canvas.getContext('2d');
    const load=async name=>{const img=new Image();img.src=`${folder}${name}.webp`;await img.decode();return img;};
    const views=await Promise.all(['jour','liberte','flatiron','times','nuit','taxi'].map(load));
    night=views[4];cab=views[5];
    // Image, point d’intérêt (pixels source), centre du défilement, cadrage vertical.
    stops=[[views[0],948,.174,1030],[views[1],985,.31,1024],[views[2],965,.45,1024],
        [views[3],960,.58,1024],[night,1210,.734,1024]];
    createAsphalt();
}
