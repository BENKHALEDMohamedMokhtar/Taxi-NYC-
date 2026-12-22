// Les trajets réels en 3D. Ils partent des lumières de la ville et du taxi.
import {
    BufferAttribute, BufferGeometry, Color, Line, LineBasicMaterial, PerspectiveCamera, Points,
    Scene, ShaderMaterial, Vector3, WebGLRenderer,
} from './vendor/three.min.js';
import {clamp, format, mix, smooth} from './ui.js';

const RAMP = ['#7fe0c3', '#ffc21a', '#ff9168'].map(color => new Color(color));
const place = (distance, minutes, price) =>
    [distance / 30 * 11 - 5.5, price / 160 * 7 - 3.2, 4 - minutes / 90 * 8];
const onClock = (hour, radius, price) => {
    const angle = hour / 24 * Math.PI * 2;
    return [Math.sin(angle) * radius, price / 160 * 3.4 - 1.6, -Math.cos(angle) * radius];
};

export async function createCloud(canvas, layer, tip, url, city, ride) {
    const data = new Uint16Array(await (await fetch(url)).arrayBuffer());
    const count = data.length / 4;
    const renderer = new WebGLRenderer({canvas, alpha: true, antialias: false});
    const scene = new Scene(), camera = new PerspectiveCamera(36, 1, .1, 100);
    const from = new Float32Array(count * 3), chart = new Float32Array(count * 3);
    const clock = new Float32Array(count * 3), tint = new Float32Array(count * 3), seed = new Float32Array(count);
    const starts = city(count), color = new Color();
    for (let i = 0; i < count; i++) {
        const [distance, minutes, hour, price] = [data[i * 4] / 100, data[i * 4 + 1] / 100, data[i * 4 + 2], data[i * 4 + 3] / 100];
        from.set(starts[i], i * 3);
        chart.set(place(distance, minutes, price), i * 3);
        clock.set(onClock(hour + Math.random() * .8 - .4, 3.1 + Math.random() * 1.9, price), i * 3);
        const heat = clamp(price / 110) * 2;
        color.copy(RAMP[Math.min(1, Math.floor(heat))]).lerp(RAMP[Math.min(2, Math.floor(heat) + 1)], heat % 1);
        color.toArray(tint, i * 3);
        seed[i] = Math.random();
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(chart, 3));
    geometry.setAttribute('aFrom', new BufferAttribute(from, 3));
    geometry.setAttribute('aClock', new BufferAttribute(clock, 3));
    geometry.setAttribute('aTint', new BufferAttribute(tint, 3));
    geometry.setAttribute('aSeed', new BufferAttribute(seed, 1));
    const uniforms = {
        uIn: {value: 0}, uClock: {value: 0}, uSize: {value: 1}, uRes: {value: new Vector3()},
        uBase: {value: new Vector3()}, uCar: {value: new Vector3()},
    };
    const points = new Points(geometry, new ShaderMaterial({
        uniforms, transparent: true, depthWrite: false,
        vertexShader: `
            attribute vec3 aFrom, aClock, aTint; attribute float aSeed;
            uniform float uIn, uClock, uSize; uniform vec3 uRes, uBase, uCar;
            varying vec3 vTint; varying float vAlpha;
            void main(){
                float turn=smoothstep(aSeed*.45,aSeed*.45+.55,uClock);
                vec3 world=mix(position,aClock,turn);
                world.y+=sin(turn*3.1416)*(.6+aSeed*1.6);
                vec4 end=projectionMatrix*modelViewMatrix*vec4(world,1.);
                vec3 origin=mix(uBase,uCar,aFrom.z);
                vec2 px=aFrom.xy*origin.z+origin.xy;
                vec2 start=vec2(px.x/uRes.x*2.-1.,1.-px.y/uRes.y*2.);
                float t=smoothstep(aSeed*.5,aSeed*.5+.5,uIn);
                vec2 at=mix(start,end.xy/end.w,t);
                float swirl=sin(t*3.1416);
                at+=swirl*vec2(sin(aSeed*40.+t*4.)*.22,.18+cos(aSeed*63.+t*5.)*.24);
                gl_Position=vec4(at*end.w,end.z,end.w);
                gl_PointSize=uSize*mix(1.,13./end.w,t)*(.7+aSeed*.7);
                vTint=mix(vec3(1.,.8,.4),aTint,t);
                vAlpha=.35+.45*aSeed;
            }`,
        fragmentShader: `
            varying vec3 vTint; varying float vAlpha;
            void main(){
                float d=length(gl_PointCoord-.5);
                if(d>.5) discard;
                gl_FragColor=vec4(vTint,vAlpha*smoothstep(.5,.25,d));
                #include <colorspace_fragment>
            }`,
    }));
    points.frustumCulled = false;
    scene.add(points);

    const axis = list => {
        const line = new Line(new BufferGeometry().setFromPoints(list.map(point => new Vector3(...point))),
            new LineBasicMaterial({color: '#6f9c90', transparent: true, opacity: 0}));
        scene.add(line);
        return line;
    };
    const ring = Array.from({length: 97}, (_, i) => onClock(i / 4, 5.4, 0));
    const lines = {
        far: axis([place(0, 0, 160), place(0, 0, 0), place(30, 0, 0)]),
        time: axis([place(0, 0, 0), place(0, 90, 0)]),
        clock: axis(ring),
    };
    const labels = [];
    const label = (group, text, at, className = '') => {
        const node = document.createElement('span');
        node.textContent = text; node.className = className;
        layer.append(node);
        labels.push({group, node, at: new Vector3(...at)});
    };
    for (const price of [50, 100, 150]) label('price', `${price} $`, place(-1.6, 0, price));
    for (const miles of [10, 20]) label('far', `${miles} mi`, place(miles, 0, -9));
    label('far', 'Distance', place(28.5, 0, -9), 'title');
    for (const minutes of [30, 60]) label('time', `${minutes} min`, place(0, minutes, -9));
    label('time', 'Durée', place(0, 86, -9), 'title');
    for (const hour of [0, 4, 8, 12, 16, 20]) label('clock', `${hour} h`, onClock(hour, 6.1, 0), hour % 12 ? '' : 'title');
    const mine = {a: new Vector3(...place(ride.miles, ride.minutes, ride.final)), b: new Vector3(...onClock(18, 4, ride.final))};
    label('you', `Ta course, ${format(ride.final)} $`, [0, 0, 0], 'you');

    let width = 1, height = 1, floor = 0, ratio = 1, wide = true, room = 1;
    const at = new Vector3(), look = new Vector3();
    const pointer = {x: 0, y: 0};

    return {
        pointer,
        resize(w, h, bar) {
            width = w; height = h; floor = bar; wide = w > 760;
            // Part de la largeur libre à droite du texte (.chapters dans site.css).
            room = .95 - Math.min(430 / w, .34);
            ratio = Math.min(2, devicePixelRatio);
            renderer.setPixelRatio(ratio);
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            uniforms.uRes.value.set(w, h, 0);
            uniforms.uSize.value = ratio * (wide ? 3.4 : 2.4);
            // Le nuage se place à droite du texte, ou dessous sur téléphone.
            if (wide) camera.setViewOffset(w, h, -w * .22, floor * .5 - 24, w, h);
            else camera.setViewOffset(w, h, 0, -h * .1, w, h);
        },
        render(q, base, car) {
            uniforms.uIn.value = clamp(q / .27);
            uniforms.uClock.value = clamp((q - .7) / .16);
            uniforms.uBase.value.set(base.x, base.y, base.s);
            uniforms.uCar.value.set(car.x, car.y, car.s);
            const side = smooth(.44, .6, q), dial = smooth(.7, .86, q);
            const turn = mix(mix(.12, 1.36, side), .75 - q * .3, dial) + pointer.x * .12;
            const lift = mix(mix(.1, .12, side), .62, dial) + pointer.y * .08;
            const reach = (wide ? Math.max(21, 23 / room / camera.aspect) : mix(20, 15, side) / camera.aspect) * mix(1, wide ? 1.02 : 1.14, dial);
            camera.position.set(Math.sin(turn) * Math.cos(lift), Math.sin(lift), Math.cos(turn) * Math.cos(lift)).multiplyScalar(reach);
            camera.lookAt(look);
            const ready = smooth(.24, .32, q);
            const shown = {
                far: ready * (1 - side), time: ready * side * (1 - smooth(.7, .74, q)),
                price: ready * (1 - smooth(.7, .74, q)), clock: smooth(.82, .9, q), you: ready,
            };
            lines.far.material.opacity = shown.price * .8;
            lines.time.material.opacity = shown.price * .8;
            lines.clock.material.opacity = shown.clock * .8;
            renderer.render(scene, camera);
            for (const {group, node, at: spot} of labels) {
                const alpha = shown[group];
                node.style.opacity = alpha;
                if (!alpha) continue;
                if (group === 'you') spot.copy(mine.a).lerp(mine.b, uniforms.uClock.value);
                at.copy(spot).project(camera);
                const x = clamp((at.x + 1) / 2 * width, node.offsetWidth / 2 + 6, width - node.offsetWidth / 2 - 6);
                const y = (1 - at.y) / 2 * height - (group === 'you' ? 34 : 0);
                node.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
            }
        },
        // Trouve le trajet le plus proche du pointeur.
        pick(x, y, q) {
            if (q < .3) { tip.style.opacity = 0; return; }
            const source = uniforms.uClock.value > .5 ? clock : chart;
            let best = -1, gap = 14 ** 2;
            for (let i = 0; i < count; i++) {
                at.fromArray(source, i * 3).project(camera);
                const far = ((at.x + 1) / 2 * width - x) ** 2 + ((1 - at.y) / 2 * height - y) ** 2;
                if (far < gap) { gap = far; best = i; }
            }
            tip.style.opacity = best < 0 ? 0 : 1;
            if (best < 0) return;
            const [distance, minutes, hour, price] = data.subarray(best * 4, best * 4 + 4);
            tip.textContent = `${format(distance / 100, 1)} mi, ${format(minutes / 100, 0)} min à ${hour} h : ${format(price / 100)} $`;
            const left = Math.min(x + 16, width - tip.offsetWidth - 12);
            tip.style.transform = `translate(${left}px,${y - 52}px)`;
        },
    };
}
