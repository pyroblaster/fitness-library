// Disclosure navigation for the static SPA. The route remains owned by app.js.
const navigation=(()=>{
  const narrow=matchMedia('(max-width: 1000px)');
  let open='',mobileOpen=false,searchOpen=false;
  const ui=key=>t('navigationUi')[key];
  const link=(hash,label,kind='')=>`<a href="${hash}" ${kind}>${safe(label)} ${icon('arrow')}</a>`;
  const column=(title,links)=>`<section class="mega-column"><h3>${safe(title)}</h3>${links.join('')}</section>`;
  function contents(){
    return {
      anatomy:[
        column(ui('anatomy'),[link('#groups/muscles',ui('muscleGroups')),link('#groups/atlas',ui('atlas')),link('#groups/functional/regions',functionalAtlas.label('Functional atlas')),link('#groups/explorer',functionalAtlas.label('Movement Explorer')),link('#groups/tendons',ui('tendons'))]),
        column(ui('related'),[link('#breathing',t('respirationTitle')),link('#pain',t('pain'))])
      ],
      exercises:[
        column(t('browseExercises'),Object.keys(exerciseSections).filter(id=>data.length?menuCounts.sections[id]:id!=='other').map(id=>
          link(browseHash(id),t('exerciseSections')[id],'data-browse'))),
        column(ui('trainingCategories'),categoryMenuIds().map(id=>
          link(categoryHash(id),t('categoriesMap')[id]))),
        `<div class="mega-library-all">${link('#library',t('allExercises'),'data-browse')+link('#compare',science.title('compare'))}</div>`
      ],
      sports:[column(ui('sports'),[
        ...Object.keys(sportSections).filter(id=>!data.length||sportsCounts.sections[id]).map(id=>link(sportHash(id),t('sportNames')[id])),
        link(sportHash(),t('allSports'))
      ])],
      guides:[column(ui('guides'),[link('#evidence',science.title('evidence')),link('#knowledge',science.title('knowledge')),link('#breathing',t('respirationTitle')),link('#pain',t('pain')),link('#about',t('about'))])],
      planner:[column(ui('planner'),[link('#planner',ui('create')),link('#planner/import',ui('import')),link('#planner/share',ui('share')),link('#weekly',science.title('weekly')),link('#workout',science.title('workout')),link('#history',science.title('history'))])]
    };
  }
  function render(){
    const panels=contents();
    $('#primaryNav').innerHTML=Object.entries(panels).map(([id,columns])=>`
      <div class="top-nav-item">
        <button data-nav-menu="${id}" aria-controls="mega-${id}" aria-expanded="false">${ui(id)} ${icon('chevron')}</button>
        <div class="mega-panel mega-${id}" id="mega-${id}" hidden>${columns.join('')}</div>
      </div>`).join('');
    paint();sync();themeLabel();
  }
  function sync(){
    $('#globalQuery').placeholder=page==='home'?t('journalSearch'):t('search');
    const group=active==='groups'?'anatomy':active==='sports'?'sports':(page==='library'||active==='compare')?'exercises':
      ['pain','breathing','evidence','knowledge'].includes(active)?'guides':['planner','weekly','workout','history'].includes(active)?'planner':'';
    all('[data-nav-menu]').forEach(button=>{
      const current=button.dataset.navMenu===group;
      button.classList.toggle('nav-current',current);
      if(current)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current');
    });
    if(page==='home')$('.brand').setAttribute('aria-current','page');else $('.brand').removeAttribute('aria-current');
    all('#primaryNav a').forEach(a=>{
      const current=a.hash===location.hash||a.hash==='#library'&&active==='library'&&!browseSection||
        active==='sports'&&browseFamily&&a.hash===sportHash(browseSection);
      if(current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    });
  }
  function paint(){
    all('[data-nav-menu]').forEach(button=>{
      const expanded=button.dataset.navMenu===open;
      button.setAttribute('aria-expanded',expanded);
      $('#'+button.getAttribute('aria-controls')).hidden=!expanded;
    });
    $('#primaryNav').classList.toggle('mobile-open',mobileOpen);
    $('#menu').setAttribute('aria-expanded',mobileOpen);
    $('#find').setAttribute('aria-expanded',searchOpen);
    $('#globalSearchPanel').hidden=!searchOpen;
  }
  function close(restore=false){
    const trigger=searchOpen?$('#find'):open?$('[data-nav-menu="'+open+'"]'):$('#menu');
    const mobileWasOpen=narrow.matches&&mobileOpen;
    open='';mobileOpen=false;searchOpen=false;paint();
    if(restore)(mobileWasOpen?$('#menu'):trigger)?.focus({preventScroll:true});
  }
  function openSearch(){
    close();
    searchOpen=true;paint();
    $('#globalQuery').focus({preventScroll:true});
  }
  function themeLabel(){
    const dark=document.documentElement.dataset.theme!=='light';
    $('#themeToggle').innerHTML=icon(dark?'sun':'moon');
    $('#themeToggle').setAttribute('aria-label',ui(dark?'light':'dark'));
    $('#themeToggle').title=ui(dark?'light':'dark');
    $('#themeToggle').setAttribute('aria-pressed',!dark);
    $('meta[name="theme-color"]').content=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  }
  function init(){
    $('#menu').onclick=()=>{
      const next=!mobileOpen;close();mobileOpen=next;paint();
      if(next)$('[data-nav-menu]')?.focus({preventScroll:true});
      else $('#menu').focus();
    };
    $('#primaryNav').onclick=event=>{
      const button=event.target.closest('[data-nav-menu]');
      if(!button)return;
      searchOpen=false;open=button.dataset.navMenu===open?'':button.dataset.navMenu;paint();
    };
    $('#primaryNav').onkeydown=event=>{
      const trigger=event.target.closest('[data-nav-menu]');
      if(trigger&&event.key==='ArrowDown'){
        event.preventDefault();open=trigger.dataset.navMenu;paint();
        $('#mega-'+open+' a')?.focus();
      }else if(trigger&&['ArrowLeft','ArrowRight'].includes(event.key)&&!narrow.matches){
        const buttons=[...all('[data-nav-menu]')],at=buttons.indexOf(trigger);
        const next=buttons[(at+(event.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length];
        event.preventDefault();
        if(open)open=next.dataset.navMenu;
        paint();next.focus();
      }
    };
    $('#find').onclick=()=>searchOpen?close(true):openSearch();
    $('#globalSearchForm').onsubmit=event=>{
      event.preventDefault();const value=$('#globalQuery').value.trim();close();globalSearch(value);
    };
    $('#themeToggle').onclick=()=>{
      const theme=document.documentElement.dataset.theme==='light'?'dark':'light';
      document.documentElement.dataset.theme=theme;
      try{localStorage.setItem('fitness.theme',theme);}catch{}
      themeLabel();
    };
    document.addEventListener('pointerdown',event=>{
      if((open||mobileOpen)&&!event.target.closest('#primaryNav,#menu'))close();
      if(searchOpen&&!event.target.closest('#globalSearchPanel,#find'))close();
    });
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&(open||mobileOpen||searchOpen)&&!document.querySelector('dialog[open]')){
        event.preventDefault();close(true);
      }
    });
    narrow.addEventListener('change',()=>close());
  }
  return {init,render,sync,close,openSearch,themeLabel};
})();
