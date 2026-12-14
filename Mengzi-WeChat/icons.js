'use strict'

// 小图标使用同一份点阵调色板，按需绘入纹理图集。
const colours = {
  X:'#1d193a',W:'#fffefa',w:'#cde7ff',B:'#4697fa',b:'#2444ad',C:'#78fbff',c:'#13bad7',
  Y:'#ffe040',A:'#fff9a8',y:'#ff9725',o:'#be4a18',R:'#fa3446',r:'#ac1749',P:'#ff997e',
  L:'#79f898',G:'#22c574',g:'#138563',D:'#484b80',d:'#9294c2',p:'#ffe0ac',h:'#723e36',
  v:'#9152ed',V:'#f5abff',t:'#7641ac'
}
const pixels = {
  globe:[
    '....WWWWW....','..WW..W..WW..','.W..W...W..W.','.W.W.....W.W.',
    'W..W.....W..W','W..W.....W..W','WWWWWWWWWWWWW','W..W.....W..W',
    'W..W.....W..W','.W.W.....W.W.','.W..W...W..W.','..WW..W..WW..','....WWWWW....'
  ],
  check:['.........XX','........XXX','.......XXX.','XX....XXX..','XXX..XXX...','.XXXXXX....','..XXXX.....','...XX......'],
  fist:[
    '......XXX.......',
    '...XXXWWPXXXX...',
    '..XWWPXPpXWWPX..',
    '..XWppXppXpppXX.',
    '..XpppXppXppXWpX',
    '.XXPPPXPPXPPXppX',
    'XWpXXXXXhXhhXPPX',
    'XppppppPXPPPXXX.',
    'XPPXXXXXXppppPX.',
    '.XPpppppppppPPX.',
    '..XPPppppppPPX..',
    '...XXXXXXXXXX...',
    '...XWPRRRRRrX...',
    '...XRRRRRrrrX...',
    '...XXXXXXXXXX...'
  ],
  heartLife:['.XXX...XXX.','XPPPX.XPPPX','XPWWPXPRRRX','XWRRRRRRRRX','XRRRRRRRRrX','XRRRRRRRrrX','.XRRRRRrrX.','..XRRRrrX..','...XRrrX...','....XrX....','.....X.....'],
  star:['.....XX.....','....XWYX....','....XAYX....','...XAAYyX...','XXXAYYYYyXXX','XWYYYYYYYYyX','.XAYYYYYYyX.','..XYYYYYyX..','..XYYYYYyX..','.XYYYyyYyyX.','.XYyXXXXyyX.','.XX......XX.'],
  plane:['..........XXXX','.......XXXWWBX','....XXXWWWWBX.','.XXXWWWWwwBX..','XWWWWWwBBwX...','.XXWwBBwwBX...','...XBWWWwX....','...XBwwWwX....','...XbBXwX.....','...XBX.X......','...XX.........'],
  bolt:['......XXXXXX.','.....XWAAAYX.','.....XWAAYX..','....XWAAYX...','...XWAAYX....','..XWAAYXXXXXX','.XWAYYYYYyyX.','.XXXXYYyyyX..','....XYYoyX...','...XYYyyX....','...XYyyX.....','..XYyyX......','..XyyX.......','.XyyX........','.XXX.........'],
  speaker:['..........XX....','........XXRX..Y.','......XXWwrX.Y..','..XXXXWWWwRX....','.XWWXWWWWwRX..YY','XBBBXWWWWwRX....','XbbBXwwwwdRX..YY','.XXXXXXdddRX....','...XrRXXXdrX.Y..','...XrRX..XXX..Y.','...XrrX.........','...XXXX.........'],
  ball:['....XXXXXX....','..XXyPyXyyXX..','.XyyWyXyyXyoX.','.XPyyXyyXyyOX.','XWyyyXyXyyyyoX','XPyyXyXyyyyyoX','XyyXXXXXXXXyyX','XXXyyXyXyyyXXX','XyyyXyyyXyyooX','XyyXyyyyXyoooX','.XXyyyyyoXooX.','.XyooooooXooX.','..XXooooooXX..','....XXXXXX....'].map(r=>r.replace(/O/g,'o')),
  speed:['.XXX...XXXX....','XWwXX.XWRRRX...','.XWwwXXPRrrX...','XWWWwXRrrRRXX..','.XwwXRRWWRRRX..','..XXRRRRWWRrX..','...XRRRWWRRrXX.','..XPRRWWRRRRrrX','.XPRRRRRrrrrrrX','XWWWWWWWWWWWWWX','XwwwwwwwwwwwwwX','.XXXXXXXXXXXXX.'],
  power:['XX........XX','XRX......XRX','XRRX....XRRX','.XRRX..XPrX.','.XrRRXXPrX..','..XrRPPrrX..','...XXRRXX...','...XrRrX....','..XRRXrrX...','.XRRrXXrX...','.XrXrX.XX...','XX.XX.......'],
  magnet:['XXXXX...XXXXX','XWWWX...XWWWX','XwwwX...XwwwX','XXXXX...XXXXX','XWPRX...XRRrX','XWPRX...XRRrX','XWPRX...XRRrX','XPPRXX.XXRRrX','XRRRRXXXRRRrX','.XRRRRRRRrrX.','..XRRRRRrrX..','...XXrrrXX...','.....XXX.....'],
  heart:['..XXXXXXXX..','..XWBBBBBX..','..XWWWWWXX..','.XWWWWWWwwX.','XWWWWWWWwwwX','XBBBBBBBBbbX','XWWWWWWWWwwX','XWWRRWRRWwwX','XWWRRRRRWwwX','XWWWRRRWWwwX','XWWWWRWWWwwX','XWWWWWWWWwwX','XBBBBBBBBbbX','XwwwwwwwwwwX','.XXXXXXXXXX.'],
  regen:[
    '..XXXX...XXXX..','.XWLLGX.XLLGGX.','XWLLLLGXLLLGGgX','XWLLLLWWWLLGGgX','XLLLLLWWWLLGGgX',
    'XLLLWWWWWWWGGgX','.XLLWWWWWWWGgX.','..XGWWWWWWWgX..','...XGGWWWGgX...','....XGWWWgX....','.....XGGgX.....','......XgX......','.......X.......'
  ],
  leech:[
    '......X......','.....XRX.....','....XPRRX....','....XPRRX....','...XPWRRrX...','..XPWRRRrrX..',
    '.XPWWRRRRrrX.','XPPWRRRRRRrrX','XPRRRRRRRRrrX','XRRRRRRRRrrrX','XRRRRRRRrrrtX','.XRRRRrrrrtX.','..XrrrrrttX..','...XXtttXX...','.....XXX.....'
  ],
  guard:[
    '......XXX......','...XXXAYYXXX...','XXXAAYYYYYyyXXX','XAYYYXXXXXYYYYX','XAYXXwCCCBXXYyX',
    'XAYXwCCWBBbXYyX','XYYXCCWWWbbXYyX','XYYXCWWWWWbXYyX','.XYXBbWWWbXYyX.','.XYyXBbWbbXyyX.',
    '..XYyXbbbXyyX..','...XYyXbXyyX...','....XYYYyyX....','.....XXyXX.....','.......X.......'
  ],
  gem:['..XXXXX..','.XWWWCCX.','XWWCCCCcX','XWCCWBbcX','XCCWCCBbX','XcCWCBBbX','XccCBBbbX','.XbbbbbX.','..XXXXX..'],
  ruby:['..XXXXX..','.XWWWVVX.','XWWVVVVvX','XWVVWVvtX','XVVWVVvtX','XvVWVvttX','XvvVvtttX','.XtttttX.','..XXXXX..'],
  amber:['..XXXXX..','.XWWAAYX.','XWWAAYYyX','XWAYWYYyX','XAYWYYyoX','XYYWYYyoX','XyYYYyooX','.XyoooX..','..XXXX...'],
  book:['..XXXX.XXXX..','.XWWWWXWWWwX.','XBXWWWXWWWXBX','XBXWddXdwwXBX','XBXWWWXWWWXBX','XBXWddXddwXBX','XBXWWWXWWWXBX','XBXXXXXwXXXBX','XBBBBBxBBBBBX'.toUpperCase(),'.XXXXXbXXXXX.','......X......'],
  trophy:['..XXXXXXXXX..','XXXWYYYYyyXXX','XWXWYYYYyyXyX','XYXAYYYYyyXyX','XYXAYYAYyyXoX','.XyXYYYYyXyX.','..XXXYYyXXX..','.....XYX.....','....XYYyX....','...XYYYYyX...','..XXXXXXXXX..','..XhooooohX..','..XXXXXXXXX..'],
  cap:['.....XXX.....','...XXBBbXX...','.XXBBBBBbbXX.','XCCBBBBBBbbbX','.XXCCBBbbXXyX','..XBbXXXbbXyX','..XBBBBBbbXyX','...XXBBbXX.YY','.....XXX.....'],
  skull:['...XXXXXXX...','..XgggLLLgX..','.XgLLLGGLGgX.','.XLLLLLGGGgX.','XLXXXLGLXXXgX','XGXWXXGXXWXgX','XGGXXGGGXXGgX','.XGGGGGGGggX.','..XgXWXWXgX..','..XgXXwXXgX..','...XgggggX...','....XXXXX....'],
  die:['..XXXXXXXXXX..','.XWWWWWWWWWwX.','XWWWWWWWWWWwwX','XWWXXWWWWXXwwX','XWWXXWWWWXXwwX','XWWWWWWWWWWwwX','XWWWWWRRWWWwwX','XWWWWWRRWWWwwX','XWWWWWWWWWWwwX','XWWXXWWWWXXwwX','XWWXXWWWWXXwwX','XwwwwwwwwwwddX','.XddddddddddX.','..XXXXXXXXXX..'],
  orb:['...ttttt...','..tvVVVvt..','.tvVWWWVvt.','tvVWWWWWVvt','tVWWWVWWWVt','tVWWVVVWWVt','tVWWWVWWWVt','tvVWWWWWVvt','.tvVWWWVvt.','..tvVVVvt..','...ttttt...'],
  wings:['WWW....WWW....','WWWW...WWWW...','.WWWW...WWWW..','..WWWW...WWWW.','...WWWW...WWWW','...WWWW...WWWW','..WWWW...WWWW.','.WWWW...WWWW..','WWWW...WWWW...','WWW....WWW....'],
  play:['XX.......','XXX......','XXXXX....','XXXXXXX..','XXXXXXXXX','XXXXXXX..','XXXXX....','XXX......','XX.......'],
  full:['WWWW...WWWW','W.........W','W.........W','W.........W','...........','...........','...........','W.........W','W.........W','W.........W','WWWW...WWWW'],
  pause:['WWW...WWW','WWW...WWW','WWW...WWW','WWW...WWW','WWW...WWW','WWW...WWW','WWW...WWW','WWW...WWW','WWW...WWW','WWW...WWW'],
  audio:['.....W....W..','....WW..W..W.','...WWW...W..W','WWWWWW...W..W','WWWWWW...W..W','WWWWWW...W..W','WWWWWW...W..W','...WWW...W..W','....WW..W..W.','.....W....W..'],
  muted:['.....W.......','....WW.......','...WWW..R...R','WWWWWW...R.R.','WWWWWW....R..','WWWWWW....R..','WWWWWW...R.R.','...WWW..R...R','....WW.......','.....W.......'],
  close:['WW.....WW','WWW...WWW','.WWW.WWW.','..WWWWW..','...WWW...','..WWWWW..','.WWW.WWW.','WWW...WWW','WW.....WW'],
  right:['WW....','WWW...','.WWW..','..WWW.','...WWW','...WWW','..WWW.','.WWW..','WWW...','WW....'],
  arrow:['....WW....','...WWWW...','..WWYYWW..','.WWYYYYWW.','WWYYYYYYWW','WYYYYYYYYW','WWWYYYYWWW','..WYYYYW..','..WYYYYW..','..WWWWWW..'],
  shine:['...W...','...W...','..WWW..','WWWWWWW','..WWW..','...W...','...W...']
}
function makeIcons(canvas) {
  const ids=Object.keys(pixels), tex=canvas(256,Math.ceil(ids.length/16)*16), g=tex.getContext('2d'), cache={}
  ids.forEach((id,i)=>{
    const a=pixels[id],x=(i%16)*16,y=(i>>4)*16
    const width=Math.max.apply(null,a.map(k=>k.length))
    cache[id]={x,y,w:width,h:a.length}
    a.forEach((r,j)=>{
      for(let k=0;k<r.length;k++){
        const c=colours[r[k]]
        if(c){g.fillStyle=c;g.fillRect(x+k,y+j,1,1)}
      }
    })
  })
  return (ctx,id,x,y,size,angle)=>{
    const a=cache[id]
    if(!a) return
    const k=size/Math.max(a.w,a.h),w=a.w*k,h=a.h*k
    if(angle){ctx.save();ctx.translate(x,y);ctx.rotate(angle);x=y=0}
    ctx.drawImage(tex,a.x,a.y,a.w,a.h,x-w/2,y-h/2,w,h)
    if(angle) ctx.restore()
  }
}
module.exports={makeIcons}
