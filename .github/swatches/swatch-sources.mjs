const title=s=>s.replaceAll('-',' ').toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase());
function add(rows,name,fabric,preview){
  const item=rows[name]??={...preview,fabrics:[]};
  if(!item.fabrics.includes(fabric))item.fabrics.push(fabric);
}

export function readBirdy(xml,prior){
  if(!xml.includes('</urlset>'))throw Error('Incomplete Birdy Grey sitemap');
  const rows=Object.create(null);
  for(const block of xml.split('<url>')){
    const slug=block.match(/<loc>https:\/\/www\.birdygrey\.com\/products\/([^<]+)<\/loc>/)?.[1];
    const match=slug?.match(/^(?:swatch-(.+?)-in-|(.+?)-swatch-)(.+)$/);
    if(!match)continue;
    const fabric=title((match[1]||match[2]).replace(/^swatch-/,''));
    if(/twill|suit|bundle/i.test(fabric))continue;
    const name=title(match[3]);
    const url=block.match(/<image:loc>(https:\/\/cdn\.shopify\.com\/[^<]+)<\/image:loc>/)?.[1].replaceAll('&amp;','&');
    if(!url && !prior[name])continue;
    const preview=prior[name]??{image:url+(url.includes('?')?'&':'?')+'width=240'};
    add(rows,name,fabric,preview.hex?{hex:preview.hex}:{image:preview.image});
  }
  return rows;
}

export async function fetchBirdy(prior){
  const res=await fetch('https://www.birdygrey.com/sitemap.xml',{signal:AbortSignal.timeout(45000)});
  if(!res.ok)throw Error('Birdy Grey HTTP '+res.status);
  return readBirdy(await res.text(),prior);
}
