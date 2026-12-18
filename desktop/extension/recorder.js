(() => {
  if (globalThis.__ayRecorder) return;
  globalThis.__ayRecorder = true;

  const fillableTypes = new Set([
    'text', 'search', 'number', 'email', 'tel', 'url',
    'date', 'time', 'datetime-local', 'month', 'week', 'range', 'color'
  ]);
  const sensitive = e => e.closest(
    'input[type=password],input[type=hidden],input[type=file],input[autocomplete*=password],input[autocomplete*=one-time-code],input[autocomplete*=cc-],input[autocomplete*=username]'
  );
  const pendingFills = new Map();
  const isFillable = element =>
    (element instanceof HTMLTextAreaElement && !element.readOnly) ||
    (element instanceof HTMLInputElement && fillableTypes.has(element.type) && !element.readOnly);

  function locator(e) {
    for (const attr of ['data-testid', 'data-test', 'id', 'name']) {
      const value = e.getAttribute(attr);
      if (!value || !/^[a-zA-Z][\w-]{0,80}$/.test(value)) continue;
      const selector = `${e.localName}[${attr}="${CSS.escape(value)}"]`;
      if (document.querySelectorAll(selector).length === 1) return selector;
    }
    const path = [];
    for (let element = e; element; element = element.parentElement) {
      let index = 1;
      for (let sibling = element.previousElementSibling; sibling; sibling = sibling.previousElementSibling) {
        if (sibling.localName === element.localName) index++;
      }
      path.unshift(`${CSS.escape(element.localName)}:nth-of-type(${index})`);
    }
    return path.join(' > ');
  }

  function emit(kind, element) {
    chrome.runtime.sendMessage({ type: 'recordEvent', step: { kind, selector: locator(element) } }).catch(() => {});
  }
  function flushFill(element) {
    const timer = pendingFills.get(element);
    if (timer) clearTimeout(timer);
    if (!pendingFills.has(element)) return;
    pendingFills.delete(element);
    emit('fill', element);
  }

  document.addEventListener('click', event => {
    if (!event.isTrusted || !(event.target instanceof Element)) return;
    const element = event.target.closest('button,a,[role=button],input[type=submit],input[type=button]');
    if (element && !sensitive(element)) emit('click', element);
  }, true);

  document.addEventListener('change', event => {
    const element = event.target;
    if (!event.isTrusted || !(element instanceof Element) || sensitive(element) ||
        element.matches(':disabled,[readonly]') || element.closest('[inert]')) return;
    if (element instanceof HTMLSelectElement && !element.multiple) emit('select', element);
    else if (element instanceof HTMLInputElement && element.type === 'checkbox') emit('check', element);
    else if (isFillable(element)) flushFill(element);
  }, true);

  document.addEventListener('input', event => {
    const element = event.target;
    if (!event.isTrusted || !(element instanceof Element) || sensitive(element) ||
        element.matches(':disabled,[readonly]') || element.closest('[inert]') || !isFillable(element)) return;
    clearTimeout(pendingFills.get(element));
    pendingFills.set(element, setTimeout(() => flushFill(element), 400));
  }, true);
  document.addEventListener('focusout', event => {
    if (event.target instanceof Element && pendingFills.has(event.target)) flushFill(event.target);
  }, true);
})();
