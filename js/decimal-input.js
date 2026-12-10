/* Full keyboard for signs; display decimal points while preserving in-progress edits. */
const DecimalInput = (() => {
  function parse(value) {
    const raw = String(value ?? '').trim();
    if (!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(raw)) return NaN;
    const number = Number(raw.replace(',', '.'));
    return Number.isFinite(number) ? number : NaN;
  }

  function normalize(value) {
    const raw = String(value ?? '').trim();
    // Keep the entered precision (including trailing zeros) and partial edits.
    // Converting through Number would turn e.g. 0.130 into 0.13.
    return raw.replace(',', '.');
  }

  function validate(input) {
    const raw = input.value.trim();
    const number = parse(raw);
    let message = '';
    if (raw && !Number.isFinite(number)) message = 'Ingresa un número; puedes usar coma o punto decimal.';
    if (raw && !message && input.hasAttribute('min') && number < Number(input.getAttribute('min'))) {
      message = `El valor mínimo es ${input.getAttribute('min')}.`;
    }
    if (raw && !message && input.hasAttribute('max') && number > Number(input.getAttribute('max'))) {
      message = `El valor máximo es ${input.getAttribute('max')}.`;
    }
    const step = Number(input.dataset.numericStep);
    if (raw && !message && Number.isFinite(step) && step > 0) {
      const base = Number(input.getAttribute('min') || 0);
      const steps = (number - base) / step;
      if (Math.abs(steps - Math.round(steps)) > 1e-8) {
        message = step === 1 ? 'Ingresa un número entero.' : `Ingresa un valor en incrementos de ${step}.`;
      }
    }
    input.setCustomValidity(message);
    input.classList.toggle('error', Boolean(message));
    return input.validity.valid;
  }

  const bound = new WeakSet();
  const numericSelector = 'input[data-decimal], input[type="number"], input[inputmode="decimal"], input[inputmode="numeric"]';

  function displayPoint(input) {
    if (!input.value.includes(',')) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    input.value = input.value.replace(/,/g, '.');
    if (start !== null && end !== null) input.setSelectionRange(start, end);
  }

  function bind(root) {
    const inputs = [...root.querySelectorAll(numericSelector)];
    if (root.matches?.(numericSelector)) inputs.unshift(root);
    inputs.forEach(input => {
      if (bound.has(input)) return;
      bound.add(input);
      if (input.type === 'number') {
        input.dataset.numericStep = input.getAttribute('step') || '1';
        input.type = 'text';
      } else if (input.inputMode === 'numeric') {
        input.dataset.numericStep = '1';
      }
      input.setAttribute('data-decimal', '');
      input.inputMode = 'text';
      input.autocapitalize = 'off';
      input.spellcheck = false;
      input.autocomplete = 'off';
      displayPoint(input);
      input.addEventListener('beforeinput', event => {
        if (event.isComposing || !event.inputType.startsWith('insert') || event.data == null) return;
        const start = input.selectionStart ?? input.value.length;
        const end = input.selectionEnd ?? start;
        const next = input.value.slice(0, start) + event.data + input.value.slice(end);
        // Allow incomplete edits such as "-" or "0," without discarding them.
        if (!/^[+-]?\d*(?:[.,]\d*)?$/.test(next)) event.preventDefault();
      });
      input.addEventListener('input', () => {
        displayPoint(input);
        validate(input);
      }, true);
      input.addEventListener('blur', () => { displayPoint(input); validate(input); });
      validate(input);
    });
  }

  function observe(root) {
    bind(root);
    const observer = new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) bind(node);
        }
      }
    });
    observer.observe(root, {childList: true, subtree: true});
    return observer;
  }

  return {parse, normalize, validate, bind, observe};
})();
