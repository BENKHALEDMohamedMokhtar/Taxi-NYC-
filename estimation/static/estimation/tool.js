// Calcul en direct partagé par les deux outils : chaque réglage relance le modèle.
import {$, $$, paintRange} from './ui.js';

export function liveTool(form, show) {
    let request, timer;

    for (const slider of $$('.slider', form)) {
        const number = $('input[type=number]', slider), range = $('.range', slider);
        range.addEventListener('input', () => { number.value = range.value; });
        number.addEventListener('input', () => { range.value = number.value || 0; paintRange(range); });
    }

    function showErrors(errors = {}) {
        for (const node of $$('[data-error]', form)) node.textContent = errors[node.dataset.error]?.[0] ?? '';
    }

    function showModelError(message) {
        const node = $('[data-model-error]', form);
        node.hidden = !message;
        node.textContent = message ?? '';
    }

    async function run() {
        request?.abort();
        const current = request = new AbortController();
        try {
            const response = await fetch(form.action, {
                method: 'POST', body: new FormData(form), signal: current.signal,
                headers: {Accept: 'application/json'},
            });
            const data = await response.json();
            const failed = !response.ok;
            form.classList.toggle('waiting', failed);
            showErrors(data.errors);
            showModelError(data.error);
            if (!failed) show(data);
        } catch (error) {
            if (error.name === 'AbortError') return;
            form.classList.add('waiting');
            showModelError('Le serveur ne répond pas. Vérifie qu’il tourne, puis change un réglage pour réessayer.');
        }
    }

    const refresh = () => { clearTimeout(timer); timer = setTimeout(run, 70); };
    form.addEventListener('input', refresh);
    return {
        refresh,
        set(name, value) {
            const number = form.elements[name], range = $('.range', number.closest('.slider'));
            number.value = value;
            range.value = value;
            paintRange(range);
        },
    };
}
