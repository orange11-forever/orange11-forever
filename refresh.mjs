// Run in the repository root with the JSON response from profile.graphql.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const response = JSON.parse(readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, ''))
assert(!response.errors, 'Incomplete GitHub response')
const user = response.data.user
const pins = user.pinnedItems.nodes.filter(p => p.isPrivate === false)
const repos = user.repositories.nodes
// Keep Cairn featured even when all six native pin slots are in use.
const cairn = repos.find(r => r.nameWithOwner === 'orange11-forever/Cairn')
const featured = cairn && !pins.some(p => p.nameWithOwner === cairn.nameWithOwner)
  ? [...pins,cairn] : pins
const cal = user.contributionsCollection.contributionCalendar
const days = cal.weeks.flatMap(w => w.contributionDays)
assert(pins.length && repos.length === user.repositories.totalCount && days.length >= 365)
const date = days.at(-1).date
const hash = data => createHash('sha256').update(data).digest('hex').slice(0, 10)
// Direct raw URLs avoid GitHub's /raw/ redirect. Only changed assets get a new URL.
const assetURL = (file,data) => 'https://raw.githubusercontent.com/orange11-forever/orange11-forever/main/'+file+'?v='+hash(data)
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll('|', '&#124;')
const images = new Map()
const bg = '#0d1117', ink = '#f1f3ff', dim = '#acb6cc', mint = '#69e3c4'
const colors = ['#ffac62',mint,'#b39bff','#78baff','#ff91bc','#f4ce72','#76d9ed']
const mono = 'Consolas,Menlo,monospace', sans = 'Segoe UI,Arial,Microsoft YaHei,PingFang SC,sans-serif'
function rect(x,y,w,h,c,r=0){
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`
}
function text(x,y,value,size,c=ink,font=sans,weight=400){
  return `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${c}">${escape(value)}</text>`
}
function svg(file,w,h,label,content,style=''){
  const data = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<title>${escape(label)}</title>
<style>${style}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>
${content}
</svg>\n`
  images.set(file,data)
  return assetURL(file,data)
}
function sprite(pattern,x,y,scale,c){
  const d=pattern.split(' ').flatMap((row,j)=>[...row.matchAll(/1+/g)].map(run=>
    'M'+run.index+' '+j+'h'+run[0].length+'v1h-'+run[0].length+'Z')).join('')
  return `<path transform="translate(${x} ${y}) scale(${scale})" fill="${c}" d="${d}"/>`
}
const icons=[
  '0000110000 0011111100 1111111111 0111111110 1000110001 1111001111 0111111110 0001111000',
  '0000110000 0000110000 0001110010 0101010110 1111011101 0000011000 0000010000 0000000000',
  '0111001110 0101001010 0111001110 0010000100 0011111100 0010000000 0111000000 0101000000 0111000000',
  '0001111000 0000110000 0000110000 0001001000 0010000100 0111111110 0110111110 1111111111 0111111110',
  '0000110000 0011111100 0000110000 0001001000 0011001100 0111111110 1111111111 0011111100 0000110000',
  '1111111111 1000000001 1010000001 1001000001 1010011101 1000000001 1111111111 0000110000 0011111100',
  '0000110000 0001111000 0000000000 0011111100 0111111110 0000000000 0111111110 1111111111 1111111111'
]
// Approximate glyph widths, keeping English words together where possible.
function width(s){
  return [...s].reduce((n,c)=>n+(/[^\x00-\x7F]/.test(c)?1:/[il.,' :;|]/.test(c)?.29:/[MW@]/.test(c)?.92:/[A-Z]/.test(c)?.7:.55),0)
}
function wrap(s,limit){
  // Balance short Chinese descriptions instead of leaving one character alone.
  if(/^[\u3400-\u9fff]+$/u.test(s) && s.length>limit && s.length<=limit*2){
    const split=Math.floor(s.length/2)
    if(Math.max(split,s.length-split)<=limit)return [s.slice(0,split),s.slice(split)]
  }
  const lines = []
  let line = ''
  function add(token){
    if(width(token)>limit) return [...token].forEach(add)
    if(width(line+token)>limit && !'。，、”）'.includes(token)){
      if(line.trim()) lines.push(line.trim())
      line = ''
    }
    line += token
  }
  for(const token of s.match(/[a-zA-Z0-9+]+-?|./gu)||[]) add(token)
  if(line.trim()) lines.push(line.trim())
  return lines
}
// Prefer phrase boundaries in narrow cards. New descriptions still wrap automatically.
function mobileLines(s){
  const phrases=[
    '团队与智能体|共享的工作空间',
    '解决大模型/Agent 输出|不确定性，实现“过程轨迹|+ 最终结果”双重质量门禁',
    '本地 AI 模型观察与单变量|对照实验桌面工作台 ·|Local AI model|observation & controlled-|experiment desktop|workbench (Ollama × PyTorch)',
    'Astrisle：让 AI 智能体在|可交互的 3D 世界中工作、|协作与陪伴。',
    '单机、多语言、安全隔离的|竞赛判题系统 · A single-|machine, multi-language,|sandboxed competitive-|programming judge'
  ]
  const same=phrases.find(t=>t.replace(/[\s|]/g,'')===s.replace(/\s/g,''))
  return same?same.split('|'):wrap(s,12.6)
}
const cards = featured.map((p,i)=>{
  assert(/^[\w.-]+\/[\w.-]+$/.test(p.nameWithOwner))
  const slug = p.nameWithOwner.split('/')[1]
  const name = ({'agent-eval-harness':'Agent Eval Harness','Latent-Lab':'Latent Lab'})[slug] || slug
  const desc = (p.description||'').trim().replace(/\s+/g,' ')
  const wide = p===cairn && i%2===0
  const parts=(p.description||'').trim().split(/\s{2,}/)
  const lines = wide
    ? [53,27].map(limit=>parts.flatMap(s=>{
        if(width(s)<=limit || !s.includes(' · ')) return wrap(s,limit)
        const features=s.split(' · '), middle=Math.ceil(features.length/2)
        return [features.slice(0,middle).join(' · ')+' ·',features.slice(middle).join(' · ')]
          .flatMap(line=>wrap(line,limit))
      }))
    : [wrap(desc,25),mobileLines(desc)]
  return {p,name,desc,lines,i,wide}
})
function card(item,mobile){
  const {name,p,desc,lines,i} = item
  const pair = cards.slice(i-i%2,i-i%2+2)
  const rows = Math.max(2,...pair.map(c=>c.lines[mobile].length))
  const w = item.wide?(mobile?420:840):(mobile?210:415), h = (mobile?103:87)+21*rows
  const x = mobile?12:18, c = colors[i]
  const titleSize = Math.min(mobile?16:20,(w-62)/width(name))
  const lang = p.primaryLanguage
  let g = rect(0,0,w,h,bg)+rect(0,0,w,h,'#31394e',9)+rect(1,1,w-2,h-2,'#151a26',8)
  g+=rect(x,0,36,2,c)+sprite(icons[i],x,mobile?15:17,mobile?1.6:2.5,c)
  g+=text(mobile?36:56,mobile?29:36,name,titleSize,c,sans,700)
  if(!mobile){
    // A tiny skyline generated from the repository name.
    for(let j=0;j<10;j++){
      const height=3+3*(parseInt(hash(p.nameWithOwner)[j],16)%5)
      g+='<g opacity=".4">'+rect(w-66+j*5,34-height,3,height,c,1)+'</g>'
    }
  }
  lines[mobile].forEach((s,k)=>{
    g+=text(x,(mobile?55:63)+21*k,s,Math.min(14.5,(w-2*x)/width(s)),'#d3d9ec')
  })
  if(lang)g+=rect(x,h-26,10,10,lang.color||dim,5)+text(x+16,h-16,lang.name,14,dim)
  g+=sprite('0001000 0011100 1111111 0111110 0011100 0110110 0100010',w-58,h-28,1.8,'#efbe69')
  g+=text(w-39,h-16,p.stargazerCount,14,dim,mono)
  return svg('assets/pin-'+(i+1)+(mobile?'-small':'')+'.svg',w,h,name+' · '+desc,g)
}

function activity(){
  const active=days.filter(d=>d.contributionCount>0).length
  const stars=repos.reduce((sum,r)=>sum+r.stargazerCount,0)
  let streak=0,best=0
  for(const d of days){streak=d.contributionCount?streak+1:0;best=Math.max(best,streak)}
  let g=rect(0,0,870,354,bg)+text(13,28,'❯',20,mint)+text(39,28,'git log --stat',19,ink,mono,700)
  g+=rect(216,22,513,1,'#303543')+text(762,27,date,14,dim,mono)
  g+=rect(13,48,844,293,'#30394e',10)+rect(14,49,842,291,'#151a26',9)
  const metrics=[[repos.length,'public repos'],[stars,'stars'],[cal.totalContributions,'contributions'],[active,'active days'],[best,'best streak']]
  metrics.forEach(([num,label],i)=>{
    const x=43+162*i
    g+=text(x,87,num,26,colors[i],mono,700)+text(x,108,label,14,dim)
    if(i)g+=rect(x-23,71,1,35,'#32394e')
  })
  const bytes=new Map()
  for(const r of repos.filter(r=>!r.isFork)) for(const e of r.languages.edges)
    bytes.set(e.node.name,(bytes.get(e.node.name)||0)+e.size)
  const top=[...bytes].sort((a,b)=>b[1]-a[1])
  const sum=top.reduce((s,l)=>s+l[1],0)
  const langs=top.slice(0,4).concat([['Other',top.slice(4).reduce((s,l)=>s+l[1],0)]])
  // Reserve a dot, padding and a minimum gap for each label, in current rank order.
  const labels=langs.map(([name,n])=>name+' '+(n*100/sum).toFixed(1)+'%')
  const units=labels.map(label=>[...label].reduce((n,ch)=>n+(ch.codePointAt(0)>127?1:0.6),0))
  const totalUnits=units.reduce((a,b)=>a+b,0)
  const fontSize=Math.min(13.5,(790-14*langs.length-20*(langs.length-1))/totalUnits)
  const gap=(790-14*langs.length-fontSize*totalUnits)/Math.max(1,langs.length-1)
  let x=40, start=40
  langs.forEach(([,n],i)=>{
    const c=['#78baff','#b39bff','#ff91bc','#f0cd73','#8391aa'][i]
    const w=790*n/sum
    g+=rect(x,126,Math.max(0,w-2),7,c,2);x+=w
    const length=units[i]*fontSize
    g+=rect(start,150,8,8,c,4)
    g+=text(start+14,159,labels[i],fontSize,dim,mono)
      .replace('<text ',`<text textLength="${length}" lengthAdjust="spacingAndGlyphs" `)
    start+=14+length+gap
  })
  // Visit each week's busiest day. Move vertically first, then advance a week.
  const grid=['#252e42','#433d76','#6b56b8','#a186f2','#dbc9ff']
  const squares=grid.map(()=>'')
  const route=[]
  const weeks=cal.weeks.slice(-53)
  let y=3,month=''
  weeks.forEach(({contributionDays:week},col)=>{
    const peak=week.reduce((a,b)=>a.contributionCount>=b.contributionCount?a:b)
    const target=peak.contributionCount?week.indexOf(peak):Math.min(y,week.length-1)
    while(y!==target){route.push([col,y]);y+=Math.sign(target-y)}
    route.push([col,y])
    week.forEach((d,row)=>{
      const level=['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE'].indexOf(d.contributionLevel)
      squares[Math.max(0,level)]+='M'+(42+15*col)+' '+(204+15*row)+'h8v8h-8Z'
    })
    const m=week[0].date.slice(5,7)
    if(m!==month && col<52 && col>0){
      g+=text(40+15*col,193,'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[+m-1],12,dim,mono)
    }
    month=m
  })
  // A rounded 4px outline around an 8px square gives the original 12px cell.
  squares.forEach((d,i)=>{
    if(d)g+=`<path fill="${grid[i]}" stroke="${grid[i]}" stroke-width="4" stroke-linejoin="round" d="${d}"/>`
  })
  g+=text(40,325,'Last 12 months',12,dim,mono)+text(662,325,'Less',12,dim,mono)+text(799,325,'More',12,dim,mono)
  grid.forEach((c,i)=>g+=rect(703+17*i,315,11,11,c,2))
  const seq=route.concat(Array(13).fill([-5,0]))
  const frames=seq.map(([x,y],i)=>(i*100/seq.length).toFixed(4)+'%{transform:translate('+x*15+'px,'+y*15+'px)}').join('')
  const style='.snake{animation:run '+seq.length*.14+'s steps(1) infinite}@keyframes run{'+frames+'}'
  g+='<defs><clipPath id="board"><rect x="-3" y="-3" width="797" height="109"/></clipPath></defs><g transform="translate(40 202)"><g clip-path="url(#board)">'
  for(let i=0;i<11;i++){
    const [sx,sy]=route[i+15]
    g+='<g class="snake" transform="translate('+15*sx+' '+15*sy+')" style="animation-delay:-'+((i+15)*.14).toFixed(2)+'s">'
    g+=rect(0,0,13,13,i<3?'#c77a48':'#ffac62',3)
    if(i===10)g+=rect(-1,-1,15,15,'#ffbe78',3)+rect(8,1,3,3,bg)+rect(8,9,3,3,bg)+rect(14,5,5,2,'#ff91bc')
    g+='</g>'
  }
  return svg('assets/activity.svg',870,354,'Public GitHub activity · '+date,g+'</g></g>',style)
}
const header=file=>assetURL(file,readFileSync(file))
const picture=(large,small,label,w)=>`<picture><source media="(max-width: 600px)" srcset="${small}"><img width="${w}%" src="${large}" alt="${escape(label)}"></picture>`
const title='Haoran Chu · orange11-forever · C++, Python, TypeScript, React, PyTorch, Linux, FastAPI, PostgreSQL, Git, Electron, Three.js, Docker.'
let md=picture(header('assets/profile.svg'),header('assets/mobile.svg'),title,100)+'\n\n'
for(const item of cards){
  const img=picture(card(item,0),card(item,1),item.name+' · '+item.desc,item.wide?99:49)
  md+='<a href="https://github.com/'+item.p.nameWithOwner+'">'+img+'</a>'+(item.i%2?'\n\n':' ')
}
md=md.trimEnd()+'\n\n<img width="100%" src="'+activity()+'" alt="'+date+' · '+cal.totalContributions+' contributions in the past year · language percentages by bytes in public non-fork repositories">\n'
for(const [file,data] of images)writeFileSync(file,data)
writeFileSync('README.md',md)
console.log(date, cards.length,'featured projects,',cal.totalContributions,'contributions')
