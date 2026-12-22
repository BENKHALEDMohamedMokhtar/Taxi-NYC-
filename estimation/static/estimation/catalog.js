// Panneaux de l’axe Finance : le compteur suit la distance, les barres se remplissent.
import {$, $$, calm, gsap, readJson, rollLed} from './ui.js';

const ride = readJson('ride-data');
if (ride) {
    const taste = $('#taste'), link = $('[data-svr-link]');
    const update = () => {
        const step = Number(taste.value), miles = ride.miles * step / ride.prices.length;
        rollLed($('[data-led=taste]'), ride.prices[step - 1]);
        $('output').textContent = `${miles.toLocaleString('fr-FR', {maximumFractionDigits: 1})} mile${miles >= 2 ? 's' : ''}`;
        const minutes = Math.max(1, ride.minutes * step / ride.prices.length);
        link.search = new URLSearchParams({distance: miles.toFixed(1), duration: minutes.toFixed(1), hour: 18});
    };
    taste.addEventListener('input', update);
    update();
}

const shares = $('.shares');
if (shares && !calm.matches) {
    const bars = $$('i', shares);
    gsap.set(bars, {scaleX: 0});
    new IntersectionObserver(([entry], observer) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        gsap.to(bars, {scaleX: 1, duration: 1.1, stagger: .12, ease: 'power3.out'});
    }, {threshold: .3}).observe(shares);
}
