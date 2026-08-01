(() => {
  'use strict';

  // GitHub Pages stability cleanup: remove legacy PWA workers/caches from older releases.
  // The portfolio is intentionally served as a normal static website.
  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(registrations => {
        registrations.forEach(registration => registration.unregister());
      }).catch(() => {});
    }
    if ('caches' in window) {
      caches.keys().then(keys => Promise.all(keys.map(key => caches.delete(key)))).catch(() => {});
    }
  } catch (_) {}

  const config = window.PORTFOLIO_CONFIG || {};
  const root = document.documentElement;
  const qs = (selector, scope = document) => scope.querySelector(selector);
  const qsa = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const safeStorage = {
    get(key) { try { return window.localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { window.localStorage.setItem(key, value); return true; } catch { return false; } }
  };

  const lang = ['pl','ru'].includes(root.lang) ? root.lang : 'en';
  const uiByLang = {
    en:{credentialId:'Credential ID',courseCode:'Course code',linkedInId:'LinkedIn Credential ID',certificateCode:'Certificate code',completionId:'Completion ID',additionalId:'Additional ID',learningArea:'Learning area',details:'Course details',openCertificate:'Open certificate ↗',openCredentialRecord:'Open credential record ↗',verifyCredential:'Verify credential ↗',fileUnavailable:'Certificate file not added',themeLight:'Switch to Light Theme',themeDark:'Switch to Dark Theme',guardRight:'Right-click is disabled on this portfolio.',guardSelect:'Text selection is disabled on this portfolio.',guardCopy:'Copying portfolio content is disabled.',guardCut:'Cutting portfolio content is disabled.',guardDrag:'Dragging portfolio content is disabled.',guardAction:'This action is disabled on the portfolio.',guardScreen:'Screenshots cannot be fully blocked. Visible portfolio watermarking remains active.',guardPrint:'Printing is disabled for this portfolio.'},
    pl:{credentialId:'Identyfikator certyfikatu',courseCode:'Kod kursu',linkedInId:'Identyfikator LinkedIn',certificateCode:'Kod certyfikatu',completionId:'Identyfikator ukończenia',additionalId:'Dodatkowy identyfikator',learningArea:'Zakres wiedzy',details:'Szczegóły kursu',openCertificate:'Otwórz certyfikat ↗',openCredentialRecord:'Otwórz kartę poświadczenia ↗',verifyCredential:'Zweryfikuj certyfikat ↗',fileUnavailable:'Plik certyfikatu nie został dodany',themeLight:'Włącz jasny motyw',themeDark:'Włącz ciemny motyw',guardRight:'Kliknięcie prawym przyciskiem jest wyłączone w tym portfolio.',guardSelect:'Zaznaczanie tekstu jest wyłączone w tym portfolio.',guardCopy:'Kopiowanie treści portfolio jest wyłączone.',guardCut:'Wycinanie treści portfolio jest wyłączone.',guardDrag:'Przeciąganie treści portfolio jest wyłączone.',guardAction:'Ta czynność jest wyłączona w portfolio.',guardScreen:'Nie można całkowicie zablokować zrzutów ekranu. Widoczny znak wodny pozostaje aktywny.',guardPrint:'Drukowanie portfolio jest wyłączone.'},
    ru:{credentialId:'Идентификатор сертификата',courseCode:'Код курса',linkedInId:'Идентификатор LinkedIn',certificateCode:'Код сертификата',completionId:'Идентификатор завершения',additionalId:'Дополнительный идентификатор',learningArea:'Область обучения',details:'Данные курса',openCertificate:'Открыть сертификат ↗',openCredentialRecord:'Открыть запись о сертификате ↗',verifyCredential:'Проверить сертификат ↗',fileUnavailable:'Файл сертификата не добавлен',themeLight:'Включить светлую тему',themeDark:'Включить тёмную тему',guardRight:'Контекстное меню отключено в этом портфолио.',guardSelect:'Выделение текста отключено в этом портфолио.',guardCopy:'Копирование содержимого портфолио отключено.',guardCut:'Вырезание содержимого портфолио отключено.',guardDrag:'Перетаскивание содержимого портфолио отключено.',guardAction:'Это действие отключено в портфолио.',guardScreen:'Полностью заблокировать снимки экрана невозможно. Видимый водяной знак остаётся активным.',guardPrint:'Печать портфолио отключена.'}
  };
  const ui = uiByLang[lang];
  const tr = value => typeof value === 'object' ? (value[lang] || value.en || '') : value;
  const credentialCount = count => {
    if (lang === 'pl') return `${count} ${count === 1 ? 'certyfikat' : (count >= 2 && count <= 4 ? 'certyfikaty' : 'certyfikatów')}`;
    if (lang === 'ru') {
      const mod10=count%10, mod100=count%100;
      const noun=mod10===1 && mod100!==11 ? 'сертификат' : (mod10>=2 && mod10<=4 && !(mod100>=12 && mod100<=14) ? 'сертификата' : 'сертификатов');
      return `${count} ${noun}`;
    }
    return `${count} credential${count === 1 ? '' : 's'}`;
  };

  const credentials = [
    {title:'Human Resource Management and EDI',issuer:'The Open University — OpenLearn',id:'B810_1',idLabel:'courseCode',skills:{en:'HR management, equality, diversity and inclusion, inclusive workplaces and organisational practice',pl:'Zarządzanie HR, równość, różnorodność i włączenie, inkluzywne środowisko pracy i praktyka organizacyjna',ru:'Управление персоналом, равенство, разнообразие и инклюзия, инклюзивная рабочая среда и организационная практика'},href:'Open-University-Human-Resource-Management-and-EDI.pdf',group:'openuniversity',focus:'recruitment'},
    {title:'Human Resources: Recruitment and Selection',issuer:'The Open University — OpenLearn',id:'B615_1',idLabel:'courseCode',skills:{en:'Job descriptions, person-job fit, fair recruitment, candidate assessment and selection',pl:'Opisy stanowisk, dopasowanie kandydata do roli, uczciwa rekrutacja, ocena i selekcja kandydatów',ru:'Описание должностей, соответствие кандидата роли, справедливый рекрутинг, оценка и отбор кандидатов'},href:'Open-University-Human-Resources-Recruitment-and-Selection.pdf',group:'openuniversity',focus:'recruitment'},
    {title:'Managing and managing people',issuer:'The Open University — OpenLearn',id:'B628_1',idLabel:'courseCode',details:{en:'8-hour course',pl:'Kurs 8-godzinny',ru:'8-часовой курс'},skills:{en:'People management, managerial effectiveness, leadership, time management and pressure awareness',pl:'Zarządzanie ludźmi, skuteczność menedżerska, przywództwo, zarządzanie czasem i presją',ru:'Управление людьми, эффективность менеджера, лидерство, тайм-менеджмент и работа с нагрузкой'},href:'Open-University-Managing-and-Managing-People.pdf',group:'openuniversity',focus:'recruitment'},
    {title:'Working in teams',issuer:'The Open University — OpenLearn',id:'WDT_2',idLabel:'courseCode',details:{en:'24 hours • 24 CPD points • Quiz score 91%',pl:'24 godziny • 24 punkty CPD • Wynik quizu 91%',ru:'24 часа • 24 балла CPD • Результат теста 91%'},skills:{en:'Teamwork, communication, team roles, virtual teams, diversity and collaboration',pl:'Praca zespołowa, komunikacja, role zespołowe, zespoły wirtualne, różnorodność i współpraca',ru:'Командная работа, коммуникация, командные роли, виртуальные команды, разнообразие и сотрудничество'},href:'Open-University-Working-in-Teams.pdf',group:'openuniversity',focus:'recruitment'},
    {title:'Starting with law',issuer:'The Open University — OpenLearn',id:'Y186_1',idLabel:'courseCode',details:{en:'3-hour course',pl:'Kurs 3-godzinny',ru:'3-часовой курс'},skills:{en:'Legal capacity, individual rights and responsibilities, legal awareness and purposeful reading',pl:'Zdolność prawna, prawa i obowiązki jednostki, świadomość prawna i efektywne czytanie',ru:'Правоспособность, права и обязанности личности, правовая осведомлённость и целевое чтение'},href:'Open-University-Starting-with-Law.pdf',group:'openuniversity',focus:'recruitment'},
    {title:'Generative AI, Recruiting, and Talent Acquisition',issuer:'LinkedIn Learning',id:'a5f410d041dd48b05822dc370cbe0c10ca4df0300c695215a1b4e20b5df29cca',idLabel:'linkedInId',details:{en:'PMI Contact Hours: 0.50',pl:'Godziny kontaktowe PMI: 0,50',ru:'Контактные часы PMI: 0,50'},skills:{en:'Talent management, AI for business, responsible recruiting applications and artificial intelligence',pl:'Zarządzanie talentami, AI w biznesie, odpowiedzialne zastosowania w rekrutacji i sztuczna inteligencja',ru:'Управление талантами, ИИ для бизнеса, ответственное применение в рекрутинге и искусственный интеллект'},href:'LinkedIn-Generative-AI-Recruiting-Talent-Acquisition.pdf',group:'linkedin',focus:'recruitment'},
    {title:'Generative AI in HR',issuer:'LinkedIn Learning',id:'05ff83413a60c4f61fc49730598760b8e8efc13890651f1397a485794c6b42d1',idLabel:'linkedInId',details:{en:'46 minutes',pl:'46 minut',ru:'46 минут'},skills:{en:'Human resources, AI for business, artificial intelligence and human-centred HR workflows',pl:'Zasoby ludzkie, AI w biznesie, sztuczna inteligencja i procesy HR skoncentrowane na człowieku',ru:'Управление персоналом, ИИ для бизнеса, искусственный интеллект и человекоцентричные HR-процессы'},href:'LinkedIn-Generative-AI-in-HR.pdf',group:'linkedin',focus:'recruitment'},
    {title:'Recruiting Foundations: Recruiting for External Recruiters',issuer:'LinkedIn Learning',id:'00e4ce71aebaf4b6aba4da84753ddf7d36cbe947120612d258217ccc4d4f1f62',idLabel:'linkedInId',details:{en:'1 hour 8 minutes',pl:'1 godzina 8 minut',ru:'1 час 8 минут'},skills:{en:'External recruitment, client requirements, candidate pipelines, relationship management and talent acquisition',pl:'Rekrutacja zewnętrzna, wymagania klienta, pipeline kandydatów, zarządzanie relacjami i talent acquisition',ru:'Внешний рекрутинг, требования клиента, воронка кандидатов, управление отношениями и подбор талантов'},href:'LinkedIn-Recruiting-for-External-Recruiters.pdf',group:'linkedin',focus:'recruitment'},
    {title:'Recruiting Foundations',issuer:'LinkedIn Learning',id:'e2687c4508aba9e93b9f6f2d0f89c0240ff50aeeacb43a7f13fda8c3aaca4d21',idLabel:'linkedInId',details:{en:'50 minutes',pl:'50 minut',ru:'50 минут'},skills:{en:'Recruiting fundamentals, candidate assessment, interviewing and hiring-process foundations',pl:'Podstawy rekrutacji, ocena kandydatów, rozmowy kwalifikacyjne i proces zatrudnienia',ru:'Основы рекрутинга, оценка кандидатов, интервью и базовые процессы найма'},href:'LinkedIn-Recruiting-Foundations.pdf',group:'linkedin',focus:'recruitment'},
    {title:'LinkedIn Hiring Assistant in Recruiter',issuer:'LinkedIn Learning',id:'60ddb8410984bf5ec59bc79c8cb29d6147f82c7f802f254853f5ccec21bb4eal',idLabel:'linkedInId',skills:{en:'AI-assisted sourcing, LinkedIn Recruiter workflow, candidate discovery and talent acquisition productivity',pl:'Sourcing wspierany przez AI, praca w LinkedIn Recruiter, wyszukiwanie kandydatów i efektywność talent acquisition',ru:'Поиск кандидатов с поддержкой ИИ, работа в LinkedIn Recruiter, обнаружение талантов и продуктивность подбора'},href:'credential-record.html?id=60ddb8410984bf5ec59bc79c8cb29d6147f82c7f802f254853f5ccec21bb4eal',linkLabel:'openCredentialRecord',group:'linkedin',focus:'recruitment'},
    {title:'Establishing Fair Recruitment Processes',issuer:'International Training Centre of the ILO — ITCILO',id:'189679444',skills:{en:'Fair recruitment, ethical recruitment, international labour standards and responsible HR practice',pl:'Uczciwa i etyczna rekrutacja, międzynarodowe standardy pracy i odpowiedzialna praktyka HR',ru:'Справедливый и этичный рекрутинг, международные трудовые стандарты и ответственная HR-практика'},href:'ITCILO-Establishing-Fair-Recruitment-Processes.pdf',group:'itcilo',focus:'recruitment'},
    {title:'Human Resource for Health (Self-Paced)',issuer:'World Bank Group — Open Learning Campus',id:'0000116837-0000499027',skills:{en:'Human resources for health and workforce development',pl:'Zasoby ludzkie w ochronie zdrowia i rozwój kadr',ru:'Кадровые ресурсы здравоохранения и развитие персонала'},href:'World-Bank-Human-Resource-for-Health-Certificate.pdf',group:'worldbank',focus:'recruitment'},
    {title:'SOE Leadership Program',issuer:'World Bank Group — Open Learning Campus',id:'0000113771-0000499027',skills:{en:'Leadership development and organizational effectiveness',pl:'Rozwój przywództwa i efektywność organizacyjna',ru:'Развитие лидерства и организационная эффективность'},href:'World-Bank-SOE-Leadership-Program-Certificate.pdf',group:'worldbank',focus:'recruitment'},
    {title:'English as a Second Language in Healthcare',issuer:'Saylor University',id:'6511649294HP',details:{en:'10 hours • Grade 100%',pl:'10 godzin • Wynik 100%',ru:'10 часов • Результат 100%'},skills:{en:'Professional English communication in healthcare contexts',pl:'Profesjonalna komunikacja w języku angielskim w kontekście ochrony zdrowia',ru:'Профессиональная коммуникация на английском языке в сфере здравоохранения'},href:'English-as-Second-Language-Certificate.pdf',group:'saylor',focus:'recruitment'},
    {title:'Email Marketing Certified',issuer:'HubSpot Academy',id:'yp9wg5x6',idLabel:'linkedInId',secondaryId:'bf4f82807ebd44658c59692a0ed3c182',secondaryIdLabel:'certificateCode',skills:{en:'Email strategy, segmentation, design, deliverability, testing and optimization',pl:'Strategia e-mail, segmentacja, projektowanie, dostarczalność, testowanie i optymalizacja',ru:'Стратегия e-mail, сегментация, дизайн, доставляемость, тестирование и оптимизация'},href:'HubSpot-Email-Marketing-Certificate.pdf',group:'hubspot',focus:'marketing'},
    {title:'Social Media Marketing II Certified',issuer:'HubSpot Academy',id:'ddp0sxg9',idLabel:'linkedInId',secondaryId:'dcb8ed0a71544d3396e2b2ae458ad9e6',secondaryIdLabel:'certificateCode',skills:{en:'Inbound social strategy, storytelling, community-led growth, social commerce and short-form video',pl:'Strategia inbound w social media, storytelling, rozwój społeczności, social commerce i krótkie formaty wideo',ru:'Inbound-стратегия в соцсетях, сторителлинг, развитие сообществ, social commerce и короткие видео'},href:'HubSpot-Social-Media-Marketing-II-Certificate.pdf',group:'hubspot',focus:'marketing'},
    {title:'Inbound Certified',issuer:'HubSpot Academy',id:'vy5trss6',idLabel:'linkedInId',secondaryId:'8ab5f9aa84394c24a58abc98172d6e6d',secondaryIdLabel:'certificateCode',skills:{en:'Inbound methodology, flywheel business models, prospect engagement and customer experience',pl:'Metodyka inbound, model flywheel, zaangażowanie odbiorców i doświadczenie klienta',ru:'Методология inbound, модель flywheel, вовлечение потенциальных клиентов и клиентский опыт'},href:'HubSpot-Inbound-Certificate.pdf',group:'hubspot',focus:'marketing'},
    {title:'Foundations of Digital Marketing and E-commerce',issuer:'Google — Coursera',id:'2OWLM1DZLMA5',skills:{en:'Digital marketing, e-commerce and customer journey foundations',pl:'Podstawy marketingu cyfrowego, e-commerce i ścieżki klienta',ru:'Основы цифрового маркетинга, электронной коммерции и пути клиента'},href:'Google-Foundations-of-Digital-Marketing-and-Ecommerce-Certificate.pdf',group:'google',focus:'marketing'},
    {title:'Google Ads Search Professional Certification',issuer:'Google Digital Academy — Skillshop',id:'187370677',skills:{en:'Google Search campaigns, strategy, Smart Bidding and performance optimization',pl:'Kampanie w wyszukiwarce Google, strategia, Smart Bidding i optymalizacja wyników',ru:'Поисковые кампании Google, стратегия, Smart Bidding и оптимизация эффективности'},href:'Google-Ads-Search-Professional-Certification-2026.pdf',group:'google',focus:'marketing'},
    {title:'Google Ads Video Certification',issuer:'Google Digital Academy — Skillshop',id:'187267064',skills:{en:'YouTube and Google Video advertising for awareness, consideration and action goals',pl:'Reklama wideo w YouTube i Google dla celów świadomości, rozważania i działania',ru:'Видеореклама YouTube и Google для узнаваемости, рассмотрения и целевых действий'},href:'Google-Ads-Video-Certification.pdf',group:'google',focus:'marketing'},
    {title:'Hotelier Certification',issuer:'Google',id:'470081231',idLabel:'completionId',details:{en:'Score 92',pl:'Wynik 92',ru:'Результат 92'},skills:{en:'Google Hotelier learning',pl:'Wiedza z programu Google Hotelier',ru:'Обучение по программе Google Hotelier'},href:'Google-Hotelier-Certification.pdf',group:'google',focus:'marketing'},
    {title:'Ask Questions to Make Data-Driven Decisions',issuer:'Google — Coursera',id:'DX4DNM5X4O1V',skills:{en:'Analytical thinking, structured questions and data-driven decision foundations',pl:'Myślenie analityczne, formułowanie pytań i podstawy decyzji opartych na danych',ru:'Аналитическое мышление, структурирование вопросов и основы решений на данных'},href:'Google-Ask-Questions-to-Make-Data-Driven-Decisions-Certificate.pdf',group:'google',focus:'data-tech'},
    {title:'Prepare Data for Exploration',issuer:'Google — Coursera',id:'5EE0AZRBVQDX',skills:{en:'Data preparation, data organization, data quality and exploration',pl:'Przygotowanie, organizacja, jakość i eksploracja danych',ru:'Подготовка, организация, качество и исследование данных'},href:'Google-Prepare-Data-for-Exploration-Certificate.pdf',group:'google',focus:'data-tech'},
    {title:'Process Data from Dirty to Clean',issuer:'Google — Coursera',id:'9EVFEC8EH1XN',skills:{en:'Data cleaning, SQL, validation, quality and transformation',pl:'Czyszczenie danych, SQL, walidacja, jakość i transformacja',ru:'Очистка данных, SQL, проверка, качество и преобразование'},href:'Google-Process-Data-from-Dirty-to-Clean-Certificate.pdf',group:'google',focus:'data-tech'},
    {title:'Google Analytics Certification',issuer:'Google Digital Academy — Skillshop',id:'187368156',skills:{en:'Analytics configuration, reporting, measurement and actionable insights',pl:'Konfiguracja analityki, raportowanie, pomiar i praktyczne wnioski',ru:'Настройка аналитики, отчётность, измерение и практические выводы'},href:'Google-Analytics-Certification-2026.pdf',group:'google',focus:'data-tech'},
    {title:'Analyze Data to Answer Questions',issuer:'Google — Coursera',id:'2KITAMJOEK3K',details:{en:'Approximately 25 hours',pl:'Około 25 godzin',ru:'Около 25 часов'},skills:{en:'Data analysis, spreadsheets, SQL, transformation, quality and recruitment reporting support',pl:'Analiza danych, arkusze kalkulacyjne, SQL, transformacja, jakość i wsparcie raportowania rekrutacyjnego',ru:'Анализ данных, таблицы, SQL, преобразование, качество и поддержка рекрутинговой отчётности'},href:'credential-record.html?id=2KITAMJOEK3K',linkLabel:'openCredentialRecord',group:'google',focus:'data-tech'},
    {title:'Foundations of Cybersecurity',issuer:'Google — Coursera',id:'BDTORMPOH9GK',details:{en:'Approximately 10 hours',pl:'Około 10 godzin',ru:'Около 10 часов'},skills:{en:'Cybersecurity foundations, security ethics, risk awareness and responsible handling of candidate information',pl:'Podstawy cyberbezpieczeństwa, etyka bezpieczeństwa, świadomość ryzyka i odpowiedzialne przetwarzanie danych kandydatów',ru:'Основы кибербезопасности, этика безопасности, понимание рисков и ответственная работа с данными кандидатов'},href:'credential-record.html?id=BDTORMPOH9GK',linkLabel:'openCredentialRecord',group:'google',focus:'data-tech'},
    {title:'Management Information Systems',issuer:'Saylor University',id:'8195031520HP',details:{en:'57 hours • Grade 76%',pl:'57 godzin • Wynik 76%',ru:'57 часов • Результат 76%'},skills:{en:'Management information systems and business technology foundations',pl:'Systemy informacji zarządczej i podstawy technologii biznesowych',ru:'Управленческие информационные системы и основы бизнес-технологий'},href:'Management-Information-Systems-Certificate.pdf',group:'saylor',focus:'data-tech'},
    {title:'Introduction to Computer Science II',issuer:'Saylor University',id:'2301818618HP',details:{en:'51 hours • Grade 75%',pl:'51 godzin • Wynik 75%',ru:'51 час • Результат 75%'},skills:{en:'Computer science foundations and structured technical learning',pl:'Podstawy informatyki i uporządkowane kształcenie techniczne',ru:'Основы компьютерных наук и системное техническое обучение'},href:'Computer-Science-II-Certificate.pdf',group:'saylor',focus:'data-tech'}
  ];

  const googleMark = `<span class="issuer-mark" aria-hidden="true"><svg viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20c11 0 20-8 20-20 0-1.3-.2-2.7-.4-4z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 18.9 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4c-7.7 0-14.4 4.4-17.7 10.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.3C29.2 35.1 26.7 36 24 36c-5.2 0-9.7-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20H24v8h11.3c-.8 2.3-2.3 4.2-4.3 5.5l6.3 5.3C40.9 35.4 44 30.4 44 24c0-1.3-.2-2.7-.4-4z"/></svg></span>`;
  const saylorMark = `<span class="issuer-mark saylor" aria-hidden="true"><img src="saylor-academic.svg" alt=""/></span>`;
  const issuerMark = group => group === 'google'
    ? googleMark
    : group === 'saylor'
      ? saylorMark
      : group === 'worldbank'
        ? `<span class="issuer-mark issuer-logo issuer-logo-worldbank" aria-hidden="true"><img src="world-bank-group.png" alt=""/></span>`
        : group === 'openuniversity'
          ? `<span class="issuer-mark issuer-logo issuer-logo-openuniversity" aria-hidden="true"><img src="open-university.png" alt=""/></span>`
          : group === 'linkedin'
            ? `<span class="issuer-mark issuer-logo issuer-logo-linkedin" aria-hidden="true"><img src="linkedin.svg" alt=""/></span>`
            : group === 'itcilo'
              ? `<span class="issuer-mark institution issuer-itcilo" aria-hidden="true">ILO</span>`
              : `<span class="issuer-mark hubspot" aria-hidden="true">H</span>`;

  const grid = qs('#credentialsGrid');
  if (grid) {
    grid.innerHTML = credentials.map(item => `
      <article class="credential-card reveal" data-group="${item.group}" data-focus="${item.focus}">
        <div class="credential-head">${issuerMark(item.group)}<span>${item.issuer}</span></div>
        <h3>${item.title}</h3>
        <div class="credential-meta">
          <span><b>${ui[item.idLabel || 'credentialId']}:</b> ${item.id}</span>
          ${item.secondaryId ? `<span><b>${ui[item.secondaryIdLabel || 'additionalId']}:</b> ${item.secondaryId}</span>` : ''}
          ${item.details ? `<span><b>${ui.details}:</b> ${tr(item.details)}</span>` : ''}
          <span><b>${ui.learningArea}:</b> ${tr(item.skills)}</span>
        </div>
        ${item.href
          ? `<a class="credential-link protected-document-link" href="#" data-doc-url="${item.href}" data-doc-title="${item.title}" aria-haspopup="dialog" data-track="certificate-${item.id}">${item.linkLabel ? ui[item.linkLabel] : ui.openCertificate}</a>`
          : `<span class="credential-unavailable">${ui.fileUnavailable}</span>`}
      </article>`).join('');
  }

  const themeButton = qs('#themeButton');
  const savedTheme = safeStorage.get('ht-theme');
  if (savedTheme) root.dataset.theme = savedTheme;
  const updateThemeButton = () => {
    const isDark = root.dataset.theme === 'dark';
    if (themeButton) {
      themeButton.textContent = isDark ? '☀' : '☾';
      themeButton.setAttribute('aria-label', isDark ? ui.themeLight : ui.themeDark);
      themeButton.setAttribute('title', isDark ? ui.themeLight : ui.themeDark);
      themeButton.setAttribute('aria-pressed', String(isDark));
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute('content', isDark ? '#07111f' : '#f6f8fc');
  };
  updateThemeButton();
  themeButton?.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    safeStorage.set('ht-theme', next);
    updateThemeButton();
  });

  const languageSelect = qs('#languageSelect');
  languageSelect?.addEventListener('change', () => {
    const target = languageSelect.value;
    const supportedPages = ['index.html', 'pl.html', 'ru.html'];
    if (!supportedPages.includes(target)) return;
    safeStorage.set('ht-language', target);
    const destination = new URL(target, window.location.href);
    destination.search = window.location.search;
    destination.hash = window.location.hash;
    window.location.assign(destination.href);
  });

  const menuButton = qs('#menuButton');
  const nav = qs('#siteNav');
  menuButton?.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(open));
  });
  qsa('#siteNav a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
  }));
  document.addEventListener('click', event => {
    if (!nav?.classList.contains('open')) return;
    if (nav.contains(event.target) || menuButton?.contains(event.target)) return;
    nav.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !nav?.classList.contains('open')) return;
    nav.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
    menuButton?.focus();
  });

  const navLinks = qsa('#siteNav a[href^="#"]');
  const navSections = navLinks
    .map(link => ({link, section: qs(link.getAttribute('href'))}))
    .filter(item => item.section);
  const setActiveNav = activeLink => {
    navLinks.forEach(link => {
      const active = link === activeLink;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  };
  if ('IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver(entries => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      const match = navSections.find(item => item.section === visible.target);
      if (match) setActiveNav(match.link);
    }, {rootMargin:'-25% 0px -62% 0px', threshold:[0,.1,.25,.5]});
    navSections.forEach(item => navObserver.observe(item.section));
  }

  const filterButtons = qsa('.filter');
  const updateCredentialFilter = button => {
    filterButtons.forEach(item => {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    const value = button.dataset.filter;
    let visible = 0;
    qsa('.credential-card').forEach(card => {
      const matches = value === 'all' || card.dataset.group === value || card.dataset.focus === value;
      card.hidden = !matches;
      if (matches) visible += 1;
    });
    const summary = qs('.credential-summary strong');
    if (summary) summary.textContent = credentialCount(visible);
  };
  filterButtons.forEach(button => button.addEventListener('click', () => updateCredentialFilter(button)));
  filterButtons.forEach(button => button.setAttribute('aria-pressed', String(button.classList.contains('active'))));

  // Keep all content visible at all times. This is more reliable for anchor links,
  // browser scroll restoration, low-power devices and visitors with JavaScript delays.
  qsa('.reveal').forEach(el => el.classList.add('visible'));

  let toast = qs('#guardToast');
  let toastTimer;
  const showGuard = message => {
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'guardToast';
      toast.className = 'guard-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  };

  if (config.contentProtection) {
    root.classList.add('content-protected');
    document.body.style.webkitTouchCallout = 'none';

    const isEditable = target => Boolean(target?.closest?.('input, textarea, select, [contenteditable="true"]'));
    const stopProtectedAction = (event, message) => {
      if (isEditable(event.target)) return;
      event.preventDefault();
      showGuard(message);
    };

    document.addEventListener('contextmenu', event => stopProtectedAction(event, ui.guardRight));
    document.addEventListener('selectstart', event => stopProtectedAction(event, ui.guardSelect));
    document.addEventListener('copy', event => stopProtectedAction(event, ui.guardCopy));
    document.addEventListener('cut', event => stopProtectedAction(event, ui.guardCut));
    document.addEventListener('dragstart', event => stopProtectedAction(event, ui.guardDrag));

    document.addEventListener('keydown', event => {
      if (isEditable(event.target)) return;
      const key = event.key.toLowerCase();
      const primary = event.ctrlKey || event.metaKey;
      const commonBlocked = primary && ['c','u','s','p','a'].includes(key);
      const windowsDevtools = event.ctrlKey && event.shiftKey && ['i','j','c'].includes(key);
      const macDevtools = event.metaKey && event.altKey && ['i','j','c','u'].includes(key);
      const directDevtools = event.key === 'F12';
      const contextKey = event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10');

      if (commonBlocked || windowsDevtools || macDevtools || directDevtools || contextKey) {
        event.preventDefault();
        event.stopPropagation();
        showGuard(ui.guardAction);
      }
      if (event.key === 'PrintScreen') {
        showGuard(ui.guardScreen);
      }
    }, true);

    window.addEventListener('beforeprint', () => showGuard(ui.guardPrint));
  }

  const consentKey = 'ht-analytics-consent';
  const analyticsConfigured = Boolean(config.googleAnalyticsId || config.cloudflareBeaconToken);
  let analyticsLoaded = false;

  function deleteAnalyticsCookies() {
    document.cookie.split(';').forEach(cookie => {
      const name = cookie.split('=')[0].trim();
      if (name.startsWith('_ga') || name === '_gid' || name === '_gat') {
        document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
        document.cookie = `${name}=; Max-Age=0; path=/; domain=${location.hostname}; SameSite=Lax`;
      }
    });
  }

  function loadAnalytics() {
    if (analyticsLoaded || !analyticsConfigured) return;
    analyticsLoaded = true;
    if (config.googleAnalyticsId) {
      window[`ga-disable-${config.googleAnalyticsId}`] = false;
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(config.googleAnalyticsId)}`;
      document.head.appendChild(script);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function(){dataLayer.push(arguments)};
      gtag('js', new Date());
      gtag('config', config.googleAnalyticsId, {
        anonymize_ip:true,
        allow_google_signals:false,
        allow_ad_personalization_signals:false
      });
    }
    if (config.cloudflareBeaconToken) {
      const script = document.createElement('script');
      script.defer = true;
      script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
      script.dataset.cfBeacon = JSON.stringify({token:config.cloudflareBeaconToken});
      document.body.appendChild(script);
    }
  }

  function disableAnalytics() {
    if (config.googleAnalyticsId) window[`ga-disable-${config.googleAnalyticsId}`] = true;
    deleteAnalyticsCookies();
  }

  const consentBanner = qs('#consentBanner');
  const privacyModal = qs('#privacyModal');
  const consentToggle = qs('#analyticsConsentToggle');
  let lastFocusedElement = null;

  function openPrivacyModal() {
    if (!privacyModal) return;
    lastFocusedElement = document.activeElement;
    const choice = safeStorage.get(consentKey);
    if (consentToggle) consentToggle.checked = choice === 'accepted';
    privacyModal.hidden = false;
    document.body.style.overflow = 'hidden';
    qs('#closePrivacyModal')?.focus();
  }

  function closePrivacyModal() {
    if (!privacyModal) return;
    privacyModal.hidden = true;
    document.body.style.overflow = '';
    lastFocusedElement?.focus?.();
  }

  function saveConsent(choice, reloadIfNeeded = false) {
    const previous = safeStorage.get(consentKey);
    safeStorage.set(consentKey, choice);
    if (consentBanner) consentBanner.hidden = true;
    closePrivacyModal();
    if (choice === 'accepted') loadAnalytics();
    else disableAnalytics();
    if (reloadIfNeeded && previous && previous !== choice && analyticsLoaded) location.reload();
  }

  if (analyticsConfigured) {
    const savedConsent = safeStorage.get(consentKey);
    if (savedConsent === 'accepted') loadAnalytics();
    else if (savedConsent === 'rejected') disableAnalytics();
    else if (consentBanner) consentBanner.hidden = false;
  } else if (consentBanner) {
    consentBanner.hidden = true;
  }

  qs('#acceptAnalytics')?.addEventListener('click', () => saveConsent('accepted'));
  qs('#rejectAnalytics')?.addEventListener('click', () => saveConsent('rejected'));
  qs('#managePrivacy')?.addEventListener('click', openPrivacyModal);
  qs('#privacySettingsButton')?.addEventListener('click', openPrivacyModal);
  qs('#closePrivacyModal')?.addEventListener('click', closePrivacyModal);
  qs('#rejectAllModal')?.addEventListener('click', () => saveConsent('rejected', true));
  qs('#savePrivacyChoices')?.addEventListener('click', () => saveConsent(consentToggle?.checked ? 'accepted' : 'rejected', true));
  privacyModal?.addEventListener('click', event => { if (event.target === privacyModal) closePrivacyModal(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && privacyModal && !privacyModal.hidden) closePrivacyModal(); });

  qsa('[data-track]').forEach(link => link.addEventListener('click', () => {
    if (typeof window.gtag === 'function') gtag('event', 'portfolio_click', {target:link.dataset.track});
  }));


  // Professional document and credential use acknowledgement.
  const documentPolicyModal = qs('#documentPolicyModal');
  const documentPolicyTitle = qs('#documentPolicyTarget');
  const documentPolicyAgree = qs('#documentPolicyAgree');
  const documentPolicyOpen = qs('#documentPolicyOpen');
  const documentPolicyCancel = qs('#documentPolicyCancel');
  const documentPolicyClose = qs('#documentPolicyClose');
  let pendingDocumentUrl = '';
  let pendingDocumentName = '';
  let documentPolicyTrigger = null;

  const closeDocumentPolicy = () => {
    if (!documentPolicyModal) return;
    documentPolicyModal.hidden = true;
    document.body.classList.remove('modal-open');
    pendingDocumentUrl = '';
    pendingDocumentName = '';
    documentPolicyAgree && (documentPolicyAgree.checked = false);
    documentPolicyOpen && (documentPolicyOpen.disabled = true);
    documentPolicyTrigger?.focus?.();
  };

  const openProtectedDocument = (url, name, trigger) => {
    if (!url) return;
    let policyAccepted = false;
    try { policyAccepted = window.sessionStorage?.getItem('ht-professional-document-policy') === 'accepted'; } catch (_) {}
    if (policyAccepted) {
      window.open(url, '_blank', 'noopener');
      return;
    }
    pendingDocumentUrl = url;
    pendingDocumentName = name || '';
    documentPolicyTrigger = trigger || null;
    if (documentPolicyTitle) documentPolicyTitle.textContent = pendingDocumentName;
    if (documentPolicyAgree) documentPolicyAgree.checked = false;
    if (documentPolicyOpen) documentPolicyOpen.disabled = true;
    if (documentPolicyModal) {
      documentPolicyModal.hidden = false;
      document.body.classList.add('modal-open');
      setTimeout(() => documentPolicyAgree?.focus(), 20);
    } else {
      window.open(url, '_blank', 'noopener');
    }
  };

  document.addEventListener('click', event => {
    const link = event.target.closest?.('[data-doc-url]');
    if (!link) return;
    event.preventDefault();
    openProtectedDocument(link.dataset.docUrl, link.dataset.docTitle || link.textContent.trim(), link);
  });

  documentPolicyAgree?.addEventListener('change', () => {
    if (documentPolicyOpen) documentPolicyOpen.disabled = !documentPolicyAgree.checked;
  });
  documentPolicyOpen?.addEventListener('click', () => {
    if (!documentPolicyAgree?.checked || !pendingDocumentUrl) return;
    try { window.sessionStorage?.setItem('ht-professional-document-policy', 'accepted'); } catch (_) {}
    const url = pendingDocumentUrl;
    closeDocumentPolicy();
    window.open(url, '_blank', 'noopener');
  });
  documentPolicyCancel?.addEventListener('click', closeDocumentPolicy);
  documentPolicyClose?.addEventListener('click', closeDocumentPolicy);
  documentPolicyModal?.addEventListener('click', event => { if (event.target === documentPolicyModal) closeDocumentPolicy(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && documentPolicyModal && !documentPolicyModal.hidden) closeDocumentPolicy();
  });

  let installPrompt;
  const installButton = qs('#installButton');
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); installPrompt = event;
    if (installButton) installButton.hidden = false;
  });
  installButton?.addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    installButton.hidden = true;
  });


  const goHome = event => {
    event?.preventDefault?.();
    nav?.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
    const htmlStyle = document.documentElement.style;
    const previousScrollBehavior = htmlStyle.scrollBehavior;
    htmlStyle.scrollBehavior = 'auto';
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo({top:0, left:0, behavior:'auto'});
    requestAnimationFrame(() => { htmlStyle.scrollBehavior = previousScrollBehavior; });
    try {
      if (history.replaceState && location.protocol !== 'about:') {
        history.replaceState(null, '', location.pathname + location.search);
      }
    } catch {}
  };
  qsa('[data-home], a[href="#home"], a[href="#top"]').forEach(link => {
    link.addEventListener('click', goHome);
  });

  const floatingHome = qs('#floatingHome');
  const updateFloatingHome = () => {
    if (!floatingHome) return;
    floatingHome.classList.toggle('visible', window.scrollY > 560);
  };
  window.addEventListener('scroll', updateFloatingHome, {passive:true});
  updateFloatingHome();


  function initGlobalOrbit() {
    const stage = qs('.globe-stage-global');
    if (!stage || stage.dataset.orbitReady === 'true') return;

    stage.dataset.orbitReady = 'true';
    stage.classList.add('orbit-active');

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const layers = [
      {
        selector: '.global-social-orbit .orbit-logo',
        radiusX: 0.475,
        radiusY: 0.405,
        period: 42,
        direction: 1,
        phase: -Math.PI / 2,
        scaleMin: 0.88,
        scaleMax: 1.08,
        opacityMin: 0.72,
        zBase: 36
      },
      {
        selector: '.ai-tools-orbit .ai-tool',
        radiusX: 0.385,
        radiusY: 0.325,
        period: 58,
        direction: -1,
        phase: -Math.PI / 2 + 0.36,
        scaleMin: 0.88,
        scaleMax: 1.06,
        opacityMin: 0.74,
        zBase: 30
      },
      {
        selector: '.geo-orbit .geo-node',
        radiusX: 0.295,
        radiusY: 0.245,
        period: 76,
        direction: 1,
        phase: -Math.PI / 2 + 0.18,
        scaleMin: 0.90,
        scaleMax: 1.04,
        opacityMin: 0.78,
        zBase: 24
      }
    ].map(layer => ({...layer, items:qsa(layer.selector, stage)})).filter(layer => layer.items.length);

    if (!layers.length) return;

    let animationFrame = 0;
    let startedAt = performance.now();
    let pausedAt = 0;
    let pausedDuration = 0;
    let paused = false;
    let lastPaint = 0;

    const setPaused = value => {
      if (reducedMotion.matches || paused === value) return;
      const now = performance.now();
      if (value) {
        pausedAt = now;
        paused = true;
        stage.classList.add('orbit-paused');
      } else {
        pausedDuration += now - pausedAt;
        paused = false;
        stage.classList.remove('orbit-paused');
      }
    };

    const layout = now => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const compactMultiplier = rect.width < 500 ? 1.18 : 1;
      const effectiveNow = paused ? pausedAt : now;
      const compactStatic = rect.width < 500;
      const elapsed = (reducedMotion.matches || compactStatic) ? 0 : Math.max(0, effectiveNow - startedAt - pausedDuration) / 1000;
      const centreX = rect.width / 2;
      const centreY = rect.height / 2;

      layers.forEach(layer => {
        const count = layer.items.length;
        const angularSpeed = (Math.PI * 2) / (layer.period * compactMultiplier);

        layer.items.forEach((item, index) => {
          const baseAngle = layer.phase + (Math.PI * 2 * index / count);
          const angle = baseAngle + layer.direction * angularSpeed * elapsed;
          const itemWidth = item.offsetWidth || 40;
          const itemHeight = item.offsetHeight || 40;
          const x = centreX + Math.cos(angle) * rect.width * layer.radiusX - itemWidth / 2;
          const y = centreY + Math.sin(angle) * rect.height * layer.radiusY - itemHeight / 2;
          const depth = (Math.sin(angle) + 1) / 2;
          // Whole-pixel translation keeps icons and small labels visually sharp.
          // Depth is expressed through stacking only; scale/opacity modulation caused blur.
          item.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
          item.style.opacity = '1';
          item.style.zIndex = String(layer.zBase + Math.round(depth * 24));
        });
      });
    };

    const render = now => {
      // Approximately 30 fps is visually smooth here and keeps mobile CPU use low.
      if (!document.hidden && (reducedMotion.matches || paused || now - lastPaint >= (window.innerWidth < 700 ? 55 : 32))) {
        layout(now);
        lastPaint = now;
      }
      animationFrame = requestAnimationFrame(render);
    };

    stage.addEventListener('pointerenter', () => setPaused(true));
    stage.addEventListener('pointerleave', () => setPaused(false));
    stage.addEventListener('focusin', () => setPaused(true));
    stage.addEventListener('focusout', () => {
      requestAnimationFrame(() => {
        if (!stage.contains(document.activeElement)) setPaused(false);
      });
    });

    const resetMotion = () => {
      startedAt = performance.now();
      pausedAt = 0;
      pausedDuration = 0;
      paused = false;
      stage.classList.toggle('orbit-reduced-motion', reducedMotion.matches);
      layout(startedAt);
    };

    if (typeof reducedMotion.addEventListener === 'function') reducedMotion.addEventListener('change', resetMotion);
    else if (typeof reducedMotion.addListener === 'function') reducedMotion.addListener(resetMotion);

    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(() => layout(performance.now()));
      observer.observe(stage);
    } else {
      window.addEventListener('resize', () => layout(performance.now()), {passive:true});
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        const now = performance.now();
        if (paused) pausedAt = now;
        layout(now);
      }
    });

    window.addEventListener('pagehide', () => cancelAnimationFrame(animationFrame), {once:true});
    resetMotion();
    animationFrame = requestAnimationFrame(render);
  }

  const globalStage = qs('.globe-stage-global');
  if (globalStage) {
    globalStage.classList.remove('orbit-active', 'orbit-paused', 'orbit-reduced-motion');
    globalStage.classList.add('orbit-static');
    qsa('.geo-node, .orbit-logo, .ai-tool', globalStage).forEach(item => {
      item.style.removeProperty('transform');
      item.style.removeProperty('opacity');
      item.style.removeProperty('z-index');
    });
  }

  const year = qs('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
