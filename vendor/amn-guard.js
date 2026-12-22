// Runs before anything is drawn. (1) These pages must never be shown inside another site's frame: a
// hidden frame could trick a signed-in person into pressing buttons (clickjacking), and GitHub Pages
// cannot send the frame-ancestors header. (2) The saved light/dark theme, without a flash.
(function(){
  if(window.top!==window.self){
    document.documentElement.style.display='none';
    try{window.top.location=window.self.location.href}catch(e){}
    throw new Error('AM Network: framing is not allowed');
  }
  try{var th=localStorage.getItem('amn_theme')||localStorage.getItem('amTheme');if(th==='light'||th==='dark')document.documentElement.dataset.theme=th}catch(e){}
})();
