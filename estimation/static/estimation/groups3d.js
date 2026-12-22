// Les trois groupes du K-means dans l’espace où le modèle compare les courses.
import {
    AmbientLight, BoxGeometry, Color, DirectionalLight, EdgesGeometry, BufferAttribute, BufferGeometry, Group, Line,
    LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial, PerspectiveCamera, Points, Scene, ShaderMaterial,
    SphereGeometry, Vector3, WebGLRenderer,
} from './vendor/three.min.js';
import {$, calm, clamp, gsap} from './ui.js';

const COLORS = {1: '#ffc21a', 2: '#7fe0c3', 3: '#ff9168'};

export function groups3d(holder, {groups, low, high}) {
    const canvas = $('canvas', holder), layer = $('.ticks', holder);
    const renderer = new WebGLRenderer({canvas, antialias: true, alpha: true});
    const scene = new Scene(), world = new Group(), camera = new PerspectiveCamera(34, 1, .1, 100);
    scene.add(world, new AmbientLight('#ffffff', 1.6));
    const sun = new DirectionalLight('#ffffff', 2.4);
    sun.position.set(3, 6, 5);
    scene.add(sun);

    // Colonnes du modèle : revenu/minute, revenu/mile, vitesse. À l’écran : x = vitesse, y = $/mile, z = $/minute.
    const middle = low.map((value, i) => (value + high[i]) / 2);
    const toWorld = ([minute, mile, speed]) => new Vector3(speed - middle[2], mile - middle[1], middle[0] - minute);
    const size = [high[2] - low[2], high[1] - low[1], high[0] - low[0]];

    const nearest = point => groups.reduce((best, group) => {
        const gap = group.position.reduce((sum, value, i) => sum + (value - point[i]) ** 2, 0);
        return gap < best.gap ? {gap, group} : best;
    }, {gap: Infinity}).group;

    const count = 5200, position = new Float32Array(count * 3), color = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        const point = low.map((value, axis) => value + Math.random() * (high[axis] - value));
        toWorld(point).toArray(position, i * 3);
        new Color(COLORS[nearest(point).group]).toArray(color, i * 3);
    }
    const dust = new BufferGeometry();
    dust.setAttribute('position', new BufferAttribute(position, 3));
    dust.setAttribute('tint', new BufferAttribute(color, 3));
    const dustMaterial = new ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: {uScale: {value: 1}},
        vertexShader: `attribute vec3 tint; varying vec3 vTint; uniform float uScale;
            void main(){ vTint=tint; vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=uScale/-p.z; gl_Position=projectionMatrix*p; }`,
        fragmentShader: `varying vec3 vTint;
            void main(){ if(length(gl_PointCoord-.5)>.5) discard; gl_FragColor=vec4(vTint,.42);
            #include <colorspace_fragment>
            }`,
    });
    world.add(new Points(dust, dustMaterial));
    world.add(new LineSegments(new EdgesGeometry(new BoxGeometry(...size)), new LineBasicMaterial({color: '#4c776d'})));

    const centres = Object.fromEntries(groups.map(group => {
        const ball = new Mesh(new SphereGeometry(.2 + .3 * Math.cbrt(group.share / 100), 32, 20),
            new MeshStandardMaterial({color: COLORS[group.group], roughness: .45}));
        ball.position.copy(toWorld(group.position));
        world.add(ball);
        return [group.group, ball];
    }));
    const you = new Mesh(new SphereGeometry(.17, 24, 16), new MeshStandardMaterial({color: '#ffffff', roughness: .3}));
    const link = new Line(new BufferGeometry(), new LineBasicMaterial({color: '#ffffff'}));
    you.visible = link.visible = false;
    world.add(you, link);

    const label = (text, className, at) => {
        const node = document.createElement('span');
        node.textContent = text; node.className = className;
        layer.append(node);
        return {node, at};
    };
    const [w, h, d] = size.map(value => value / 2);
    const labels = [
        label('Vitesse', 'title', new Vector3(0, -h - .35, d)),
        label('Revenu par minute', 'title', new Vector3(w + .3, -h - .35, 0)),
        label('Revenu par mile', 'title', new Vector3(-w, h + .35, d)),
        label('Ta course', 'you', you.position),
    ];

    const view = {turn: -.62, tilt: .34};
    let queued = 0;
    const screen = new Vector3();
    function render() {
        queued = 0;
        world.rotation.set(view.tilt, view.turn, 0);
        renderer.render(scene, camera);
        const width = holder.clientWidth, height = canvas.clientHeight;
        for (const {node, at} of labels) {
            screen.copy(at).applyMatrix4(world.matrixWorld).project(camera);
            const x = clamp((screen.x + 1) / 2 * width, node.offsetWidth / 2, width - node.offsetWidth / 2);
            const y = (1 - screen.y) / 2 * height - (at === you.position ? 38 : 0);
            node.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
        }
    }
    const draw = () => { queued ||= requestAnimationFrame(render); };

    function resize() {
        const width = canvas.clientWidth, height = canvas.clientHeight;
        if (!width) return;
        renderer.setPixelRatio(Math.min(2, devicePixelRatio));
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.position.z = Math.max(17, 15.5 / camera.aspect);
        camera.updateProjectionMatrix();
        dustMaterial.uniforms.uScale.value = height * renderer.getPixelRatio() * .16;
        draw();
    }
    new ResizeObserver(resize).observe(canvas);

    let grab = null;
    canvas.addEventListener('pointerdown', event => {
        grab = {x: event.clientX, y: event.clientY, ...view};
        gsap.killTweensOf(view);
        canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
        if (!grab) return;
        view.turn = grab.turn + (event.clientX - grab.x) * .008;
        view.tilt = clamp(grab.tilt + (event.clientY - grab.y) * .006, -.2, 1.3);
        draw();
    });
    for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { grab = null; });

    if (!calm.matches) gsap.from(view, {turn: -2.6, duration: 2, ease: 'power3.out', onUpdate: draw});
    resize();

    let active;
    return {place(data) {
        // Une course hors plage reste visible au bord du cube.
        const target = toWorld(data.position.map((value, i) => clamp(value, low[i] - .3, high[i] + .3)));
        const first = !you.visible, duration = calm.matches || first ? 0 : .7;
        you.visible = link.visible = true;
        gsap.to(you.position, {...target, duration, ease: 'power3.out', overwrite: true, onUpdate() {
            link.geometry.setFromPoints([you.position, centres[data.group].position]);
            draw();
        }});
        if (data.group !== active) {
            active = data.group;
            for (const [group, ball] of Object.entries(centres)) {
                const s = Number(group) === active ? 1.3 : .85;
                gsap.to(ball.scale, {x: s, y: s, z: s, duration: calm.matches ? 0 : .7, ease: 'elastic.out(1,.5)', overwrite: true, onUpdate: draw});
            }
        }
    }};
}
