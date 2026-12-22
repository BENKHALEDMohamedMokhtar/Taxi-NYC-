// Petits éléments communs à toutes les pages.
export const {gsap} = window;
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, value) => {
    const t = clamp((value - a) / (b - a));
    return t * t * (3 - 2 * t);
};
export const format = (value, digits = 2) =>
    value.toLocaleString('fr-FR', {minimumFractionDigits: digits, maximumFractionDigits: digits});
export const readJson = id => {
    const node = document.getElementById(id);
    return node && JSON.parse(node.textContent);
};

document.documentElement.classList.add('js-on');

// Fait défiler les chiffres d’un afficheur jusqu’à sa nouvelle valeur.
export function rollLed(node, value, digits = 2) {
    const state = node.state ??= {value: parseFloat(node.textContent) || 0};
    gsap.to(state, {
        value, duration: calm.matches ? 0 : .45, ease: 'power2.out', overwrite: true,
        onUpdate: () => { node.textContent = state.value.toFixed(digits); },
    });
}

export function paintRange(range) {
    const part = (range.value - range.min) / (range.max - range.min);
    // Le centre du curseur reste à 15 px des bords.
    range.style.setProperty('--f', `calc(15px + (100% - 30px) * ${part})`);
}

for (const range of $$('.range')) {
    paintRange(range);
    range.addEventListener('input', () => paintRange(range));
}

// La pastille foncée glisse d’un choix à l’autre.
for (const chips of $$('.chips')) {
    const thumb = document.createElement('i');
    thumb.className = 'thumb';
    chips.append(thumb);
    chips.classList.add('has-thumb');
    const place = animated => {
        const chosen = $('input:checked', chips)?.parentElement;
        gsap.to(thumb, {
            autoAlpha: chosen ? 1 : 0, x: chosen?.offsetLeft, y: chosen?.offsetTop,
            width: chosen?.offsetWidth, height: chosen?.offsetHeight,
            duration: animated && !calm.matches ? .4 : 0, ease: 'back.out(1.5)', overwrite: true,
        });
    };
    chips.addEventListener('change', () => place(true));
    new ResizeObserver(() => place(false)).observe(chips);
}

if (!calm.matches) {
    // Les boutons principaux suivent légèrement le pointeur.
    if (matchMedia('(hover: hover)').matches) for (const button of $$('.button')) {
        const x = gsap.quickTo(button, 'x', {duration: .4, ease: 'power3'});
        const y = gsap.quickTo(button, 'y', {duration: .4, ease: 'power3'});
        button.addEventListener('pointermove', event => {
            const box = button.getBoundingClientRect();
            x((event.clientX - box.left - box.width / 2) * .18);
            y((event.clientY - box.top - box.height / 2) * .25);
        });
        button.addEventListener('pointerleave', () => { x(0); y(0); });
    }
    // Les courbes du catalogue se tracent, puis les points tombent dessus.
    for (const curve of $$('.visual.curve')) {
        gsap.from($('path', curve), {strokeDashoffset: 1, duration: 1.4, ease: 'power2.inOut', delay: .25});
        gsap.from($$('circle', curve), {attr: {cy: -20}, opacity: 0, duration: .7, ease: 'bounce.out', stagger: .09, delay: .7});
    }
}
