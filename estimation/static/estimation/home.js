import {$, $$, calm, clamp, gsap, mix, readJson} from './ui.js';
import {drawRide, drive, loadRide, ranges, sampleCity, sizeRide} from './ride.js';

const {ScrollTrigger} = window;
gsap.registerPlugin(ScrollTrigger);
gsap.ticker.lagSmoothing(0);
const ride = readJson('ride-data');

// --- Le trajet : 60 % du défilement pour la ville, le reste pour les données ---
const CITY = .6, START = .072, END = .8;
const root = document.documentElement, stage = $('.stage'), journey = $('.journey');
const canvas = $('.ride'), cloudCanvas = $('.cloud'), bar = $('.meter-bar'), hero = $('.hero');
const signs = $$('.stops li'), chapters = $$('.chapters section'), stopButtons = $$('.route button');
const leds = Object.fromEntries($$('[data-led]', bar).map(node => [node.dataset.led, node]));
const windows = [[.27, .43], [.54, .69], [.84, 1.1]];
const extra = {enter: 1, hop: 0, flash: 0}, state = {s: 0};
const cityEnd = ride ? CITY : 1;
let cloud, cloudAsked = false, width, height, visible = true, dirty = true, lastSign = -1, lastChapter = -1, view;

const rideAt = s => mix(START, END, clamp(s / cityEnd));
const dataAt = s => ride ? clamp((s - CITY + .015) / (1 - CITY + .015)) : 0;

function measure() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    const floor = bar.hidden ? 0 : bar.offsetHeight;
    sizeRide(width, height, height - floor);
    cloud?.resize(width, height, floor);
    dirty = true;
}

async function askCloud() {
    if (cloudAsked || !ride) return;
    cloudAsked = true;
    try {
        const {createCloud} = await import('./cloud.js');
        cloud = await createCloud(cloudCanvas, $('.ticks', stage), $('.tip'), stage.dataset.trips, sampleCity, ride);
        cloud.resize(width, height, bar.offsetHeight);
        dirty = true;
    } catch (error) {
        console.warn('Nuage 3D indisponible.', error);
    }
}

function swing(index) {
    if (index === lastSign) return;
    if (signs[lastSign]) gsap.to(signs[lastSign], {autoAlpha: 0, y: -24, duration: .25, overwrite: true});
    lastSign = index;
    const sign = signs[index];
    if (!sign) return;
    gsap.set(sign, {autoAlpha: 1, y: 0, overwrite: true});
    gsap.fromTo($('h2', sign), {rotationX: -100}, {rotationX: 0, duration: 1.5, ease: 'elastic.out(1,.42)', overwrite: true});
    gsap.fromTo($('p', sign), {autoAlpha: 0, y: -14}, {autoAlpha: 1, y: 0, duration: .45, delay: .12, ease: 'power2.out', overwrite: true});
}

function turnPage(index) {
    if (index === lastChapter) return;
    if (chapters[lastChapter]) gsap.to(chapters[lastChapter], {autoAlpha: 0, duration: .25, overwrite: true});
    lastChapter = index;
    const chapter = chapters[index];
    if (!chapter) return;
    gsap.set(chapter, {autoAlpha: 1, overwrite: true});
    gsap.fromTo(chapter.children, {x: -36, autoAlpha: 0}, {x: 0, autoAlpha: 1, duration: .6, stagger: .08, ease: 'power3.out', overwrite: true});
}

const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; };
function meter(s) {
    const done = clamp((s / CITY - .02) / .96), price = done * (ride.prices.length - 1), low = Math.floor(price);
    const hired = done > 0 && done < 1;
    bar.classList.toggle('busy', hired);
    root.classList.toggle('hired', hired);
    setText(leds.price, done ? mix(ride.prices[low], ride.prices[Math.min(low + 1, ride.prices.length - 1)], price % 1).toFixed(2) : '0.00');
    setText(leds.miles, (ride.miles * done).toFixed(1));
    setText(leds.minutes, (ride.minutes * done).toFixed(0));
    bar.style.setProperty('--roll', `${-done * 900}px`);
    // La ligne passe exactement par chaque arrêt.
    const marks = targets, next = marks.findIndex(mark => s < mark);
    const before = next < 0 ? marks.length - 1 : next - 1;
    const part = before < 0 ? 0 : next < 0 ? 1 : (before + (s - marks[before]) / (marks[next] - marks[before])) / (marks.length - 1);
    bar.style.setProperty('--done', part);
    stopButtons.forEach((button, i) => {
        button.classList.toggle('on', s >= targets[i] - .004);
        const here = Math.max(lastSign, lastChapter >= 0 ? 5 : -1) === i;
        button.classList.toggle('here', here);
        here ? button.setAttribute('aria-current', 'step') : button.removeAttribute('aria-current');
    });
}
const scrollFor = p => (p - START) / (END - START) * cityEnd;
const targets = [...ranges.map(([, a, b]) => scrollFor((a + b) / 2)), CITY + (1 - CITY) * .33];

function render() {
    const s = state.s, p = rideAt(s), q = dataAt(s);
    const fade = cloud ? clamp((q - .04) / .2) : clamp((q - .04) / .1);
    canvas.style.opacity = 1 - fade;
    if (fade < 1 || !view) view = drawRide(p, extra);
    const lifted = clamp((p - START) / .03);
    hero.style.opacity = 1 - lifted;
    hero.style.transform = `translateY(${-60 * lifted}px)`;
    hero.style.visibility = lifted >= 1 ? 'hidden' : 'visible';
    swing(ranges.findIndex(([a, , , d]) => p > a && p < d && !q));
    turnPage(windows.findIndex(([a, b]) => q > a && q < b));
    cloudCanvas.style.opacity = cloud && q > 0 ? 1 : 0;
    cloudCanvas.style.pointerEvents = q > .25 ? 'auto' : 'none';
    if (cloud && q > 0) cloud.render(q, view.base, view.car);
    $('.ticks', stage).style.visibility = q > .2 ? 'visible' : 'hidden';
    if (ride) meter(s);
    if (p > .3) askCloud();
}

// Un petit klaxon quand on clique sur le taxi.
function honk() {
    gsap.timeline({onUpdate: () => { dirty = true; }})
        .to(extra, {hop: 26, flash: 1, duration: .12, ease: 'power2.out'})
        .to(extra, {hop: 0, duration: .5, ease: 'bounce.out'})
        .to(extra, {flash: 0, duration: .5}, '<.1');
    const audio = new AudioContext(), gain = audio.createGain();
    gain.connect(audio.destination);
    gain.gain.setValueAtTime(0, audio.currentTime);
    for (const start of [0, .2]) {
        gain.gain.linearRampToValueAtTime(.05, audio.currentTime + start + .02);
        gain.gain.linearRampToValueAtTime(0, audio.currentTime + start + .14);
    }
    for (const pitch of [392, 494]) {
        const tone = audio.createOscillator();
        tone.type = 'square'; tone.frequency.value = pitch;
        tone.connect(gain); tone.start(); tone.stop(audio.currentTime + .4);
    }
    setTimeout(() => audio.close(), 600);
}
const onCar = event => {
    if (!view || dataAt(state.s) > 0) return false;
    const x = (event.clientX - view.car.x) / view.car.s, y = (event.clientY - view.car.y) / view.car.s;
    return x > 310 && x < 1190 && y > 560 && y < 950;
};

function go(s) {
    const top = journey.offsetTop + s * (journey.offsetHeight - innerHeight);
    const position = {y: scrollY}, distance = Math.abs(top - scrollY) / innerHeight;
    gsap.to(position, {
        y: top, duration: clamp(distance * .55, .8, 2.6), ease: 'power2.inOut', overwrite: true,
        onUpdate: () => scrollTo(0, position.y),
    });
    const stop = () => gsap.killTweensOf(position);
    for (const type of ['wheel', 'touchstart', 'keydown']) addEventListener(type, stop, {once: true, passive: true});
}

async function live() {
    await Promise.all([loadRide(canvas, stage.dataset.img), document.fonts.ready]);
    root.classList.add('live', 'ready');
    measure();
    let target = clamp((scrollY - journey.offsetTop) / (journey.offsetHeight - innerHeight));
    ScrollTrigger.create({
        trigger: journey, start: 'top top', end: 'bottom bottom',
        onRefresh: self => { target = self.progress; },
        onUpdate: self => { target = self.progress; },
        onToggle: self => { visible = self.isActive || self.progress === 0; dirty = true; },
    });
    state.s = target;
    new ResizeObserver(() => { measure(); ScrollTrigger.refresh(); }).observe(stage);

    // L’arrivée du taxi et du titre.
    const entrance = {onUpdate: () => { dirty = true; }};
    if (target < .01) {
        gsap.timeline(entrance)
            .to(extra, {enter: 0, duration: 1.9, ease: 'power3.out'}, 0)
            .from('.hero .line > span', {yPercent: 115, duration: 1, stagger: .1, ease: 'power4.out'}, .15)
            .from('.hero-copy > p, .actions', {autoAlpha: 0, y: 18, duration: .7, stagger: .1, ease: 'power3.out'}, .75)
            .from(bar, {yPercent: 100, duration: .8, ease: 'power3.out'}, .5)
            .to(extra, {flash: 1, duration: .12, repeat: 3, yoyo: true}, 1.6);
    } else extra.enter = 0;

    gsap.ticker.add((time, delta) => {
        if (document.hidden) return;
        const gap = target - state.s;
        if (Math.abs(gap) > .00005) { state.s += gap * (1 - Math.exp(-delta / 110)); dirty = true; }
        else if (gap) { state.s = target; dirty = true; }
        const p = rideAt(state.s);
        if (visible && p > .108 && dataAt(state.s) < .25) { drive(Math.min(delta, 50) * .32); dirty = true; }
        if (!dirty) return;
        dirty = false;
        render();
    });

    $('#start').addEventListener('click', event => { event.preventDefault(); go(targets[0]); });
    stopButtons.forEach((button, i) => button.addEventListener('click', () => go(targets[i])));
    stage.addEventListener('click', event => { if (!event.target.closest('a,button') && onCar(event)) honk(); });
    stage.addEventListener('pointermove', event => {
        stage.style.cursor = onCar(event) ? 'pointer' : '';
        if (!cloud || !dataAt(state.s) || event.pointerType === 'touch') return;
        gsap.to(cloud.pointer, {
            x: event.clientX / width * 2 - 1, y: event.clientY / height * 2 - 1,
            duration: .8, overwrite: true, onUpdate: () => { dirty = true; },
        });
        cloud.pick(event.clientX, event.clientY, dataAt(state.s));
    });

    gsap.from('.axes-list h2', {
        xPercent: -30, autoAlpha: 0, duration: .9, stagger: .12, ease: 'power4.out',
        scrollTrigger: {trigger: '.axes-list', start: 'top 75%'},
    });
}

if (!calm.matches) live().catch(error => {
    root.classList.remove('live');
    console.warn('Animation indisponible, accueil statique.', error);
});
calm.addEventListener('change', () => location.reload());
