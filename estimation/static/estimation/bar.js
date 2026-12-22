// Barre du haut : elle se cache quand on descend, et son repère suit le pointeur.
const root = document.documentElement, bar = document.querySelector('.top');
const belt = bar.querySelector('.belt'), home = belt.parentElement;

// Le repère à damier glisse sous le lien survolé, puis revient sous la page actuelle.
function slide(link) {
    const from = home.getBoundingClientRect(), to = link.getBoundingClientRect();
    belt.style.setProperty('--x', `${to.left - from.left}px`);
    belt.style.width = `${to.width}px`;
}
const rest = () => slide(home);
for (const link of bar.querySelectorAll('nav a')) {
    link.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') slide(link); });
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) slide(link); });
    link.addEventListener('blur', rest);
    link.addEventListener('pointerleave', rest);
}
addEventListener('resize', rest);

let last = scrollY;
addEventListener('scroll', () => {
    const now = Math.max(0, scrollY);
    if (Math.abs(now - last) < 8 && now > 8) return;
    root.classList.toggle('bar-away', now > last && now > 80);
    last = now;
}, {passive: true});
bar.addEventListener('focusin', () => {
    if (bar.querySelector(':focus-visible')) root.classList.remove('bar-away');
});
