import {chromium} from 'playwright';
const url='https://www.azazie.com/all/swatches';
for(const headless of [true,false]){
  const browser=await chromium.launch({channel:'chrome',headless});
  try{
    const page=await browser.newPage({locale:'en-US'});
    const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
    const links=page.locator('a[href*="chiffon-swatch"]');
    if(response?.ok())await links.first().waitFor({state:'attached',timeout:25000}).catch(()=>{});
    console.log(JSON.stringify({mode:headless?'headless':'headed',chrome:browser.version(),
      status:response?.status(),title:(await page.title()).slice(0,90),chiffonLinks:await links.count()}));
  }catch(e){console.error(e.message);process.exitCode=1;}
  finally{await browser.close();}
}
