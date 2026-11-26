
/* ===== FFX TopUp local configuration bootstrap ===== */
(function(){
  var c=window.FFX_CONFIG||{};
  if(c.websiteName){document.title=c.websiteName;document.querySelectorAll('[data-site-name]').forEach(function(n){n.textContent=c.websiteName;});}
  var map={'telegram-channel':c.telegramChannel,'telegram-group':c.telegramGroup,'youtube-channel':c.youtubeChannel};
  Object.keys(map).forEach(function(k){document.querySelectorAll('[data-link="'+k+'"]').forEach(function(a){if(map[k]){a.href=map[k];a.target='_blank';a.rel='noopener noreferrer';}});});
})();


// ==========================================
// 1. DYNAMIC ACCOUNT LINKS SYNCHRONIZATION
// ==========================================
function syncAccountLinks() {
  var siteName = (typeof website_name !== 'undefined' ? website_name : '').trim();
  if (!siteName) siteName = 'Nickname';

  // 1. Dynamic website name in document title and branding
  document.title = siteName;
  document.querySelectorAll('[data-site-name]').forEach(function(el) {
    el.textContent = siteName;
  });
  document.querySelectorAll('[data-site-logo]').forEach(function(el) {
    el.alt = siteName;
  });

  var tgCh = (typeof telegram_channel_link !== 'undefined' ? telegram_channel_link : (window.ACCOUNT_CONFIG && window.ACCOUNT_CONFIG.telegramChannel) || '').trim();
  var tgGrp = (typeof telegram_group_link !== 'undefined' ? telegram_group_link : (window.ACCOUNT_CONFIG && window.ACCOUNT_CONFIG.telegramGroup) || '').trim();
  var ytCh = (typeof youtube_channel_link !== 'undefined' ? youtube_channel_link : (window.ACCOUNT_CONFIG && window.ACCOUNT_CONFIG.youtubeChannel) || '').trim();

  function sanitize(url, placeholder) {
    if (!url || url === placeholder || url === '#' || (url.indexOf(' ') !== -1 && !url.startsWith('http'))) {
      return '';
    }
    if (!/^https?:\/\//i.test(url)) {
      return 'https://' + url;
    }
    return url;
  }

  var validTgCh = sanitize(tgCh, 'telegram channel link');
  var validTgGrp = sanitize(tgGrp, 'telegram group link');
  var validYtCh = sanitize(ytCh, 'YouTube channel link');

  function bindLinks(selector, url) {
    document.querySelectorAll(selector).forEach(function(el) {
      if (url) {
        el.href = url;
        el.target = '_blank';
        el.rel = 'noopener noreferrer';
      } else {
        el.href = '#';
        el.removeAttribute('target');
      }
    });
  }

  bindLinks('[data-link="telegram-channel"]', validTgCh);
  bindLinks('[data-link="telegram-group"]', validTgGrp);
  bindLinks('[data-link="youtube-channel"]', validYtCh);

  // নোটিফিকেশন পপআপের লেখা (account.js এর notification_text)
  var note = (typeof notification_text !== 'undefined' ? notification_text : (window.notification_text || '')).toString();
  note = note.replace(/\\n/g, '\n').trim();
  var popEl = document.getElementById('popText');
  if (popEl && note) {
    popEl.textContent = '';
    note.split(/\r?\n/).forEach(function(line, i){
      if (i) popEl.appendChild(document.createElement('br'));
      popEl.appendChild(document.createTextNode(line));
    });
  }
}

syncAccountLinks();
document.addEventListener('DOMContentLoaded', syncAccountLinks);

// Instant Live Fetch with strict no-cache headers to bypass browser and CDN cache
function fetchFreshAccountConfig() {
  if (window.location.protocol.indexOf('http') !== 0) return;
  var buster = Date.now() + '_' + Math.floor(Math.random() * 1000000);
  var url = 'account.js?v=' + buster + '&_t=' + Math.random();
  fetch(url, {
    method: 'GET',
    cache: 'no-store',
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    }
  }).then(function(res){
    if (!res.ok) return '';
    return res.text();
  }).then(function(txt){
    if (!txt) return;

    // 1. Try direct evaluation
    var parsed = false;
    try {
      var runner = new Function(txt + '\n;return {' +
        'website_name: (typeof website_name !== "undefined" ? website_name : null),' +
        'telegram_channel_link: (typeof telegram_channel_link !== "undefined" ? telegram_channel_link : null),' +
        'telegram_group_link: (typeof telegram_group_link !== "undefined" ? telegram_group_link : null),' +
        'youtube_channel_link: (typeof youtube_channel_link !== "undefined" ? youtube_channel_link : null),' +
        'notification_text: (typeof notification_text !== "undefined" ? notification_text : null)' +
      '};');
      var cfg = runner();
      if (cfg) {
        if (cfg.website_name !== null) window.website_name = cfg.website_name;
        if (cfg.telegram_channel_link !== null) window.telegram_channel_link = cfg.telegram_channel_link;
        if (cfg.telegram_group_link !== null) window.telegram_group_link = cfg.telegram_group_link;
        if (cfg.youtube_channel_link !== null) window.youtube_channel_link = cfg.youtube_channel_link;
        if (cfg.notification_text !== null) window.notification_text = cfg.notification_text;
        parsed = true;
      }
    } catch(e) {}

    // 2. Fallback regex extraction (supports double quotes, single quotes, and backticks without needing semicolons)
    if (!parsed) {
      var extractProp = function(prop) {
        var re = new RegExp(prop + '\\s*=\\s*([`"\'])([\\s\\S]*?)\\1', 'i');
        var m = txt.match(re);
        return m ? m[2].trim() : null;
      };
      var name = extractProp('website_name');
      var tgCh = extractProp('telegram_channel_link');
      var tgGrp = extractProp('telegram_group_link');
      var ytCh = extractProp('youtube_channel_link');
      var note = extractProp('notification_text');

      if (name !== null) window.website_name = name;
      if (tgCh !== null) window.telegram_channel_link = tgCh;
      if (tgGrp !== null) window.telegram_group_link = tgGrp;
      if (ytCh !== null) window.youtube_channel_link = ytCh;
      if (note !== null) window.notification_text = note;
    }

    if (typeof syncAccountLinks === 'function') syncAccountLinks();
  }).catch(function(err){
    console.warn('Account config live fetch notice:', err);
  });
}

fetchFreshAccountConfig();
document.addEventListener('DOMContentLoaded', function(){
  if (typeof syncAccountLinks === 'function') syncAccountLinks();
  fetchFreshAccountConfig();
});
window.addEventListener('load', function(){
  if (typeof syncAccountLinks === 'function') syncAccountLinks();
});

// Render-এ ডিপ্লয় হওয়ার সাথে সাথে যাতে ভিজিটরদের পেজ রিফ্রেশ না করলেও আপডেট হয়ে যায় (প্রতি ১৫ সেকেন্ডে চেক করবে)
setInterval(fetchFreshAccountConfig, 15000);

// ==========================================
// ==========================================
// 2. ULTRA-SMOOTH 4-SECOND HERO SLIDER
// ==========================================
(function initSmoothSlider(){
  var track = document.getElementById('track');
  var hero = document.getElementById('heroSlider');
  var dots = [].slice.call(document.querySelectorAll('#dots i'));
  if (!track || !hero || !dots.length) return;

  var originalSlides = [].slice.call(track.children);
  var realCount = originalSlides.length;
  if (realCount < 2) return;

  // Clone first slide to end and last slide to start
  var firstClone = originalSlides[0].cloneNode(true);
  var lastClone = originalSlides[realCount - 1].cloneNode(true);
  track.appendChild(firstClone);
  track.insertBefore(lastClone, track.firstChild);

  // DOM: [Clone3, Slide1, Slide2, Slide3, Clone1]
  var currentIndex = 1;
  var isAnimating = false;
  var autoTimer = null;
  var wrapTimer = null;
  var autoDelay = 4000; // Exactly 4 seconds
  var animDuration = 520; // 0.52s silky smooth transition
  var animEase = 'cubic-bezier(0.25, 1, 0.5, 1)'; // Smooth natural deceleration (zero lag)

  var slideWidth = hero.offsetWidth || hero.getBoundingClientRect().width || 1;
  function updateSlideWidth() {
    slideWidth = hero.offsetWidth || hero.getBoundingClientRect().width || 1;
  }

  function setPosition(index, animated) {
    if (animated) {
      track.style.transition = 'transform ' + (animDuration / 1000) + 's ' + animEase;
    } else {
      track.style.transition = 'none';
    }
    track.style.transform = 'translate3d(-' + (index * slideWidth) + 'px, 0, 0)';
    if (!animated) {
      void track.offsetWidth; // Force synchronous reflow so browser commits silently with zero hitch
    }
    currentIndex = index;
    updateDots();
  }

  function updateDots() {
    var activeDot = 0;
    if (currentIndex === 0) {
      activeDot = realCount - 1;
    } else if (currentIndex === realCount + 1) {
      activeDot = 0;
    } else {
      activeDot = currentIndex - 1;
    }
    dots.forEach(function(dot, idx){
      dot.classList.toggle('on', idx === activeDot);
    });
  }

  function handleWrap() {
    if (wrapTimer) {
      clearTimeout(wrapTimer);
      wrapTimer = null;
    }
    if (currentIndex === realCount + 1) {
      // Slid forward into Clone1 -> jump silently to real Slide1 (index 1)
      setPosition(1, false);
    } else if (currentIndex === 0) {
      // Slid backward into Clone3 -> jump silently to real Slide3 (index realCount)
      setPosition(realCount, false);
    }
    isAnimating = false;
  }

  track.addEventListener('transitionend', function(e){
    if (e.target !== track || e.propertyName !== 'transform') return;
    handleWrap();
  });

  function startAnimation(newIndex) {
    if (isAnimating) return;
    isAnimating = true;
    updateSlideWidth();
    setPosition(newIndex, true);
    if (wrapTimer) clearTimeout(wrapTimer);
    wrapTimer = setTimeout(function(){
      if (isAnimating) handleWrap();
    }, animDuration + 40);
  }

  function nextSlide() {
    startAnimation(currentIndex + 1);
  }

  function prevSlide() {
    startAnimation(currentIndex - 1);
  }

  function goToSlide(slideIdx) {
    if (isAnimating) return;
    startAnimation(slideIdx + 1);
    resetAutoPlay();
  }

  // Click on dots
  dots.forEach(function(dot, k){
    dot.addEventListener('click', function(e){
      e.stopPropagation();
      goToSlide(k);
    });
  });

  // Autoplay (every 4 seconds)
  function startAutoPlay() {
    stopAutoPlay();
    autoTimer = setInterval(function(){
      if (!isDragging) {
        nextSlide();
      }
    }, autoDelay);
  }

  function stopAutoPlay() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  function resetAutoPlay() {
    stopAutoPlay();
    startAutoPlay();
  }

  // Responsive resize adjustment
  window.addEventListener('resize', function(){
    updateSlideWidth();
    setPosition(currentIndex, false);
  });

  // Tab visibility: pause on background, resume on active
  document.addEventListener('visibilitychange', function(){
    if (document.hidden) {
      stopAutoPlay();
    } else {
      resetAutoPlay();
    }
  });

  // Touch and Mouse Swipe / Drag
  var startX = 0, currentX = 0, isDragging = false, dragDelta = 0;
  var startTime = 0;

  function onDragStart(clientX) {
    if (isAnimating) return;
    isDragging = true;
    startX = clientX;
    currentX = clientX;
    dragDelta = 0;
    startTime = Date.now();
    updateSlideWidth();
    track.style.transition = 'none';
    stopAutoPlay();
  }

  var dragRafId = null;

  function onDragMove(clientX) {
    if (!isDragging) return;
    currentX = clientX;
    dragDelta = currentX - startX;
    if (!dragRafId) {
      dragRafId = requestAnimationFrame(function(){
        if (isDragging) {
          track.style.transform = 'translate3d(' + (-currentIndex * slideWidth + dragDelta) + 'px, 0, 0)';
        }
        dragRafId = null;
      });
    }
  }

  function onDragEnd() {
    if (!isDragging) return;
    isDragging = false;
    if (dragRafId) {
      cancelAnimationFrame(dragRafId);
      dragRafId = null;
    }
    var duration = Date.now() - startTime;
    var velocity = Math.abs(dragDelta) / (duration || 1);
    var isFlick = velocity > 0.3 && Math.abs(dragDelta) > 15;
    var threshold = Math.min(slideWidth * 0.15, 50);

    if (dragDelta < -threshold || (isFlick && dragDelta < 0)) {
      // Swiped left -> Next banner
      nextSlide();
    } else if (dragDelta > threshold || (isFlick && dragDelta > 0)) {
      // Swiped right -> Previous banner
      prevSlide();
    } else {
      // Snap back smoothly
      isAnimating = true;
      setPosition(currentIndex, true);
      setTimeout(function(){ isAnimating = false; }, animDuration + 40);
    }
    resetAutoPlay();
  }

  // Mouse drag support for PC
  hero.addEventListener('mousedown', function(e){
    if (e.target.closest('#dots')) return;
    e.preventDefault();
    onDragStart(e.clientX);
  });

  window.addEventListener('mousemove', function(e){
    if (isDragging) {
      e.preventDefault();
      onDragMove(e.clientX);
    }
  });

  window.addEventListener('mouseup', function(e){
    if (isDragging) onDragEnd();
  });

  // Touch swipe support for Mobile / Tablets
  hero.addEventListener('touchstart', function(e){
    if (e.target.closest('#dots')) return;
    if (e.touches && e.touches.length === 1) {
      onDragStart(e.touches[0].clientX);
    }
  }, { passive: true });

  hero.addEventListener('touchmove', function(e){
    if (isDragging && e.touches && e.touches.length === 1) {
      onDragMove(e.touches[0].clientX);
    }
  }, { passive: true });

  hero.addEventListener('touchend', function(e){
    if (isDragging) onDragEnd();
  });

  hero.addEventListener('touchcancel', function(e){
    if (isDragging) onDragEnd();
  });

  // Initial render & launch autoplay
  updateSlideWidth();
  setPosition(1, false);
  startAutoPlay();
})();

// ==========================================
// 3. POPUP & FLOATING SUPPORT MENU
// ==========================================
(function(){
  var pop = document.getElementById('pop');
  function openP(){
    if (typeof window.syncAccountLinks === 'function') window.syncAccountLinks();
    pop.classList.add('show');
    document.body.style.overflow='hidden';
  }
  function closeP(){ pop.classList.remove('show'); document.body.style.overflow=''; }
  document.getElementById('pclose').onclick = closeP;
  pop.addEventListener('click', function(e){ if (e.target === pop) closeP(); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeP(); });
  setTimeout(openP, 500);

  document.getElementById('fb').onclick = function(){
    if (typeof window.syncAccountLinks === 'function') window.syncAccountLinks();
    document.getElementById('fab').classList.toggle('open');
  };
})();

// ==========================================
// 3b. ACCOUNT MENU (প্রোফাইল আইকনে ক্লিক করলে খোলে)
// ==========================================
(function(){
  // লগইন সিস্টেম যুক্ত করলে এখানে ইউজারের তথ্য বসান
  var USER = {
    loggedIn: false,          // লগইন থাকলে true
    name: '',                 // যেমন: 'MD EACIN 69'
    email: '',                // যেমন: 'eacin69x@gmail.com'
    avatar: ''                // প্রোফাইল ছবির লিংক (ফাঁকা থাকলে ডিফল্ট আইকন)
  };
  var LOGIN_URL = '#';
  var LOGOUT_URL = '#';

  var panel = document.getElementById('accPanel');
  var navLinks = [].slice.call(document.querySelectorAll('nav.nav a'));
  var navHome = navLinks[0], navAcc = navLinks[4];

  // ইউজার তথ্য বসানো
  (function render(){
    var n = USER.name ? USER.name.trim() : '';
    document.getElementById('accName').textContent = USER.loggedIn && n ? 'Hi, ' + n : 'Hi, Guest';
    document.getElementById('accMail').textContent = USER.loggedIn && USER.email ? USER.email : 'লগইন করে অর্ডার করুন';
    if (USER.avatar) {
      var box = document.getElementById('accAv');
      box.innerHTML = '';
      var im = document.createElement('img'); im.src = USER.avatar; im.alt = 'Profile';
      box.appendChild(im);
    }
    var lo = document.getElementById('accLo');
    lo.querySelector('span').textContent = USER.loggedIn ? 'Logout' : 'Login';
    lo.querySelector('use').setAttribute('href', USER.loggedIn ? '#a-power' : '#a-in');
    lo.onclick = function(){
      var u = USER.loggedIn ? LOGOUT_URL : LOGIN_URL;
      if (u && u !== '#') location.href = u;
    };
  })();

  function setNav(open){
    if (!navHome || !navAcc) return;
    navHome.classList.toggle('on', !open);
    navAcc.classList.toggle('on', open);
  }
  function openAcc(){
    panel.classList.add('show');
    panel.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    document.getElementById('fab').classList.remove('open');
    setNav(true);
  }
  function closeAcc(){
    panel.classList.remove('show');
    panel.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    setNav(false);
  }

  document.getElementById('avBtn').addEventListener('click', function(e){
    e.preventDefault();
    panel.classList.contains('show') ? closeAcc() : openAcc();
  });
  document.getElementById('accClose').onclick = closeAcc;
  panel.addEventListener('click', function(e){ if (e.target === panel) closeAcc(); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeAcc(); });

  // নিচের নেভিগেশন: Home চাপলে বন্ধ, My Account চাপলে খোলে
  if (navHome) navHome.addEventListener('click', function(e){ e.preventDefault(); closeAcc(); location.hash = ''; });
  if (navAcc) navAcc.addEventListener('click', function(e){ e.preventDefault(); openAcc(); });

  // মেনু আইটেমে ক্লিক: এখানে নিজের পেজের লিংক বসান
  var PAGES = { account:'#', orders:'#', codes:'#', transaction:'#', addmoney:'#' };
  document.querySelectorAll('.acc-it[data-go]').forEach(function(a){
    a.addEventListener('click', function(e){
      var go = a.getAttribute('data-go');
      if (go === 'account') { e.preventDefault(); return; }
      var u = PAGES[go];
      if (u && u !== '#') { e.preventDefault(); location.href = u; }
      else e.preventDefault();
    });
  });

  // ফুটারের "Add Money" নেভ বাটন
  if (navLinks[2]) navLinks[2].addEventListener('click', function(e){
    e.preventDefault();
    if (PAGES.addmoney && PAGES.addmoney !== '#') location.href = PAGES.addmoney;
  });
})();

// ==========================================
// 4. FF LIKES PRODUCT VIEW
// ==========================================
(function(){
  // লগইন সিস্টেম যুক্ত করলে এটা true করে দিন
  var isLoggedIn=false;
  var LOGIN_URL='#';

  var home=document.getElementById('homeView'), ff=document.getElementById('ffView'), foot=document.getElementById('siteFooter');
  var sel={name:'',price:0,pay:'Wallet Pay'};
  var toastEl=document.getElementById('toast'), tt;
  function toast(m){toastEl.textContent=m;toastEl.classList.add('show');clearTimeout(tt);tt=setTimeout(function(){toastEl.classList.remove('show')},2400)}
  function route(){
    var onFF=location.hash==='#ff-likes', onUid=location.hash==='#uid-topup', onWm=location.hash==='#weekly-monthly', onWl=location.hash==='#weekly-lite', onLu=location.hash==='#level-up-pass', onIn=location.hash==='#indonesia-server', onOr=location.hash==='#my-orders', onCd=location.hash==='#my-codes', onAc=location.hash==='#account';
    home.hidden=onFF||onUid||onWm||onWl||onLu||onIn||onOr||onCd||onAc; foot.hidden=onFF||onUid||onWm||onWl||onLu||onIn||onOr||onCd||onAc;
    var av=document.getElementById('acView'); if(av) av.hidden=!onAc;
    var cv=document.getElementById('cdView'); if(cv) cv.hidden=!onCd; ff.hidden=!onFF;
    var ov=document.getElementById('orView'); if(ov) ov.hidden=!onOr;
    var uv=document.getElementById('uidView'); if(uv) uv.hidden=!onUid;
    var wv=document.getElementById('wmView'); if(wv) wv.hidden=!onWm;
    var lv=document.getElementById('wlView'); if(lv) lv.hidden=!onWl;
    var uv2=document.getElementById('luView'); if(uv2) uv2.hidden=!onLu;
    var uv3=document.getElementById('inView'); if(uv3) uv3.hidden=!onIn;
    window.scrollTo(0,0);
  }
  document.querySelectorAll('[data-open="ff-likes"]').forEach(function(a){
    a.addEventListener('click',function(e){e.preventDefault();location.hash='ff-likes';});
  });
  document.getElementById('ffBack').onclick=function(){ if(history.length>1&&location.hash==='#ff-likes'){history.back();}else{location.hash='';route();} };
  window.addEventListener('hashchange',route); route();

  var buy=document.getElementById('buyBtn'), warn=document.getElementById('loginWarn');
  function upd(){
    document.getElementById('needAmt').textContent=sel.price;
    if(isLoggedIn){warn.style.display='none';buy.textContent='অর্ডার করুন';buy.href='#';}
    else{warn.style.display='flex';buy.textContent='Login';buy.href=LOGIN_URL;}
  }
  document.querySelectorAll('#pkGrid .pk').forEach(function(b){
    b.onclick=function(){
      document.querySelectorAll('#pkGrid .pk').forEach(function(x){x.classList.remove('on')});
      b.classList.add('on'); sel.name=b.dataset.name; sel.price=+b.dataset.price; upd();
    };
  });
  document.querySelectorAll('#ffView .po').forEach(function(b){
    b.onclick=function(){
      document.querySelectorAll('#ffView .po').forEach(function(x){x.classList.remove('on')});
      b.classList.add('on'); sel.pay=b.dataset.pay;
    };
  });
  document.getElementById('uid').addEventListener('input',function(){this.value=this.value.replace(/\D/g,'');document.getElementById('pname').className='pname';});

  var pn=document.getElementById('pname');
  document.getElementById('chkBtn').onclick=function(){
    var uid=document.getElementById('uid').value.trim();
    if(uid.length<6){pn.className='pname err';pn.innerHTML='<svg class="i"><use href="#warn"/></svg>সঠিক প্লেয়ার আইডি দিন';return;}
    // TODO: এখানে আপনার ব্যাকএন্ড/API কল বসান (প্লেয়ার নাম আনার জন্য)
    pn.className='pname ok';
    pn.innerHTML='<svg class="i"><use href="#chk"/></svg>আইডি: '+uid;
  };
  buy.addEventListener('click',function(e){
    if(!isLoggedIn){ if(LOGIN_URL==='#')e.preventDefault(); return; }
    e.preventDefault();
    var uid=document.getElementById('uid').value.trim();
    if(!sel.name){toast('আগে একটি রিচার্জ প্যাকেজ সিলেক্ট করুন');return;}
    if(uid.length<6){toast('সঠিক প্লেয়ার আইডি দিন');document.getElementById('uid').focus();return;}
    // TODO: অর্ডার সাবমিট লজিক এখানে বসান
    toast('অর্ডার সাবমিট হচ্ছে... ('+sel.name+', '+sel.price+' টাকা, '+sel.pay+')');
  });
  upd();
})();

// ==========================================
// 5. UID TOPUP (BD) PRODUCT VIEW
// ==========================================
(function(){
  // লগইন সিস্টেম যুক্ত করলে এটা true করে দিন
  var isLoggedIn=false;
  var LOGIN_URL='#';

  var BALANCE=0;          // ইউজারের ওয়ালেট ব্যালেন্স (ব্যাকএন্ড থেকে বসান)
  var HOWTO_URL='#';      // "কিভাবে অর্ডার করবেন?" ভিডিও/গাইডের লিংক

  var sel={name:'',price:0,pay:'Wallet Pay'};
  var toastEl=document.getElementById('toast'), tt;
  function toast(m){toastEl.textContent=m;toastEl.classList.add('show');clearTimeout(tt);tt=setTimeout(function(){toastEl.classList.remove('show')},2400)}

  document.querySelectorAll('[data-open="uid-topup"]').forEach(function(a){
    a.addEventListener('click',function(e){e.preventDefault();location.hash='uid-topup';});
  });
  document.getElementById('uidBack').onclick=function(){ if(history.length>1&&location.hash==='#uid-topup'){history.back();}else{location.hash='';} };

  var buy=document.getElementById('uidBuy'), warn=document.getElementById('uidLoginWarn');
  function upd(){
    document.getElementById('uidNeed').textContent=sel.price;
    document.getElementById('uidBal').textContent=BALANCE.toFixed(2);
    if(isLoggedIn){warn.style.display='none';balRow.style.display='flex';buy.textContent='Buy Now';buy.href='#';}
    else{warn.style.display='flex';balRow.style.display='none';buy.textContent='Login';buy.href=LOGIN_URL;}
  }
  var balRow=document.getElementById('uidBalRow'), rf=document.getElementById('uidRf');
  rf.onclick=function(){
    rf.classList.remove('spin'); void rf.offsetWidth; rf.classList.add('spin');
    // TODO: এখানে ব্যাকএন্ড থেকে ব্যালেন্স আনুন, তারপর BALANCE সেট করে upd() কল করুন
    upd();
  };
  var how=document.getElementById('uidHow');
  how.onclick=function(e){ if(HOWTO_URL==='#') e.preventDefault(); };
  how.href=HOWTO_URL;
  var pks=document.querySelectorAll('#uidPkGrid .pk');
  var pkGrid=document.getElementById('uidPkGrid');
  function pickPk(e){
    var b=e.target.closest ? e.target.closest('.pk') : null;
    if(!b || !pkGrid.contains(b)) return;
    pks.forEach(function(x){x.classList.remove('on')});
    b.classList.add('on'); sel.name=b.dataset.name; sel.price=+b.dataset.price; upd();
  }
  pkGrid.addEventListener('click',pickPk);
  // ব্যাকআপ: ব্রাউজার কখনো click ইভেন্ট হারিয়ে ফেললেও সরাসরি ট্যাপ ধরে সিলেক্ট করবে
  (function(){
    var sx=0, sy=0, down=false;
    pkGrid.addEventListener('pointerdown',function(e){ down=true; sx=e.clientX; sy=e.clientY; });
    pkGrid.addEventListener('pointercancel',function(){ down=false; });
    pkGrid.addEventListener('pointerup',function(e){
      if(!down) return; down=false;
      if(Math.abs(e.clientX-sx)>10 || Math.abs(e.clientY-sy)>10) return; // স্ক্রল হলে ধরবে না
      pickPk(e);
    });
  })();
  var pos=document.querySelectorAll('#uidPo .po');
  pos.forEach(function(b){
    b.onclick=function(){
      pos.forEach(function(x){x.classList.remove('on')});
      b.classList.add('on'); sel.pay=b.dataset.pay;
    };
  });
  var inp=document.getElementById('uidInp'), pn=document.getElementById('uidPname');
  inp.addEventListener('input',function(){this.value=this.value.replace(/\D/g,'');pn.className='pname';});
  document.getElementById('uidChk').onclick=function(){
    var uid=inp.value.trim();
    if(uid.length<6){pn.className='pname err';pn.innerHTML='<svg class="i"><use href="#warn"/></svg>সঠিক প্লেয়ার আইডি দিন';return;}
    // TODO: এখানে আপনার ব্যাকএন্ড/API কল বসান (প্লেয়ার নাম আনার জন্য)
    pn.className='pname ok';
    pn.innerHTML='<svg class="i"><use href="#chk"/></svg>আইডি: '+uid;
  };
  buy.addEventListener('click',function(e){
    if(!isLoggedIn){ if(LOGIN_URL==='#')e.preventDefault(); return; }
    e.preventDefault();
    var uid=inp.value.trim();
    if(!sel.name){toast('আগে একটি রিচার্জ প্যাকেজ সিলেক্ট করুন');return;}
    if(uid.length<6){toast('সঠিক প্লেয়ার আইডি দিন');inp.focus();return;}
    // TODO: অর্ডার সাবমিট লজিক এখানে বসান
    toast('অর্ডার সাবমিট হচ্ছে... ('+sel.name+', '+sel.price+' টাকা, '+sel.pay+')');
  });
  upd();
})();
// ==========================================
// 6. WEEKLY/MONTHLY PRODUCT VIEW
// ==========================================
(function(){
  // লগইন সিস্টেম যুক্ত করলে এটা true করে দিন
  var isLoggedIn=false;
  var LOGIN_URL='#';

  var BALANCE=0;          // ইউজারের ওয়ালেট ব্যালেন্স (ব্যাকএন্ড থেকে বসান)
  var HOWTO_URL='#';      // "কিভাবে অর্ডার করবেন?" ভিডিও/গাইডের লিংক

  var sel={name:'',price:0,pay:'Wallet Pay'};
  var toastEl=document.getElementById('toast'), tt;
  function toast(m){toastEl.textContent=m;toastEl.classList.add('show');clearTimeout(tt);tt=setTimeout(function(){toastEl.classList.remove('show')},2400)}

  document.querySelectorAll('[data-open="weekly-monthly"]').forEach(function(a){
    a.addEventListener('click',function(e){e.preventDefault();location.hash='weekly-monthly';});
  });
  document.getElementById('wmBack').onclick=function(){ if(history.length>1&&location.hash==='#weekly-monthly'){history.back();}else{location.hash='';} };

  var buy=document.getElementById('wmBuy'), warn=document.getElementById('wmLoginWarn');
  function upd(){
    document.getElementById('wmNeed').textContent=sel.price;
    document.getElementById('wmBal').textContent=BALANCE.toFixed(2);
    if(isLoggedIn){warn.style.display='none';balRow.style.display='flex';buy.textContent='Buy Now';buy.href='#';}
    else{warn.style.display='flex';balRow.style.display='none';buy.textContent='Login';buy.href=LOGIN_URL;}
  }
  var balRow=document.getElementById('wmBalRow'), rf=document.getElementById('wmRf');
  rf.onclick=function(){
    rf.classList.remove('spin'); void rf.offsetWidth; rf.classList.add('spin');
    // TODO: এখানে ব্যাকএন্ড থেকে ব্যালেন্স আনুন, তারপর BALANCE সেট করে upd() কল করুন
    upd();
  };
  var how=document.getElementById('wmHow');
  how.onclick=function(e){ if(HOWTO_URL==='#') e.preventDefault(); };
  how.href=HOWTO_URL;
  var pks=document.querySelectorAll('#wmPkGrid .pk');
  var pkGrid=document.getElementById('wmPkGrid');
  function pickPk(e){
    var b=e.target.closest ? e.target.closest('.pk') : null;
    if(!b || !pkGrid.contains(b)) return;
    pks.forEach(function(x){x.classList.remove('on')});
    b.classList.add('on'); sel.name=b.dataset.name; sel.price=+b.dataset.price; upd();
  }
  pkGrid.addEventListener('click',pickPk);
  // ব্যাকআপ: ব্রাউজার কখনো click ইভেন্ট হারিয়ে ফেললেও সরাসরি ট্যাপ ধরে সিলেক্ট করবে
  (function(){
    var sx=0, sy=0, down=false;
    pkGrid.addEventListener('pointerdown',function(e){ down=true; sx=e.clientX; sy=e.clientY; });
    pkGrid.addEventListener('pointercancel',function(){ down=false; });
    pkGrid.addEventListener('pointerup',function(e){
      if(!down) return; down=false;
      if(Math.abs(e.clientX-sx)>10 || Math.abs(e.clientY-sy)>10) return; // স্ক্রল হলে ধরবে না
      pickPk(e);
    });
  })();
  var pos=document.querySelectorAll('#wmPo .po');
  pos.forEach(function(b){
    b.onclick=function(){
      pos.forEach(function(x){x.classList.remove('on')});
      b.classList.add('on'); sel.pay=b.dataset.pay;
    };
  });
  var inp=document.getElementById('wmInp'), pn=document.getElementById('wmPname');
  inp.addEventListener('input',function(){this.value=this.value.replace(/\D/g,'');pn.className='pname';});
  document.getElementById('wmChk').onclick=function(){
    var uid=inp.value.trim();
    if(uid.length<6){pn.className='pname err';pn.innerHTML='<svg class="i"><use href="#warn"/></svg>সঠিক প্লেয়ার আইডি দিন';return;}
    // TODO: এখানে আপনার ব্যাকএন্ড/API কল বসান (প্লেয়ার নাম আনার জন্য)
    pn.className='pname ok';
    pn.innerHTML='<svg class="i"><use href="#chk"/></svg>আইডি: '+uid;
  };
  buy.addEventListener('click',function(e){
    if(!isLoggedIn){ if(LOGIN_URL==='#')e.preventDefault(); return; }
    e.preventDefault();
    var uid=inp.value.trim();
    if(!sel.name){toast('আগে একটি রিচার্জ প্যাকেজ সিলেক্ট করুন');return;}
    if(uid.length<6){toast('সঠিক প্লেয়ার আইডি দিন');inp.focus();return;}
    // TODO: অর্ডার সাবমিট লজিক এখানে বসান
    toast('অর্ডার সাবমিট হচ্ছে... ('+sel.name+', '+sel.price+' টাকা, '+sel.pay+')');
  });
  upd();
})();
// ==========================================
// 7. WEEKLY LITE PRODUCT VIEW
// ==========================================
(function(){
  // লগইন সিস্টেম যুক্ত করলে এটা true করে দিন
  var isLoggedIn=false;
  var LOGIN_URL='#';

  var BALANCE=0;          // ইউজারের ওয়ালেট ব্যালেন্স (ব্যাকএন্ড থেকে বসান)
  var HOWTO_URL='#';      // "কিভাবে অর্ডার করবেন?" ভিডিও/গাইডের লিংক

  var sel={name:'',price:0,pay:'Wallet Pay'};
  var toastEl=document.getElementById('toast'), tt;
  function toast(m){toastEl.textContent=m;toastEl.classList.add('show');clearTimeout(tt);tt=setTimeout(function(){toastEl.classList.remove('show')},2400)}

  document.querySelectorAll('[data-open="weekly-lite"]').forEach(function(a){
    a.addEventListener('click',function(e){e.preventDefault();location.hash='weekly-lite';});
  });
  document.getElementById('wlBack').onclick=function(){ if(history.length>1&&location.hash==='#weekly-lite'){history.back();}else{location.hash='';} };

  var buy=document.getElementById('wlBuy'), warn=document.getElementById('wlLoginWarn');
  function upd(){
    document.getElementById('wlNeed').textContent=sel.price;
    document.getElementById('wlBal').textContent=BALANCE.toFixed(2);
    if(isLoggedIn){warn.style.display='none';balRow.style.display='flex';buy.textContent='Buy Now';buy.href='#';}
    else{warn.style.display='flex';balRow.style.display='none';buy.textContent='Login';buy.href=LOGIN_URL;}
  }
  var balRow=document.getElementById('wlBalRow'), rf=document.getElementById('wlRf');
  rf.onclick=function(){
    rf.classList.remove('spin'); void rf.offsetWidth; rf.classList.add('spin');
    // TODO: এখানে ব্যাকএন্ড থেকে ব্যালেন্স আনুন, তারপর BALANCE সেট করে upd() কল করুন
    upd();
  };
  var how=document.getElementById('wlHow');
  how.onclick=function(e){ if(HOWTO_URL==='#') e.preventDefault(); };
  how.href=HOWTO_URL;
  var pks=document.querySelectorAll('#wlPkGrid .pk');
  var pkGrid=document.getElementById('wlPkGrid');
  function pickPk(e){
    var b=e.target.closest ? e.target.closest('.pk') : null;
    if(!b || !pkGrid.contains(b)) return;
    pks.forEach(function(x){x.classList.remove('on')});
    b.classList.add('on'); sel.name=b.dataset.name; sel.price=+b.dataset.price; upd();
  }
  pkGrid.addEventListener('click',pickPk);
  // ব্যাকআপ: ব্রাউজার কখনো click ইভেন্ট হারিয়ে ফেললেও সরাসরি ট্যাপ ধরে সিলেক্ট করবে
  (function(){
    var sx=0, sy=0, down=false;
    pkGrid.addEventListener('pointerdown',function(e){ down=true; sx=e.clientX; sy=e.clientY; });
    pkGrid.addEventListener('pointercancel',function(){ down=false; });
    pkGrid.addEventListener('pointerup',function(e){
      if(!down) return; down=false;
      if(Math.abs(e.clientX-sx)>10 || Math.abs(e.clientY-sy)>10) return; // স্ক্রল হলে ধরবে না
      pickPk(e);
    });
  })();
  var pos=document.querySelectorAll('#wlPo .po');
  pos.forEach(function(b){
    b.onclick=function(){
      pos.forEach(function(x){x.classList.remove('on')});
      b.classList.add('on'); sel.pay=b.dataset.pay;
    };
  });
  var inp=document.getElementById('wlInp'), pn=document.getElementById('wlPname');
  inp.addEventListener('input',function(){this.value=this.value.replace(/\D/g,'');pn.className='pname';});
  document.getElementById('wlChk').onclick=function(){
    var uid=inp.value.trim();
    if(uid.length<6){pn.className='pname err';pn.innerHTML='<svg class="i"><use href="#warn"/></svg>সঠিক প্লেয়ার আইডি দিন';return;}
    // TODO: এখানে আপনার ব্যাকএন্ড/API কল বসান (প্লেয়ার নাম আনার জন্য)
    pn.className='pname ok';
    pn.innerHTML='<svg class="i"><use href="#chk"/></svg>আইডি: '+uid;
  };
  buy.addEventListener('click',function(e){
    if(!isLoggedIn){ if(LOGIN_URL==='#')e.preventDefault(); return; }
    e.preventDefault();
    var uid=inp.value.trim();
    if(!sel.name){toast('আগে একটি রিচার্জ প্যাকেজ সিলেক্ট করুন');return;}
    if(uid.length<6){toast('সঠিক প্লেয়ার আইডি দিন');inp.focus();return;}
    // TODO: অর্ডার সাবমিট লজিক এখানে বসান
    toast('অর্ডার সাবমিট হচ্ছে... ('+sel.name+', '+sel.price+' টাকা, '+sel.pay+')');
  });
  upd();
})();
// ==========================================
// 8. LEVEL UP PASS PRODUCT VIEW
// ==========================================
(function(){
  // লগইন সিস্টেম যুক্ত করলে এটা true করে দিন
  var isLoggedIn=false;
  var LOGIN_URL='#';

  var BALANCE=0;          // ইউজারের ওয়ালেট ব্যালেন্স (ব্যাকএন্ড থেকে বসান)
  var HOWTO_URL='#';      // "কিভাবে অর্ডার করবেন?" ভিডিও/গাইডের লিংক

  var sel={name:'',price:0,pay:'Wallet Pay'};
  var toastEl=document.getElementById('toast'), tt;
  function toast(m){toastEl.textContent=m;toastEl.classList.add('show');clearTimeout(tt);tt=setTimeout(function(){toastEl.classList.remove('show')},2400)}

  document.querySelectorAll('[data-open="level-up-pass"]').forEach(function(a){
    a.addEventListener('click',function(e){e.preventDefault();location.hash='level-up-pass';});
  });
  document.getElementById('luBack').onclick=function(){ if(history.length>1&&location.hash==='#level-up-pass'){history.back();}else{location.hash='';} };

  var buy=document.getElementById('luBuy'), warn=document.getElementById('luLoginWarn');
  function upd(){
    document.getElementById('luNeed').textContent=sel.price;
    document.getElementById('luBal').textContent=BALANCE.toFixed(2);
    if(isLoggedIn){warn.style.display='none';balRow.style.display='flex';buy.textContent='Buy Now';buy.href='#';}
    else{warn.style.display='flex';balRow.style.display='none';buy.textContent='Login';buy.href=LOGIN_URL;}
  }
  var balRow=document.getElementById('luBalRow'), rf=document.getElementById('luRf');
  rf.onclick=function(){
    rf.classList.remove('spin'); void rf.offsetWidth; rf.classList.add('spin');
    // TODO: এখানে ব্যাকএন্ড থেকে ব্যালেন্স আনুন, তারপর BALANCE সেট করে upd() কল করুন
    upd();
  };
  var how=document.getElementById('luHow');
  how.onclick=function(e){ if(HOWTO_URL==='#') e.preventDefault(); };
  how.href=HOWTO_URL;
  var pks=document.querySelectorAll('#luPkGrid .pk');
  var pkGrid=document.getElementById('luPkGrid');
  function pickPk(e){
    var b=e.target.closest ? e.target.closest('.pk') : null;
    if(!b || !pkGrid.contains(b)) return;
    pks.forEach(function(x){x.classList.remove('on')});
    b.classList.add('on'); sel.name=b.dataset.name; sel.price=+b.dataset.price; upd();
  }
  pkGrid.addEventListener('click',pickPk);
  // ব্যাকআপ: ব্রাউজার কখনো click ইভেন্ট হারিয়ে ফেললেও সরাসরি ট্যাপ ধরে সিলেক্ট করবে
  (function(){
    var sx=0, sy=0, down=false;
    pkGrid.addEventListener('pointerdown',function(e){ down=true; sx=e.clientX; sy=e.clientY; });
    pkGrid.addEventListener('pointercancel',function(){ down=false; });
    pkGrid.addEventListener('pointerup',function(e){
      if(!down) return; down=false;
      if(Math.abs(e.clientX-sx)>10 || Math.abs(e.clientY-sy)>10) return; // স্ক্রল হলে ধরবে না
      pickPk(e);
    });
  })();
  var pos=document.querySelectorAll('#luPo .po');
  pos.forEach(function(b){
    b.onclick=function(){
      pos.forEach(function(x){x.classList.remove('on')});
      b.classList.add('on'); sel.pay=b.dataset.pay;
    };
  });
  var inp=document.getElementById('luInp'), pn=document.getElementById('luPname');
  inp.addEventListener('input',function(){this.value=this.value.replace(/\D/g,'');pn.className='pname';});
  document.getElementById('luChk').onclick=function(){
    var uid=inp.value.trim();
    if(uid.length<6){pn.className='pname err';pn.innerHTML='<svg class="i"><use href="#warn"/></svg>সঠিক প্লেয়ার আইডি দিন';return;}
    // TODO: এখানে আপনার ব্যাকএন্ড/API কল বসান (প্লেয়ার নাম আনার জন্য)
    pn.className='pname ok';
    pn.innerHTML='<svg class="i"><use href="#chk"/></svg>আইডি: '+uid;
  };
  buy.addEventListener('click',function(e){
    if(!isLoggedIn){ if(LOGIN_URL==='#')e.preventDefault(); return; }
    e.preventDefault();
    var uid=inp.value.trim();
    if(!sel.name){toast('আগে একটি রিচার্জ প্যাকেজ সিলেক্ট করুন');return;}
    if(uid.length<6){toast('সঠিক প্লেয়ার আইডি দিন');inp.focus();return;}
    // TODO: অর্ডার সাবমিট লজিক এখানে বসান
    toast('অর্ডার সাবমিট হচ্ছে... ('+sel.name+', '+sel.price+' টাকা, '+sel.pay+')');
  });
  upd();
})();
// ==========================================
// 9. INDONESIA SERVER PRODUCT VIEW
// ==========================================
(function(){
  // লগইন সিস্টেম যুক্ত করলে এটা true করে দিন
  var isLoggedIn=false;
  var LOGIN_URL='#';

  var BALANCE=0;          // ইউজারের ওয়ালেট ব্যালেন্স (ব্যাকএন্ড থেকে বসান)
  var HOWTO_URL='#';      // "কিভাবে অর্ডার করবেন?" ভিডিও/গাইডের লিংক

  var sel={name:'',price:0,pay:'Wallet Pay'};
  var toastEl=document.getElementById('toast'), tt;
  function toast(m){toastEl.textContent=m;toastEl.classList.add('show');clearTimeout(tt);tt=setTimeout(function(){toastEl.classList.remove('show')},2400)}

  document.querySelectorAll('[data-open="indonesia-server"]').forEach(function(a){
    a.addEventListener('click',function(e){e.preventDefault();location.hash='indonesia-server';});
  });
  document.getElementById('inBack').onclick=function(){ if(history.length>1&&location.hash==='#indonesia-server'){history.back();}else{location.hash='';} };

  var buy=document.getElementById('inBuy'), warn=document.getElementById('inLoginWarn');
  function upd(){
    document.getElementById('inNeed').textContent=sel.price;
    document.getElementById('inBal').textContent=BALANCE.toFixed(2);
    if(isLoggedIn){warn.style.display='none';balRow.style.display='flex';buy.textContent='Buy Now';buy.href='#';}
    else{warn.style.display='flex';balRow.style.display='none';buy.textContent='Login';buy.href=LOGIN_URL;}
  }
  var balRow=document.getElementById('inBalRow'), rf=document.getElementById('inRf');
  rf.onclick=function(){
    rf.classList.remove('spin'); void rf.offsetWidth; rf.classList.add('spin');
    // TODO: এখানে ব্যাকএন্ড থেকে ব্যালেন্স আনুন, তারপর BALANCE সেট করে upd() কল করুন
    upd();
  };
  var how=document.getElementById('inHow');
  how.onclick=function(e){ if(HOWTO_URL==='#') e.preventDefault(); };
  how.href=HOWTO_URL;
  var pks=document.querySelectorAll('#inPkGrid .pk');
  var pkGrid=document.getElementById('inPkGrid');
  function pickPk(e){
    var b=e.target.closest ? e.target.closest('.pk') : null;
    if(!b || !pkGrid.contains(b)) return;
    pks.forEach(function(x){x.classList.remove('on')});
    b.classList.add('on'); sel.name=b.dataset.name; sel.price=+b.dataset.price; upd();
  }
  pkGrid.addEventListener('click',pickPk);
  // ব্যাকআপ: ব্রাউজার কখনো click ইভেন্ট হারিয়ে ফেললেও সরাসরি ট্যাপ ধরে সিলেক্ট করবে
  (function(){
    var sx=0, sy=0, down=false;
    pkGrid.addEventListener('pointerdown',function(e){ down=true; sx=e.clientX; sy=e.clientY; });
    pkGrid.addEventListener('pointercancel',function(){ down=false; });
    pkGrid.addEventListener('pointerup',function(e){
      if(!down) return; down=false;
      if(Math.abs(e.clientX-sx)>10 || Math.abs(e.clientY-sy)>10) return; // স্ক্রল হলে ধরবে না
      pickPk(e);
    });
  })();
  var pos=document.querySelectorAll('#inPo .po');
  pos.forEach(function(b){
    b.onclick=function(){
      pos.forEach(function(x){x.classList.remove('on')});
      b.classList.add('on'); sel.pay=b.dataset.pay;
    };
  });
  var inp=document.getElementById('inInp'), pn=document.getElementById('inPname');
  inp.addEventListener('input',function(){this.value=this.value.replace(/\D/g,'');pn.className='pname';});
  document.getElementById('inChk').onclick=function(){
    var uid=inp.value.trim();
    if(uid.length<6){pn.className='pname err';pn.innerHTML='<svg class="i"><use href="#warn"/></svg>সঠিক প্লেয়ার আইডি দিন';return;}
    // TODO: এখানে আপনার ব্যাকএন্ড/API কল বসান (প্লেয়ার নাম আনার জন্য)
    pn.className='pname ok';
    pn.innerHTML='<svg class="i"><use href="#chk"/></svg>আইডি: '+uid;
  };
  buy.addEventListener('click',function(e){
    if(!isLoggedIn){ if(LOGIN_URL==='#')e.preventDefault(); return; }
    e.preventDefault();
    var uid=inp.value.trim();
    if(!sel.name){toast('আগে একটি রিচার্জ প্যাকেজ সিলেক্ট করুন');return;}
    if(uid.length<6){toast('সঠিক প্লেয়ার আইডি দিন');inp.focus();return;}
    // TODO: অর্ডার সাবমিট লজিক এখানে বসান
    toast('অর্ডার সাবমিট হচ্ছে... ('+sel.name+', '+sel.price+' টাকা, '+sel.pay+')');
  });
  upd();
})();


/* ===== merged reference scripts ===== */


// ==========================================
// 10. MY ORDERS PAGE
// ==========================================
(function(){
  var view=document.getElementById('orView'), list=document.getElementById('orList'), empty=document.getElementById('orEmpty');
  var panel=document.getElementById('accPanel');
  var navLinks=[].slice.call(document.querySelectorAll('nav.nav a'));
  var navHome=navLinks[0], navOrders=navLinks[1], navAcc=navLinks[4];
  var ICO={
    box:'<svg class="i"><use href="#bag"/></svg>',
    cal:'<svg class="i"><use href="#clock"/></svg>',
    ref:'<svg class="i"><use href="#refresh"/></svg>',
    pkg:'<svg class="i"><use href="#bag"/></svg>',
    card:'<svg class="i"><use href="#card"/></svg>',
    user:'<svg class="i"><use href="#user"/></svg>',
    ok:'<svg class="i"><use href="#chk"/></svg>'
  };
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function dt(v){ // "24-09-2026 05:55:50 PM" অথবা আলাদা date/time
    var t=esc(v||'').split(' ');
    return {d:t[0]||'',t:t.slice(1).join(' ')};
  }

  // অর্ডারের ডাটা এভাবে পাঠান (ব্যাকএন্ড থেকে):
  // window.renderOrders([{id:'2326868', status:'Completed', date:'24-09-2026 05:55:50 PM',
  //   updated:'24-09-2026 05:57:26 PM', package:'MONTHLY', price:790, playerId:'3183118387'}]);
  window.renderOrders=function(orders){
    orders=orders||[];
    list.innerHTML='';
    empty.style.display=orders.length?'none':'flex';
    orders.forEach(function(o){
      var st=String(o.status||'Completed'), cls=/pend|process/i.test(st)?'pending':(/cancel|fail|reject/i.test(st)?'cancelled':'');
      var a=dt(o.date), b=dt(o.updated||o.date);
      var price=Number(o.price||0).toFixed(2);
      var c=document.createElement('article'); c.className='or-card';
      c.innerHTML=
        '<div class="or-hd"><span class="or-ico">'+ICO.box+'</span><div class="or-id">Order #'+esc(o.id)+'</div>'+
        '<span class="or-st '+cls+'">'+(cls?'':ICO.ok)+esc(st)+'</span></div>'+
        '<div class="or-dates">'+
          '<div class="or-dt"><span class="di">'+ICO.cal+'</span><div><small>Order Date</small><b>'+a.d+'</b><span>'+a.t+'</span></div></div>'+
          '<div class="or-dt"><span class="di">'+ICO.ref+'</span><div><small>Updated</small><b>'+b.d+'</b><span>'+b.t+'</span></div></div>'+
        '</div>'+
        '<div class="or-rows">'+
          '<div class="or-row">'+ICO.pkg+'<span>Package</span><b>'+esc(o.package)+'</b></div>'+
          '<div class="or-row">'+ICO.card+'<span>Total Price</span><b>৳'+price+'</b></div>'+
          '<div class="or-row">'+ICO.user+'<span>Player ID</span><b>'+esc(o.playerId)+'</b></div>'+
        '</div>';
      list.appendChild(c);
    });
  };
  window.renderOrders([]); // এখন ফাঁকা

  function closePanel(){
    panel.classList.remove('show'); panel.setAttribute('aria-hidden','true'); document.body.style.overflow='';
  }
  function sync(){
    var on=location.hash==='#my-orders';
    if(on){ closePanel(); }
    if(navOrders) navOrders.classList.toggle('on',on);
    if(on){ if(navHome) navHome.classList.remove('on'); if(navAcc) navAcc.classList.remove('on'); }
    else if(navHome && !panel.classList.contains('show') && !/^#(ff-likes|uid-topup|weekly-monthly|weekly-lite|level-up-pass|indonesia-server|my-codes)$/.test(location.hash)) navHome.classList.add('on');
  }
  function go(e){ e.preventDefault(); e.stopImmediatePropagation(); location.hash='my-orders'; sync(); }
  if(navOrders) navOrders.addEventListener('click',go);
  var accIt=document.querySelector('.acc-it[data-go="orders"]');
  if(accIt) accIt.addEventListener('click',go,true);
  document.getElementById('orMenu').onclick=function(){ document.getElementById('avBtn').click(); };
  window.addEventListener('hashchange',sync);
  sync();
})();


/* ===== merged reference scripts ===== */


// ==========================================
// 11. MY CODES PAGE
// ==========================================
(function(){
  var REDEEM_URL='#'; // "Redeem Code" বাটনের লিংক/পেজ এখানে বসান
  var list=document.getElementById('cdList'), empty=document.getElementById('cdEmpty');
  var panel=document.getElementById('accPanel');
  var navLinks=[].slice.call(document.querySelectorAll('nav.nav a'));
  var navHome=navLinks[0], navCodes=navLinks[3], navAcc=navLinks[4];
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

  // কোডের ডাটা এভাবে পাঠান: renderCodes([{title:'Weekly', code:'XXXX-XXXX'}])
  window.renderCodes=function(codes){
    codes=codes||[]; list.innerHTML='';
    empty.style.display=codes.length?'none':'flex';
    codes.forEach(function(c){
      var d=document.createElement('div'); d.className='cd-card';
      d.innerHTML='<b>'+esc(c.title)+'</b><code>'+esc(c.code)+'</code>';
      list.appendChild(d);
    });
  };
  window.renderCodes([]);

  function sync(){
    var on=location.hash==='#my-codes';
    if(on){ panel.classList.remove('show'); panel.setAttribute('aria-hidden','true'); document.body.style.overflow=''; }
    if(navCodes) navCodes.classList.toggle('on',on);
    if(on){ [navHome,navAcc,navLinks[1]].forEach(function(n){ if(n) n.classList.remove('on'); }); }
  }
  function go(e){ e.preventDefault(); e.stopImmediatePropagation(); location.hash='my-codes'; sync(); }
  if(navCodes) navCodes.addEventListener('click',go);
  var accIt=document.querySelector('.acc-it[data-go="codes"]');
  if(accIt) accIt.addEventListener('click',go,true);
  document.getElementById('cdMenu').onclick=function(){ document.getElementById('avBtn').click(); };
  document.getElementById('cdOrder').onclick=function(e){ e.preventDefault(); location.hash=''; if(navHome) navHome.classList.add('on'); };
  document.getElementById('cdRedeem').onclick=function(){
    if(REDEEM_URL && REDEEM_URL!=='#'){ location.href=REDEEM_URL; return; }
    var t=document.getElementById('toast'); t.textContent='Redeem Code পেজ শীঘ্রই আসছে'; t.classList.add('show'); setTimeout(function(){t.classList.remove('show')},2400);
  };
  window.addEventListener('hashchange',sync);
  sync();
})();


/* ===== merged reference scripts ===== */


// ==========================================
// 12. MY ACCOUNT (PROFILE) PAGE
// ==========================================
(function(){
  var panel=document.getElementById('accPanel');
  var navLinks=[].slice.call(document.querySelectorAll('nav.nav a'));
  var ADD_MONEY_URL='#'; // "Add Money" বাটনের পেজের লিংক এখানে বসান
  function $(id){return document.getElementById(id)}
  function toast(m){var t=$('toast'); t.textContent=m; t.classList.add('show'); clearTimeout(toast.t); toast.t=setTimeout(function(){t.classList.remove('show')},2200);}

  // প্রোফাইলের তথ্য এভাবে পাঠান (লগইন/ব্যাকএন্ড থেকে):
  // setProfile({loggedIn:true, name:'MD EACIN', email:'a@b.com', supportPin:'2587919', verified:true,
  //             balance:0, orders:0, codes:0, avatar:'ছবির লিংক'})
  window.setProfile=function(p){
    p=p||{};
    $('acName').textContent=p.name||'Guest';
    $('acMail').textContent=p.email||(p.loggedIn?'':'লগইন করে অর্ডার করুন');
    $('acMail').style.display=$('acMail').textContent?'block':'none';
    $('acVf').style.display=p.verified?'inline-flex':'none';
    $('acPinBox').style.display=p.supportPin?'inline-flex':'none';
    $('acPin').textContent=p.supportPin||'';
    $('acLoTx').textContent=p.loggedIn?'Logout':'Login';
    var bal=(p.balance==null?0:p.balance);
    $('acBal').textContent=bal;
    $('acOrders').textContent=p.orders||0;
    $('acCodes').textContent=p.codes||0;
    var w=document.querySelector('.wallet'); if(w&&w.lastChild) w.lastChild.textContent=bal+'৳';
    if(p.avatar){
      $('acAvatar').innerHTML=''; var im=document.createElement('img'); im.src=p.avatar; im.alt='Profile'; $('acAvatar').appendChild(im);
      var small=document.querySelector('#avBtn .av-inner'); if(small){ small.innerHTML=''; var i2=document.createElement('img'); i2.src=p.avatar; i2.alt='Profile'; i2.style.cssText='width:100%;height:100%;border-radius:50%;object-fit:cover'; small.appendChild(i2); }
    }
  };
  window.setProfile({});

  $('acRf').onclick=function(){
    var b=this; b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');
    if(typeof window.onRefreshBalance==='function') window.onRefreshBalance(); // ব্যাকএন্ড থেকে ব্যালেন্স এনে setProfile কল করুন
  };
  $('acAdd').onclick=function(){
    if(ADD_MONEY_URL && ADD_MONEY_URL!=='#'){ location.href=ADD_MONEY_URL; return; }
    toast('Add Money পেজ শীঘ্রই আসছে');
  };
  $('acCopy').onclick=function(){
    var v=$('acPin').textContent;
    if(navigator.clipboard&&v){ navigator.clipboard.writeText(v).then(function(){toast('Support PIN কপি হয়েছে')},function(){toast(v)}); }
    else toast(v);
  };
  document.querySelectorAll('#acView .ac-mi[data-to]').forEach(function(b){
    b.onclick=function(){ location.hash=b.getAttribute('data-to'); };
  });
  $('acLogout').onclick=function(){ $('accLo').click(); };

  // নিচের নেভের হাইলাইট: পেজ অনুযায়ী ঠিক রাখা
  function applyNav(){
    var map={'#my-orders':1,'#my-codes':3,'#account':4};
    var idx = panel.classList.contains('show') ? 4 : (map[location.hash]!=null ? map[location.hash] : 0);
    [0,1,3,4].forEach(function(k){ if(navLinks[k]) navLinks[k].classList.toggle('on',k===idx); });
  }
  function sync(){
    if(location.hash==='#account'){ panel.classList.remove('show'); panel.setAttribute('aria-hidden','true'); document.body.style.overflow=''; }
    applyNav();
  }
  function go(e){ e.preventDefault(); e.stopImmediatePropagation(); location.hash='account'; sync(); }
  if(navLinks[4]) navLinks[4].addEventListener('click',go,true);
  var accIt=document.querySelector('.acc-it[data-go="account"]');
  if(accIt) accIt.addEventListener('click',go,true);
  new MutationObserver(applyNav).observe(panel,{attributes:true,attributeFilter:['class']});
  window.addEventListener('hashchange',function(){ setTimeout(sync,0); });
  sync();
})();


/* ===== merged reference scripts ===== */


// ==========================================
// 13. FREE FIRE PLAYER NAME CHECK (API)
// ==========================================
(function(){
  var API_URL=(window.FFX_CONFIG && window.FFX_CONFIG.playerNameApi) || 'https://auraffxserverinfocheckerapi.onrender.com/api/player?uid=';
  var TIMEOUT_MS=60000; // Render সার্ভার ঘুমিয়ে থাকলে প্রথমবার দেরি হতে পারে

  // প্রতিটি প্রোডাক্ট পেজের: [চেক বাটন, আইডি ইনপুট, রেজাল্ট বক্স]
  var PAGES=[
    ['chkBtn','uid','pname'],
    ['uidChk','uidInp','uidPname'],
    ['wmChk','wmInp','wmPname'],
    ['wlChk','wlInp','wlPname'],
    ['luChk','luInp','luPname'],
    ['inChk','inInp','inPname']
  ];
  var LABEL='আপনার গেম আইডির নাম চেক করুন';

  function icon(id){ var n='http://www.w3.org/2000/svg';
    var svg=document.createElementNS(n,'svg'); svg.setAttribute('class','i');
    var u=document.createElementNS(n,'use'); u.setAttribute('href','#'+id); svg.appendChild(u); return svg; }
  function show(box,type,text,iconId){
    box.className='pname '+type; box.textContent='';
    box.appendChild(icon(iconId)); box.appendChild(document.createTextNode(text));
  }
  function pickName(d){
    if(!d) return '';
    var n=d.name || (d.player&&d.player.name) || (d.raw&&d.raw.name) || '';
    n=String(n||'').trim();
    return (n && n!=='None' && n!=='null') ? n : '';
  }

  PAGES.forEach(function(ids){
    var btn=document.getElementById(ids[0]), inp=document.getElementById(ids[1]), box=document.getElementById(ids[2]);
    if(!btn||!inp||!box) return;
    var token=0;
    inp.addEventListener('input',function(){ token++; btn.disabled=false; btn.textContent=LABEL; });
    btn.onclick=function(){
      var uid=inp.value.trim(), my=++token;
      if(uid.length<6){ show(box,'err','সঠিক প্লেয়ার আইডি দিন','warn'); return; }
      btn.disabled=true; btn.textContent='চেক করা হচ্ছে...';
      box.className='pname'; box.textContent='';
      var ctrl=(typeof AbortController!=='undefined')?new AbortController():null;
      var to=setTimeout(function(){ if(ctrl) ctrl.abort(); },TIMEOUT_MS);
      fetch(API_URL+encodeURIComponent(uid),{cache:'no-store',signal:ctrl?ctrl.signal:undefined})
        .then(function(r){ if(!r.ok) throw new Error('http'); return r.json(); })
        .then(function(d){
          if(my!==token) return;
          var name=pickName(d);
          if(name) show(box,'ok',name,'chk');
          else show(box,'err','এই আইডির কোনো প্লেয়ার পাওয়া যায়নি','warn');
        })
        .catch(function(){
          if(my!==token) return;
          show(box,'err','নাম চেক করা যায়নি, আবার চেষ্টা করুন','warn');
        })
        .then(function(){
          clearTimeout(to);
          if(my===token){ btn.disabled=false; btn.textContent=LABEL; }
        });
    };
  });
})();
