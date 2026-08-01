(() => {
  'use strict';
  const root = document.documentElement;
  if (root.dataset.contentProtectionReady === 'true') return;
  root.dataset.contentProtectionReady = 'true';
  root.classList.add('content-protected');
  const language = (root.lang || 'en').toLowerCase().split('-')[0];
  const messages = {
    en: {
      right: 'Right-click is disabled on this portfolio.',
      select: 'Text selection is disabled on this portfolio.',
      copy: 'Copying portfolio content is disabled.',
      cut: 'Cutting portfolio content is disabled.',
      drag: 'Dragging portfolio content is disabled.',
      save: 'Saving or printing this page is disabled.',
      action: 'This action is disabled on the portfolio.',
      screenshot: 'Screenshots cannot be fully blocked on a public website.'
    },
    pl: {
      right: 'Kliknięcie prawym przyciskiem jest wyłączone w tym portfolio.',
      select: 'Zaznaczanie tekstu jest wyłączone w tym portfolio.',
      copy: 'Kopiowanie treści portfolio jest wyłączone.',
      cut: 'Wycinanie treści portfolio jest wyłączone.',
      drag: 'Przeciąganie treści portfolio jest wyłączone.',
      save: 'Zapisywanie i drukowanie tej strony jest wyłączone.',
      action: 'Ta czynność jest wyłączona w portfolio.',
      screenshot: 'Na publicznej stronie nie można całkowicie zablokować zrzutów ekranu.'
    },
    ru: {
      right: 'Контекстное меню отключено в этом портфолио.',
      select: 'Выделение текста отключено в этом портфолио.',
      copy: 'Копирование содержимого портфолио отключено.',
      cut: 'Вырезание содержимого портфолио отключено.',
      drag: 'Перетаскивание содержимого портфолио отключено.',
      save: 'Сохранение и печать этой страницы отключены.',
      action: 'Это действие отключено в портфолио.',
      screenshot: 'На публичном сайте невозможно полностью заблокировать снимки экрана.'
    }
  };
  const text = messages[language] || messages.en;
  let toast = null;
  let toastTimer = 0;

  const isEditable = target => Boolean(target && target.closest && target.closest('input,textarea,select,[contenteditable="true"]'));
  const show = message => {
    if (!document.body) return;
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'contentProtectionToast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2100);
  };
  const block = (event, message) => {
    if (isEditable(event.target)) return;
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    show(message);
  };

  document.addEventListener('contextmenu', event => block(event, text.right), true);
  document.addEventListener('selectstart', event => block(event, text.select), true);
  document.addEventListener('copy', event => block(event, text.copy), true);
  document.addEventListener('cut', event => block(event, text.cut), true);
  document.addEventListener('dragstart', event => block(event, text.drag), true);

  document.addEventListener('selectionchange', () => {
    if (isEditable(document.activeElement)) return;
    const selection = window.getSelection && window.getSelection();
    if (selection && !selection.isCollapsed) selection.removeAllRanges();
  });

  document.addEventListener('keydown', event => {
    if (isEditable(event.target)) return;
    const key = String(event.key || '').toLowerCase();
    const primary = event.ctrlKey || event.metaKey;
    const blockCommon = primary && ['a','c','x','s','p','u'].includes(key);
    const blockDevWindows = event.ctrlKey && event.shiftKey && ['i','j','c','k'].includes(key);
    const blockDevMac = event.metaKey && event.altKey && ['i','j','c','u'].includes(key);
    const blockMenu = key === 'contextmenu' || (event.shiftKey && key === 'f10');
    const blockF12 = key === 'f12';
    if (blockCommon || blockDevWindows || blockDevMac || blockMenu || blockF12) {
      event.preventDefault();
      event.stopImmediatePropagation();
      show(primary && ['s','p'].includes(key) ? text.save : text.action);
      return;
    }
    if (key === 'printscreen') show(text.screenshot);
  }, true);

  const protectMedia = () => {
    document.querySelectorAll('img,svg,picture,canvas,video').forEach(element => {
      element.setAttribute('draggable', 'false');
      element.addEventListener('dragstart', event => block(event, text.drag), {capture:true});
    });
  };
  protectMedia();
  new MutationObserver(protectMedia).observe(document.documentElement, {childList:true,subtree:true});

  window.addEventListener('beforeprint', event => {
    if (event && event.preventDefault) event.preventDefault();
    show(text.save);
  });
})();
