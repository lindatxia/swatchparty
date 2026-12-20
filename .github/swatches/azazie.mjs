import {chromium} from 'playwright';

const title=s=>s.replaceAll('-',' ').toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase());
export async function fetchAzazie(){
  const browser=await chromium.launch({channel:'chrome',headless:false});
  try{
    const page=await browser.newPage({locale:'en-US'});
    page.setDefaultTimeout(25000);
    async function open(url){
      const res=await page.goto(url,{waitUntil:'domcontentloaded'});
      if(!res?.ok())throw Error('Azazie returned HTTP '+res?.status()+' for '+url);
    }
    await open('https://www.azazie.com/all/swatches');
    await page.locator('a[href*="chiffon-swatch"]').first().waitFor({state:'attached'});
    const links=await page.locator('a[href*="/products/"]').evaluateAll(a=>a.map(link=>link.href));
    const pages=new Map();
    for(const href of links){
      const url=new URL(href);
      const fabric=url.pathname.match(/^\/products\/azazie-([a-z-]+)-swatch$/)?.[1];
      if(url.origin==='https://www.azazie.com' && fabric && !/suit|bridal|multi-color/.test(fabric))pages.set(title(fabric),href);
    }
    const rows=Object.create(null);
    for(const [fabric,url] of pages){
      await open(url);
      const chips=page.locator('[role=radio] .color');
      await chips.first().waitFor({state:'attached'});
      await page.waitForFunction(()=>[...document.querySelectorAll('[role=radio] .color')].every(el=>
        el.style.backgroundColor || getComputedStyle(el).backgroundImage!=='none'));
      const values=await chips.evaluateAll(nodes=>nodes.map(el=>[
        el.closest('[role=radio]').getAttribute('aria-label'),el.style.backgroundColor,getComputedStyle(el).backgroundImage
      ]));
      for(const [label,rgb,image] of values){
        const name=title(label.split(',')[0].replace(/^(SHIPS NOW |New! )+/i,'').trim());
        const hex=rgb.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
        const preview=hex?{hex:'#'+hex.slice(1).map(n=>Number(n).toString(16).padStart(2,'0')).join('')}:
          {image:image.match(/^url\("([^"]+)"\)$/)?.[1]};
        const row=rows[name]??={...preview,fabrics:[]};
        if(!row.fabrics.includes(fabric))row.fabrics.push(fabric);
      }
    }
    return rows;
  }finally{await browser.close();}
}
