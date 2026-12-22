import {$, $$, calm, clamp, format, gsap, mix, readJson, rollLed} from './ui.js';
import {liveTool} from './tool.js';

const form = $('[data-tool=svr]');
const read = name => Number(form.elements[name].value);
const chart = $('[data-curve]'), svg = $('svg', chart);
const hours = $('[data-hours]'), receipt = $('.receipt');
let last;

// --- Courbe du prix ---
const make = (name, attributes = {}) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    svg.append(node);
    return node;
};
const grid = [0, 1, 2].map(() => ({line: make('line', {class: 'grid'}), text: make('text')}));
const marks = [0, 1, 2].map(() => make('text', {'text-anchor': 'middle'}));
const area = make('path', {class: 'area'}), line = make('path', {class: 'line'});
const drop = make('line', {class: 'drop'}), knob = make('circle', {class: 'knob', r: 11});
const pad = {left: 46, right: 16, top: 18, bottom: 30};
const view = {blend: 1, from: null, to: null};

function niceStep(max) {
    const raw = max / 2.4, power = 10 ** Math.floor(Math.log10(raw));
    return [1, 2, 2.5, 5, 10].map(n => n * power).filter(n => n <= raw).pop() ?? power;
}

const shape = data => ({
    curve: data.curve, max: data.curve.at(-1)[0], x: read('distance'), y: data.fare,
    top: Math.max(...data.curve.map(point => point[1]), data.fare) * 1.08,
});
const between = (a, b, t) => ({
    curve: b.curve.map((point, i) => [mix(a.curve[i][0], point[0], t), mix(a.curve[i][1], point[1], t)]),
    max: mix(a.max, b.max, t), top: mix(a.top, b.top, t), x: mix(a.x, b.x, t), y: mix(a.y, b.y, t),
});

function drawChart() {
    if (!view.to) return;
    const now = view.now = between(view.from, view.to, view.blend);
    const width = svg.clientWidth, height = svg.clientHeight;
    const x = value => pad.left + value / now.max * (width - pad.left - pad.right);
    const y = value => height - pad.bottom - value / now.top * (height - pad.top - pad.bottom);
    const points = now.curve.map(([a, b]) => `${x(a).toFixed(1)} ${y(b).toFixed(1)}`);
    line.setAttribute('d', 'M' + points.join('L'));
    area.setAttribute('d', `M${x(now.curve[0][0])} ${y(0)}L${points.join('L')}L${x(now.max)} ${y(0)}Z`);
    const price = niceStep(view.to.top), miles = niceStep(view.to.max);
    grid.forEach(({line, text}, i) => {
        const value = price * i, at = y(value);
        for (const [key, v] of Object.entries({x1: pad.left, x2: width - pad.right, y1: at, y2: at})) line.setAttribute(key, v);
        text.setAttribute('x', 0); text.setAttribute('y', at + 5);
        text.textContent = `${format(value, 0)} $`;
    });
    marks.forEach((text, i) => {
        const value = miles * (i + (i ? 0 : .0));
        text.setAttribute('x', x(value)); text.setAttribute('y', height - 6);
        text.textContent = i ? `${value.toLocaleString('fr-FR')} mi` : '0';
    });
    for (const [key, v] of Object.entries({x1: x(now.x), x2: x(now.x), y1: y(now.y), y2: y(0)})) drop.setAttribute(key, v);
    knob.setAttribute('cx', x(now.x)); knob.setAttribute('cy', y(now.y));
}

function updateChart(data) {
    chart.hidden = false;
    const next = shape(data);
    view.from = view.now ?? {...next, y: 0, curve: next.curve.map(([a]) => [a, 0])};
    view.to = next;
    view.blend = 0;
    gsap.to(view, {blend: 1, duration: calm.matches ? 0 : .5, ease: 'power3.out', overwrite: true, onUpdate: drawChart, onComplete: drawChart});
}
new ResizeObserver(drawChart).observe(svg);

// Glisser le point change la distance et garde la vitesse.
let dragging = null;
svg.addEventListener('pointerdown', event => {
    if (!view.to) return;
    dragging = {pace: read('duration') / read('distance'), max: view.to.max};
    svg.setPointerCapture(event.pointerId);
    drag(event);
});
svg.addEventListener('pointermove', event => dragging && drag(event));
for (const type of ['pointerup', 'pointercancel']) svg.addEventListener(type, () => { dragging = null; });
function drag(event) {
    const box = svg.getBoundingClientRect();
    const part = (event.clientX - box.left - pad.left) / (box.width - pad.left - pad.right);
    const distance = clamp(part * dragging.max, Math.max(.1, 1 / dragging.pace), Math.min(100, 180 / dragging.pace));
    tool.set('distance', distance.toFixed(1));
    tool.set('duration', clamp(distance * dragging.pace, 1, 180).toFixed(1));
    tool.refresh();
}

// --- Prix selon l’heure ---
const dots = Array.from({length: 24}, (_, hour) => {
    const dot = document.createElement('i');
    dot.addEventListener('click', () => { tool.set('hour', hour); tool.refresh(); });
    hours.append(dot);
    return dot;
});
function updateHours(prices) {
    hours.hidden = false;
    const low = Math.min(...prices), high = Math.max(...prices);
    dots.forEach((dot, hour) => {
        dot.style.setProperty('--h', (prices[hour] - low) / (high - low || 1));
        dot.classList.toggle('on', hour === read('hour'));
        dot.title = `${hour} h : ${format(prices[hour])} $`;
    });
    $('[data-hour-note]').textContent =
        `De ${format(low)} $ à ${prices.indexOf(low)} h jusqu’à ${format(high)} $ à ${prices.indexOf(high)} h pour ce trajet.`;
}

// --- Reçu ---
const label = name => $(`input[name=${name}]:checked`, form).nextElementSibling.textContent;
function printReceipt() {
    if (!last) return;
    const rows = [
        ['Distance', `${format(read('distance'), 1)} mi`], ['Durée', `${format(read('duration'), 0)} min`],
        ['Départ', `${label('weekday')}, ${read('hour')} h`], ['Mois', label('month')],
        ['Tarif', label('rate')], ['Paiement', label('payment')],
    ];
    receipt.replaceChildren();
    const row = (name, value, className = '') => {
        const node = document.createElement('div'), left = document.createElement('span'), right = document.createElement('b');
        node.className = className; left.textContent = name; right.textContent = value;
        node.append(left, right); receipt.append(node);
    };
    rows.forEach(([name, value]) => row(name, value));
    row('Total estimé', `${format(last.fare)} $`, 'sum');
    receipt.hidden = false;
    const height = receipt.offsetHeight;
    gsap.fromTo(receipt, {y: -height}, {y: 0, duration: calm.matches ? 0 : 1.5, ease: 'steps(14)', overwrite: true});
    gsap.fromTo(receipt.parentElement, {height: 0}, {height, duration: calm.matches ? 0 : 1.5, ease: 'steps(14)', overwrite: true});
}
form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.classList.contains('waiting')) printReceipt();
});
function hideReceipt() {
    if (receipt.hidden) return;
    gsap.to(receipt.parentElement, {height: 0, duration: calm.matches ? 0 : .3, overwrite: true, onComplete: () => { receipt.hidden = true; }});
}

function show(data) {
    last = data;
    rollLed($('[data-led=fare]'), data.fare);
    $('[data-status]').textContent = `Prix estimé : ${format(data.fare)} dollars`;
    $('[data-speed]').textContent = `${format(read('distance') * 60 / read('duration'), 1)} mi/h`;
    $('[data-per-mile]').textContent = `${format(data.fare / read('distance'))} $`;
    $('[data-per-minute]').textContent = `${format(data.fare / read('duration'))} $`;
    $('[data-unfamiliar]').hidden = !data.unfamiliar;
    updateChart(data);
    updateHours(data.hours);
}
const tool = liveTool(form, data => { hideReceipt(); show(data); });
const initial = readJson('result-data');
if (initial) show(initial);
