(()=>{
  'use strict';

  const lang=(document.documentElement.lang||'en').slice(0,2);
  const copy={
    en:{button:'Ask AI Assistant',title:'Personal AI Assistant',sub:'Portfolio & Professional Support',inviteTitle:'Welcome to the portfolio',invite:'Explore professional experience, skills, projects and verified qualifications with the Personal AI Assistant.',start:'Start chat',later:'Maybe later',hello:'Hello! I’m the Personal AI Assistant. I can help you explore this portfolio, including professional experience, skills, projects and qualifications. What would you like to discover?',placeholder:'Ask about this portfolio…',unknown:'I can help with experience, skills, projects, qualifications, recruitment support or direct contact. Please choose an option below.',close:'Close',send:'Send',options:['Explore Experience','View Skills & Projects','Check Qualifications','Recruitment Support','Contact'],answers:['This portfolio presents international recruitment and talent-acquisition experience across candidate sourcing, assessment, engagement and cross-border support.','You can explore recruitment, communication, digital marketing and AI-supported workflow skills, together with selected professional projects.','The portfolio contains verified credentials plus CV and cover-letter documents. I can take you to the relevant section.','Support covers employers, candidates and collaborators. For personal or case-specific guidance, please contact the portfolio owner directly.','Choose a direct contact option below.'],contact:['WhatsApp','LinkedIn','Email']},
    pl:{button:'Zapytaj asystenta AI',title:'Osobisty Asystent AI',sub:'Portfolio i wsparcie zawodowe',inviteTitle:'Witamy w portfolio',invite:'Poznaj doświadczenie zawodowe, umiejętności, projekty i zweryfikowane kwalifikacje z pomocą Asystenta AI.',start:'Rozpocznij rozmowę',later:'Może później',hello:'Cześć! Jestem Osobistym Asystentem AI. Pomogę Ci poznać doświadczenie zawodowe, umiejętności, projekty i kwalifikacje przedstawione w tym portfolio. Co chcesz zobaczyć?',placeholder:'Zapytaj o portfolio…',unknown:'Mogę pomóc w zakresie doświadczenia, umiejętności, projektów, kwalifikacji, wsparcia rekrutacyjnego lub kontaktu. Wybierz opcję poniżej.',close:'Zamknij',send:'Wyślij',options:['Poznaj doświadczenie','Umiejętności i projekty','Sprawdź kwalifikacje','Wsparcie rekrutacyjne','Kontakt'],answers:['Portfolio przedstawia międzynarodowe doświadczenie w rekrutacji i talent acquisition: sourcing, ocenę, komunikację z kandydatami i wsparcie procesów transgranicznych.','Poznaj umiejętności rekrutacyjne, komunikacyjne, marketingowe i procesy wspierane przez AI, a także wybrane projekty zawodowe.','Portfolio zawiera zweryfikowane certyfikaty, CV i list motywacyjny. Mogę otworzyć odpowiednią sekcję.','Wsparcie jest dostępne dla pracodawców, kandydatów i partnerów. W sprawach indywidualnych skontaktuj się bezpośrednio z właścicielem portfolio.','Wybierz bezpośredni kanał kontaktu.'],contact:['WhatsApp','LinkedIn','E-mail']},
    ru:{button:'Спросить AI-ассистента',title:'Персональный AI-ассистент',sub:'Портфолио и профессиональная поддержка',inviteTitle:'Добро пожаловать в портфолио',invite:'Изучите профессиональный опыт, навыки, проекты и подтверждённые квалификации с помощью AI-ассистента.',start:'Начать чат',later:'Может позже',hello:'Здравствуйте! Я — Персональный AI-ассистент. Я помогу изучить опыт, навыки, проекты и квалификации, представленные в этом портфолио. Что вас интересует?',placeholder:'Спросите о портфолио…',unknown:'Я могу рассказать об опыте, навыках, проектах, квалификациях, рекрутинговой поддержке или прямом контакте. Выберите вариант ниже.',close:'Закрыть',send:'Отправить',options:['Изучить опыт','Навыки и проекты','Проверить квалификации','Поддержка в рекрутинге','Контакты'],answers:['Портфолио представляет международный опыт в рекрутинге и подборе талантов: поиск, оценку, коммуникацию с кандидатами и поддержку трансграничных процессов.','Здесь представлены навыки рекрутинга, коммуникации, цифрового маркетинга и процессов с поддержкой AI, а также избранные профессиональные проекты.','Портфолио содержит подтверждённые сертификаты, CV и сопроводительные письма. Я могу открыть нужный раздел.','Поддержка доступна работодателям, кандидатам и партнёрам. По индивидуальным вопросам свяжитесь напрямую с владельцем портфолио.','Выберите удобный канал прямой связи.'],contact:['WhatsApp','LinkedIn','E-mail']}
  };
  const t=copy[lang]||copy.en;
  const root=document.createElement('div');
  root.className='pai-root';
  root.innerHTML=`
    <div class="pai-invite" hidden>
      <button class="pai-invite-close" type="button" aria-label="${t.close}">×</button>
      <strong>${t.inviteTitle}</strong><p>${t.invite}</p>
      <div class="pai-invite-actions"><button class="pai-action primary" type="button">${t.start}</button><button class="pai-action pai-later" type="button">${t.later}</button></div>
    </div>
    <section class="pai-panel" id="paiPanel" hidden role="dialog" aria-modal="true" aria-label="${t.title}">
      <header class="pai-header"><span class="pai-avatar">AI</span><span class="pai-heading"><strong>${t.title}</strong><small>${t.sub}</small></span><button class="pai-close" type="button" aria-label="${t.close}">×</button></header>
      <div class="pai-messages" aria-live="polite"></div>
      <form class="pai-footer"><input aria-label="${t.placeholder}" placeholder="${t.placeholder}" autocomplete="off"><button class="pai-send" type="submit" aria-label="${t.send}">➜</button></form>
    </section>
    <button class="pai-launcher" type="button" aria-label="${t.button}" aria-controls="paiPanel" aria-expanded="false"><span class="pai-launcher-icon">AI</span><span class="pai-launcher-label">${t.button}</span></button>`;
  document.body.append(root);
  root.classList.add('pai-compact');

  const panel=root.querySelector('.pai-panel');
  const invite=root.querySelector('.pai-invite');
  const messages=root.querySelector('.pai-messages');
  const input=root.querySelector('input');
  const launcher=root.querySelector('.pai-launcher');
  let lastFocus=null;
  let inviteTimer;

  const add=(text,user=false)=>{
    const el=document.createElement('div');
    el.className='pai-message'+(user?' user':'');
    el.textContent=text;
    messages.append(el);
    messages.scrollTop=messages.scrollHeight;
  };
  const go=id=>{
    const el=document.querySelector(id);
    if(!el)return;
    close(false);
    setTimeout(()=>el.scrollIntoView({behavior:'smooth',block:'start'}),120);
  };
  const links=()=>{
    const box=document.createElement('div');
    box.className='pai-options';
    [
      ['https://wa.me/48696741450',t.contact[0]],
      ['https://www.linkedin.com/in/harispaththuwa-tennege-priyantha/',t.contact[1]],
      ['mailto:priyanthafly@gmail.com',t.contact[2]]
    ].forEach(([href,label])=>{
      const a=document.createElement('a');
      a.className='pai-option';
      a.href=href;
      if(href.startsWith('http')){a.target='_blank';a.rel='noopener noreferrer';}
      a.textContent=label;
      box.append(a);
    });
    messages.append(box);
  };
  const options=()=>{
    const box=document.createElement('div');
    box.className='pai-options';
    t.options.forEach((label,i)=>{
      const b=document.createElement('button');
      b.type='button';
      b.className='pai-option';
      b.textContent=label;
      b.addEventListener('click',()=>respond(i,label,true));
      box.append(b);
    });
    messages.append(box);
  };
  function respond(i,label,echo){
    if(echo)add(label,true);
    setTimeout(()=>{
      add(t.answers[i]);
      if(i===0)go('#journey');
      else if(i===1)go('#skills');
      else if(i===2)go('#credentials');
      else if(i===3)go('#projects');
      else if(i===4)links();
      if(i!==4) options();
    },180);
  }
  function hideInvite(){
    invite.hidden=true;
    if(inviteTimer)clearTimeout(inviteTimer);
  }
  function open(){
    hideInvite();
    lastFocus=document.activeElement;
    panel.hidden=false;
    root.classList.add('pai-open');
    root.classList.remove('pai-compact');
    launcher.setAttribute('aria-expanded','true');
    document.body.classList.add('pai-modal-open');
    if(!messages.children.length){add(t.hello);options();}
    setTimeout(()=>input.focus(),80);
  }
  function close(restoreFocus=true){
    panel.hidden=true;
    root.classList.remove('pai-open');
    launcher.setAttribute('aria-expanded','false');
    document.body.classList.remove('pai-modal-open');
    if(restoreFocus)lastFocus?.focus?.();
  }
  const dismiss=()=>{
    hideInvite();
    try{localStorage.setItem('pai-invite-dismissed','1');}catch(_){ }
  };

  launcher.addEventListener('click',open);
  root.querySelector('.pai-action.primary').addEventListener('click',open);
  root.querySelector('.pai-close').addEventListener('click',()=>close());
  root.querySelector('.pai-invite-close').addEventListener('click',dismiss);
  root.querySelector('.pai-later').addEventListener('click',dismiss);
  root.querySelector('form').addEventListener('submit',event=>{
    event.preventDefault();
    const q=input.value.trim();
    if(!q)return;
    add(q,true);
    input.value='';
    const s=q.toLowerCase();
    const i=/experience|doświadc|опыт/.test(s)?0:/skill|project|umiej|projekt|навык|проект/.test(s)?1:/cert|qualif|cv|credential|kwalif|сертифик|квалиф/.test(s)?2:/recruit|job|candidate|praca|rekrut|работ|рекрут/.test(s)?3:/contact|whatsapp|email|kontakt|контакт/.test(s)?4:-1;
    setTimeout(()=>{
      if(i<0){add(t.unknown);options();}
      else respond(i,t.options[i],false);
    },180);
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!panel.hidden)close();
  });

  // Keep the assistant available without an automatic pop-up that covers portfolio content.
  invite.hidden=true;
})();
