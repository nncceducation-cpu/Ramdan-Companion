// Render the bundled app without changes at store screenshot dimensions.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch();
  try {
    for (const [name, width, height, scale] of [
      ['iphone',402,874,3], ['ipad',1032,1376,2],
      ['android',432,768,3], ['tablet7',576,1024,2], ['tablet10',810,1440,2]
    ]) {
      const page = await browser.newPage({
        viewport:{width,height},deviceScaleFactor:scale,isMobile:true,hasTouch:true,
        timezoneId:'America/Edmonton',locale:'en-CA',serviceWorkers:'block'
      });
      await page.route('**/*',route=>{
        const url = new URL(route.request().url());
        const root = path.resolve('../dist');
        const file = path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
        if(url.origin!=='http://127.0.0.1:8174'||!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
        return route.fulfill({path:file});
      });
      await page.clock.setFixedTime(new Date('2027-02-15T21:00:00Z'));
      const errors = [];
      page.on('pageerror', e=>errors.push(e.message));
      fs.mkdirSync('screens/'+name,{recursive:true});
      for(const [i,view] of ['today','quran','qibla','khitma'].entries()){
        if (i===0) await page.goto('http://127.0.0.1:8174/#today');
        else await page.locator('nav a[href="#'+view+'"]').click();
        await page.waitForSelector('nav a[aria-current="page"][href="#'+view+'"]');
        if(view==='quran') await page.waitForSelector('#printBook.ready canvas');
        await page.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,0);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
        if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))console.warn('Check width',name,view);
        if(errors.length)throw Error(errors.join(', '));
        await page.screenshot({path:'screens/'+name+'/'+(i+1)+'-'+view+'.png',animations:'disabled'});
        console.log(name,view,width*scale,height*scale);
      }
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
