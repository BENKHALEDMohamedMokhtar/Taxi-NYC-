import {$, $$, calm, format, gsap, readJson} from './ui.js';
import {liveTool} from './tool.js';

const form = $('[data-tool=kmeans]'), space = readJson('space-data'), initial = readJson('result-data');
const verdict = $('.verdict'), title = $('[data-group-name]');
let scene, shown = initial?.group;

function show(data) {
    $('[data-group-label]').textContent = `Groupe ${data.group} sur 3`;
    if (data.group !== shown) {
        shown = data.group;
        gsap.timeline({defaults: {duration: calm.matches ? 0 : .22}})
            .to(title, {yPercent: -40, autoAlpha: 0, ease: 'power2.in', overwrite: true})
            .add(() => { title.textContent = data.name; verdict.className = `verdict g${data.group}`; })
            .fromTo(title, {yPercent: 40}, {yPercent: 0, autoAlpha: 1, ease: 'power3.out'});
    }
    for (const cell of $$('[data-m]')) cell.textContent = format(data[cell.dataset.m], cell.dataset.m === 'vitesse_mph' ? 1 : 2);
    for (const cell of $$('tbody td, thead th')) cell.classList.toggle('active-col', cell.classList.contains(`g${data.group}`));
    $('[data-revenue]').textContent = `${format(data.revenue)} $`;
    $('[data-unfamiliar]').hidden = !data.out_of_bounds;
    scene?.place(data);
}

liveTool(form, show);
if (initial) show(initial);
if (space) import('./groups3d.js').then(({groups3d}) => {
    const holder = $('.space');
    holder.hidden = false;
    try {
        scene = groups3d(holder, space);
        if (initial) scene.place(initial);
    } catch (error) {
        holder.hidden = true; // Sans WebGL, le tableau suffit.
    }
});
