'use strict'

// 所有点阵以脚底中线为横轴原点。每个部件独立描边，动作帧只在初始化时装入图集。
const ink = '#20182f'
const paint = {
  '#': ink, W:'#fffdf1', w:'#d5e7ff', v:'#8e9cce', V:'#484c82', N:'#2b2957',
  Y:'#ffe05c', y:'#ffab29', o:'#d26024', O:'#773234', A:'#fff8a8',
  R:'#ff3944', r:'#bf1842', q:'#781736', P:'#ff9280',
  B:'#2688f5', b:'#3454bd', d:'#223376', t:'#71d4ff',
  S:'#ffdb9b', s:'#ffab65', f:'#d26843', c:'#ff7361',
  C:'#71312b', a:'#a44122', h:'#da5b24', H:'#ff8e30', j:'#ffcb61',
  Z:'#9ee881', z:'#5abe7c', e:'#379172', E:'#20565a', L:'#deffab',
  I:'#4f285c', i:'#9b46bf', u:'#62319c', l:'#e685ff'
}

function pixels () {
  const left = 32
  const pix = []
  function put (x, y, color) {
    if (x < -32 || x >= 32 || y < 0 || y >= 64) throw new RangeError('sprite bounds ' + x + ',' + y)
    pix[y * 64 + x + left] = color
  }

  function stamp (x, y, rows, palette, border) {
    if (!palette) palette = paint
    if (border !== false) {
      for (let i = 0; i < rows.length; i++) {
        const line = rows[i]
        for (let j = 0; j < line.length; j++) {
          if (line[j] === '.') continue
          put(x+j-1, y+i, ink)
          put(x+j+1, y+i, ink)
          put(x+j, y+i-1, ink)
          put(x+j, y+i+1, ink)
        }
      }
    }
    for (let i = 0; i < rows.length; i++) {
      const line = rows[i]
      for (let j = 0; j < line.length; j++) {
        const mark = line[j]
        if (mark !== '.') {
          if (!palette[mark]) throw new Error('unknown color ' + mark)
          put(x+j, y+i, palette[mark])
        }
      }
    }
  }
  return { pix, stamp }
}

// 萌子。头发向后梳起，校服上的红领巾、蓝色袖边和金星校徽单独上色。
const character = Object.assign({},paint,{
  D:'#211d32', K:'#35324c', k:'#504a66', G:'#79728e', g:'#b3a9be',
  F:'#fff1cf', S:'#ffdfb0', s:'#ffb480', f:'#c76854', c:'#ff8877'
})
const ponytail = [
  '.....KKKKK.',
  '...KKkkkkKK',
  '..KkkGggkkK',
  '.KkGGkkKKKK',
  '.KkGkkKKDD.',
  '.KkkkKKD...',
  '.KkKKKD....',
  '.KKKKKD....',
  '.KKKKKD....',
  '.KkKKKD....',
  '.KkkKKD....',
  '.KkKKD.....',
  'KKKKKD.....',
  'KDKKD......',
  '..DD.......'
]
const flowing = [
  '.........KKKKK.',
  '.......KkkkkkKK',
  '......KkGGGkkkK',
  '.....KkGgkkKKKK',
  '....KkkkKKKKDD.',
  '...KkkkKKKKD...',
  '.KKkkkKKKDD....',
  'KKGkKKKKD......',
  '.KKKKKDD.......',
  '.KKKDD.........',
  'DKD............'
]
const raised = [
  '.........KKKKK....',
  '.......KkkGGkkKK..',
  '.....KKkGGkkKkkKK.',
  '..KKKkkGkkKKKKKKKD',
  '.KkkGGkkKKKKDDDDD.',
  'KKkkkkKKKKDD......',
  '..KKKKKDD.........',
  '.KKKDDD...........',
  'DD................'
]
const hairband = ['.PRRR','.RPRR','.RRr.','RRr..','rr...']
const mengzi = [
  '........KKKKKKK.......',
  '.....KKKkkkkkkKKKK....',
  '....KkkkGGkGGkkkkKK...',
  '..KKkkGGkkkkKkGGkkKK..',
  '.KKkGGkkKKKKKKkkGGkKK.',
  '.KkGkkKKKDDssDDKKkkkK.',
  'KkGkKKDDssSSSSssDKKkKD',
  'KkkKKDsSSSFFFFFFssDKKD',
  'KkkKDsSSSSSSSSSSSSsDKD',
  'KkKKsSSSSSSSSSSSSSSsKD',
  'KKKDsSSSCCCSSSSSSCCCsD',
  'DKKDsSSCSSSSSSSSSSSSCs',
  'DKKDsSSSSSSSSSSSSSSSSs',
  'DKDsSS#####SSSSSS####s',
  'DssfsSS#WW##SSSS#WW##s',
  'sSfsSSS#W###SSSS#W###s',
  'sffsSSS#CC##SSSS#CC##s',
  '.ssfsSSSaCCSSSSSSCCaSs',
  '..DDsScccSSSSSsSSScccs',
  '...DsSSSSSSCSSSSCSSs..',
  '....ssSSSSSSCCCCSSSs..',
  '......ssSSSSSSSSSss...',
  '........sssssssss.....'
]
const backpack = [
  '.yyyo..',
  'yAYYYy.',
  'Yyyyyyo',
  'YAYYYyo',
  'yYWWYyo',
  'yyYYYyo',
  'oyyyyo.',
  '.oooo..'
]
const jacket = [
  '...bwwwwwwwb..',
  '..tWWWWRWWWWB.',
  '.wWWWrRWWrWWwb',
  'wWWWwRRwRRwWWB',
  'wWWWWWrrRWWWWB',
  'wWWWWWwRRWbybB',
  'vwWWWWWrrWYYYw',
  '.wWWWWRRRrbybw',
  '.vwwWWRrRrwWWv',
  '.dbwwwvwrRvwb.',
  '.dbbbddbbbbbd.'
]
const shoe = [
  '.wwv..',
  '.RWr..',
  'RWRRRr',
  'rRRrrr',
  'wwWWWW'
]
const fist = [
  '..SSs',
  '.SSSs',
  '.sssf',
  '..ff.'
]
const steps = [
  [3,0,-6,0,0,0,0],
  [5,0,-8,-2,1,1,-1],
  [6,-1,-9,-4,2,1,-2],
  [4,-2,-6,-4,1,1,-1],
  [1,-1,-3,-2,0,0,0],
  [-4,-2,3,0,-1,1,-1],
  [-8,-4,5,-1,-2,1,-2],
  [-6,-4,4,-2,-1,1,-1],
  [-2,-2,1,-1,0,0,0]
]
// 每一类配色都保留高光、中间色和阴影，切换造型不影响丧尸和老师。
const skins = [
  ['暖杏', character.S, character.F, character.s, character.f, character.c],
  ['雪桃','#ffe5d9','#fff8f1','#ffb7a5','#b56757','#ff948f'],
  ['蜜糖','#ffc587','#ffdbab','#ed925e','#b55639','#fa7550'],
  ['小麦','#d98d60','#eaa976','#c16d4a','#954434','#e36148'],
  ['可可','#a3614d','#bf7d5e','#884a40','#6e3136','#ce5e54']
]
const dyes = [
  ['墨黑',character.K,character.D,character.k,character.G,character.g],
  ['栗棕','#803431','#4c1c2e','#a84a35','#d9774d','#ffad63'],
  ['蜂蜜','#ec8929','#99422a','#fcae35','#ffe05f','#fff0a5'],
  ['樱粉','#de437c','#822557','#f4759a','#ffacc1','#ffe0df'],
  ['葡萄','#7742ae','#382166','#9b64dd','#bc97ff','#ebceff'],
  ['湖蓝','#155b7c','#162c54','#168aa2','#58cbd4','#9cf9f5']
]
const outfits = [
  ['校服',paint.W,paint.w,paint.v,paint.B,paint.b,paint.d],
  ['晴空','#4fc5ff','#168ee9','#1462c9','#ffffff','#1d3885','#152761'],
  ['橘子','#ffb52f','#fa7915','#b44a1a','#fffbea','#a6411e','#712037'],
  ['青柠','#80ebbb','#21bd99','#149c8f','#fffbea','#117974','#194d56'],
  ['莓果','#ffa4d1','#ff5e9c','#d53573','#fffbea','#a9235e','#651435'],
  ['夜跑','#49496d','#39375d','#252449','#ffe165','#ffb12e','#231e36']
]
const labels = names => names.map(name=>({name}))
const chips = list => list.map(row=>({name:row[0],color:row[1]}))
const lookOptions = [
  {id:'face', name:'脸型', items:labels(['圆脸','瓜子脸','团子脸','方脸'])},
  {id:'eyes', name:'眼型', items:labels(['星眸','笑眼','热血','豆豆','眼镜'])},
  {id:'skin', name:'肤色', items:chips(skins)},
  {id:'hair', name:'发型', items:labels(['高马尾','短发','丸子头','双马尾','齐耳发'])},
  {id:'dye', name:'发色', items:chips(dyes)},
  {id:'outfit', name:'服装', items:chips(outfits)}
]
const cheeks = [
  null,
  [
    '..DDsSfSfSSSSSsSSfSfs.',
    '....sSScSSSSSSCCCSSs..',
    '.....sSSSSSCCCSSSSs...',
    '.......sSSSSSSSSs.....',
    '.........sSSSSs.......',
    '..........ssss........'
  ],
  [
    '..DsSccccSSSSSsSSSccccs',
    '..DsSccccSS#######Scccs',
    '...sSSSSSSS#WWWWW#SSSSs',
    '....sSSSSSSS#RRR#SSSSs.',
    '.....ssSSSSSS###SSSSs..',
    '.......sssssssssssss...'
  ],
  [
    '..DDsSSSsSfSSSsSSfSsSs.',
    '...DsSsfSSSSSSSSSSSsSs.',
    '...DsSSSSSSSCCCCCSSSSs.',
    '...DsSSSSSSSSSSSSSSSSs.',
    '....sSSSSSSSSSSSSSSSs..',
    '.....sssssssssssssss...'
  ]
]
const eyes = [
  null,
  [
    'SCCCSSSSSSSCCCS',
    'CSSSCSSSSSCSSSC',
    'SSSSSSSSSSSSSSS',
    'SSSSSSSSSSSSSSS',
    'SS##SSSSSSSS##S',
    'S####SSSSSS####',
    '##SS##SSSS##SS#',
    'ccccSSSSSSScccc'
  ],
  [
    'SSSSSSSSSSSSSSS',
    '#SSSSSSSSSSSSS#',
    'S###SSSSSSS###S',
    'SSSS#SSSSS#SSSS',
    '######SSS######',
    'SW#W##SSS#W##WS',
    'SW#C##SSS#C##WS',
    'S####SSSSS####S'
  ],
  [
    'SSSSSSSSSSSSSSS',
    'SCCCSSSSSSSSCCS',
    'SSSSSSSSSSSSSSS',
    'SSSSSSSSSSSSSSS',
    'SS##SSSSSSSS##S',
    'S####SSSSSS####',
    'SS##SSSSSSSS##S',
    'SSSSSSSSSSSSSSS'
  ],
  [
    'SCCCSSSSSSSSCCS',
    'SSSSSSSSSSSSSSS',
    '#####SSSSS#####',
    'tSSSS#SSS#tSSSS',
    'wS##S#####wS##S',
    'SS##S#SSS#SS##S',
    'SSSSS#SSS#SSSSS',
    '#####SSSSS#####'
  ]
]
// 性别单独保存，六组外观选项完全共用。只在没有指定发型时选默认短发。
const teamPack = Object.assign({},paint,{A:'#d0faff',Y:'#55d9ff',y:'#137de1',o:'#2546a0'})
const teamJacket = [
  '...bwwwwwwwb..',
  '..bWWWWRWWWWb.',
  '.wBWWrRWWrWWBb',
  'bBBbwRRwRRwbBB',
  'BBBBWWrrRWWBBB',
  'wwBBWWwRRWbybb',
  'vwBWWWwrrWYYYb',
  '.wBWWWRRRrbybb',
  '.vbWWWwRrwWWbv',
  '.dbwwwvwrRvwb.',
  '.dbbbddbbbbbd.'
]
const crewCut = [
  '.....K........K...K....K.',
  '.....KK..K..KKK..KK..KKK.',
  '..K..KkKKkKKkkKkKkKKKkKK.',
  '..KKKkkkGkkkkGGkkkkkGkKD.',
  'KKKkkGGGkkGGGkkkGGGkkKDKK',
  '.KKkGkkKKkkkKKkkkKKKKKKD.',
  'KKkkkKKKKKKKKKKKKKDDDD...',
  '.KKKKKDDD..DDDKKD........',
  'KKKKKD........DD.........',
  '.KKKKD...................',
  '..KKD....................'
]
const brightEyes = [
  'KKKSSSSSSSSSKKK',
  'SSKKSSSSSSSKKSS',
  'SSSSSSSSSSSSSSS',
  'S####SSSSSS####',
  'SW#W#WSSSSW#W##',
  'SW###WSSSSW###W',
  'SW#C#WSSSSW#C#W',
  'SSCCSSSSSSSSCCS'
]
function teamFace (face,choice) {
  const brow = choice.eyes===2 ? ['KKSSSSSSSSSSSKK','SKKKSSSSSSSKKKS'] :
    ['SKKKKSSSSSSKKKK','SSSSSSSSSSSSSSS']
  const features = choice.eyes ? brow : brightEyes
  features.forEach((row,i)=>{
    const base=face[i+10]
    face[i+10] = base.slice(0,6)+row+base.slice(21)
  })
  if (!choice.face) {
    face[18]='..DDsSfSfSSSSSsSSSfSfs'
    face[19]='...DsSSSSSS######SSSs.'
    face[20]='....sSSSSSSS#WW#SSSSs.'
    face[21]='.....ssSSSSSS##SSSss..'
    face[22]='.......sssssssssss....'
  }
}
function makeLook (value) {
  const choice = {gender:value && value.gender===1 ? 1 : 0}
  for (let i=0;i<lookOptions.length;i++) {
    const option = lookOptions[i]
    const n = value && value[option.id]
    const defaultValue = option.id==='hair' ? choice.gender : 0
    choice[option.id] = Number.isInteger(n) && n>=0 && n<option.items.length ? n : defaultValue
  }
  const [,S,F,s,f,c] = skins[choice.skin]
  const [,K,D,k,G,g] = dyes[choice.dye]
  const [,W,w,v,B,b,d] = outfits[choice.outfit]
  const head = Object.assign({},character,{S,F,s,f,c,K,D,k,G,g})
  if (choice.skin>2) { head.C='#471c31'; head.a='#6a2e33' }
  const coat = Object.assign({},paint,{W,w,v,B,b,d})
  const pants = choice.outfit===5 ? Object.assign({},paint,{B:W,b:w,d}) : Object.assign({},paint,{b,d})
  const rear = Object.assign({},pants,{b:d,B:b})
  const hands = choice.skin ? head : paint
  const face = mengzi.slice()
  if (choice.face) face.splice(18,5,...cheeks[choice.face])
  if (choice.eyes) {
    eyes[choice.eyes].forEach((row,i)=>{
      const base = face[i+10]
      face[i+10] = base.slice(0,6) + row + base.slice(21)
    })
    if (choice.eyes===4) {
      for (let i=13;i<=16;i++) face[i] = face[i].slice(0,5)+'#'+face[i].slice(6,21)+'#'
      face[14] = face[14].slice(0,3)+'###'+face[14].slice(6)
    }
  }
  if (choice.gender) teamFace(face,choice)
  const uniform = choice.gender ? teamJacket : jacket
  const pack = choice.gender ? teamPack : paint
  return {choice,head,coat,pants,rear,hands,face,uniform,pack}
}
const original = makeLook()
const bun = [
  '..KkkkkK..',
  '.KkGGkkKK.',
  'KkGgkKKkKD',
  'KkGkKDDKkD',
  'KkkKDKKkkD',
  '.DKDKkkKDR',
  '..DKkKDrR.',
  '....rRRR..'
]
const short = [
  '..........KKK......K....',
  '....K...KKkkKKKK..KK....',
  '....KKKKkkkGGkkKKKkKK..K',
  '..KKkkGGkkGkkkGkkkkKkkKK',
  '.KKKkGkKKKKkkkKKkKKKKKKD',
  'KKkkGkkKKDKKKkKKKKDKKKD.',
  '.KKkkKKKD.DKKKKKKD.DKD..',
  'KKKKKKKD...DDKKKD...D...',
  '.KKKKKD......DDDD.......',
  '..KKKD.........D........'
]
const bobBack = [
  '...KKKKKKKKKKKKKKKKKKKK.',
  '..KKKKKKKKKKKKKKKKKKKKKK',
  '..KKKKKKKKKKKKKKKKKKKKKK',
  '.KKKKKKKKKKKKKKKKKKKKKKK',
  '.KKKKKKKKKKKKKKKKKKKKKKK',
  '.KKKKKKKKKKKKKKKKKKKKKKK',
  '.KKKKKKKKKKKKKKKKKKKKKKK',
  '.KKKKKKKKKKKKKKKKKKKKKKK',
  '.KKKKKKKKKKKKKKKKKKKKKKK',
  '.KKKKKKKKKKKKKKKKKKKKKKK',
  'KKKKKKKKKKKKKKKKKKKKKKKK',
  'KKKKKKKKKKKKKKKKKKKKKKKK',
  'DDKDKDKDKDKDKDKDKDKDKDKD'
]
const fringe = [
  '.KkGGkkkkKkkGGGkKK.',
  'KKkkkKKkKKkkkkKKKKK',
  'KkkKKKKKKKKKKKKKKKK',
  'KkKKKKKKKKKKKKDKKKK',
  'KKKKKDKKKKKDKKDKDKK',
  'KKKD..DDDDD.DD.D.DD',
  'KKKD...............',
  'KKKD...............'
]
const sideLock = [
  '.KkKKD','KkGkKD','KkGkKD','KKkkKD','KKkKKD','KKKKD.','KKKKD.','DKKKD.','DKKKD.','DKKD..','DKKD..','DDD...'
]
const twin = [
  '...KKKK..',
  '.KKkGGkK.',
  '.KkGkkkKD',
  'KkGkKKKDD',
  'KkkKKKD..',
  'KKkKKD...',
  'KKkKKD...',
  'KKKKKD...',
  'KKKKKD...',
  '.KKKKK...',
  '.DKKKKD..',
  '.DKKKkKD.',
  '..DKKKKKD',
  '....DDDD.'
]
const twinR = twin.map(row=>row.split('').reverse().join(''))
function hairstyle (stamp,frame,x,y,look) {
  const p = look.head
  const hair = look.choice.hair
  if (hair===0) {
    if (frame===0) stamp(x-20,7+y,ponytail,p)
    else if (frame%4<2) stamp(x-22,7+y,flowing,p)
    else stamp(x-25,6+y,raised,p)
    stamp(x-13,7+y,hairband)
  } else if (hair===2) {
    stamp(x-14,3+y,bun,p)
    stamp(x-11,8+y,hairband)
  } else if (hair===3) {
    const shift = frame ? (frame%4 < 2 ? -1 : 1) : 0
    stamp(x-18+shift,12+y+shift,twin,p)
    stamp(x+10+shift,12+y-shift,twinR,p)
    stamp(x-12,12+y,['RPR','RRR','RRr'])
    stamp(x+10,12+y,['RPR','RRR','RRr'])
  } else if (hair===4) {
    stamp(x-12,13+y,bobBack,p)
  }
  stamp(x-10,4+y,look.face,p)
  if (hair===1) stamp(x-11,3+y,look.choice.gender ? crewCut : short,p)
  if (hair===3 || hair===4) stamp(x-7,8+y,fringe,p,false)
  if (hair===4) {
    stamp(x-11,13+y,sideLock,p,false)
    stamp(x-10,14+y,['.YY','YY.','...','.YY','YY.'],p,false)
  }
}
function hero (s, frame, look) {
  if (!look) look = original
  const [fx,fy,bx,by,arm,x,y] = steps[frame]
  const side = frame === 0 ? 0 : 1
  const leg = (xx, yy, rear) => {
    s(Math.round(xx * .7)-2, 33 + (yy >> 1), [
      'bbBbbd','dbbbbd','dbbbbd','dddbbd','.dbbd.'
    ], rear ? look.rear : look.pants)
    s(xx-2, 37 + yy, shoe, rear ? darkLeg : paint)
  }
  leg(fx,fy,true)
  const fore = arm * 2
  s(6+x+fore,26+y-Math.abs(arm), ['.wwb.','WWBBW','wwWbw','Bbdwv'],look.coat)
  s(9+x+fore,26+y-Math.abs(arm),fist,look.hands)
  s(x-6,24+y,look.uniform,look.coat)
  leg(bx,by,false)
  s(x-12,25+y+side,backpack,look.pack)
  s(x-7,26+y,['yyo...', '.yyo..', '..yy..', '...yo.'],look.pack,false)
  const ax = x-7-fore
  s(Math.round((ax-4)/2)-2,27+y,[
    '..WWww.', '.WWWWWW', 'WWWWWWw', 'wbbWWww', 'wwwbbbb','.bbwwww','...bbbb'
  ],look.coat)
  s(ax,31+y-Math.abs(arm),fist,look.hands)
  hairstyle(s,frame,x,y,look)
}
const darkLeg = Object.assign({},paint,{R:paint.r,r:paint.q,W:paint.w,w:paint.v,S:paint.s,s:paint.f,B:paint.b,b:paint.d})

// 三段连招。姿态记录腰部和头部位移、两只鞋的位置、手部位置及马尾摆向。
// 每行的坐标都是手绘关键帧，起跳时允许头发超出站立帧的上沿。
const punchFrames = [
  [0,0,0,0, 4,0,-5,0, 10,26,-5,30,0],
  [-2,2,-3,2, 4,0,-7,0, 8,24,-7,29,1],
  [-3,3,-4,3, 5,0,-8,0, 6,23,-9,30,1],
  [1,1,3,1, 8,0,-10,-2, 15,23,-10,28,2],
  [5,0,7,0, 10,0,-11,-4, 21,20,-9,27,2],
  [5,1,7,1, 10,0,-12,-3, 20,21,-8,28,2],
  [3,2,4,2, 8,0,-10,-1, 17,23,-6,29,1],
  [1,1,2,1, 6,0,-8,0, 13,25,-5,29,1],
  [0,0,0,0, 4,0,-6,0, 10,26,-5,30,1]
]
const kickFrames = [
  [0,1,0,1, 5,0,-5,0, 10,26,-5,30,1],
  [-2,3,-2,3, 6,0,-7,0, 10,23,-6,29,1],
  [-1,-2,-3,-2, 9,-8,-5,-1, 11,19,-6,24,2],
  [0,-7,-4,-8, 14,-14,-8,-5, 10,16,-11,19,2],
  [2,-9,-5,-10, 23,-24,-12,-10, 9,15,-14,17,2],
  [2,-8,-5,-9, 22,-21,-12,-9, 10,16,-14,18,2],
  [1,-5,-4,-6, 17,-12,-10,-5, 11,19,-10,21,1],
  [0,2,1,2, 8,-1,-6,0, 12,25,-5,29,1],
  [0,1,1,1, 5,0,-6,0, 10,27,-5,30,1]
]
const slamFrames = [
  [0,0,0,0, 4,0,-6,0, 11,24,-6,28,0],
  [-1,3,-2,3, 6,0,-7,0, 12,20,-10,21,1],
  [0,-6,0,-6, 5,-4,-6,-4, 10,6,-13,11,0],
  [0,-10,0,-10, 4,-8,-5,-8, 8,-5,-14,-5,0],
  [2,-5,3,-4, 7,-5,-8,-6, 15,9,-10,13,1],
  [3,5,6,7, 9,0,-10,0, 12,32,1,33,2],
  [3,5,5,6, 9,0,-10,0, 12,32,1,33,2],
  [2,3,3,4, 7,0,-8,0, 11,30,-2,33,1],
  [0,1,1,1, 5,0,-7,0, 10,27,-5,31,1]
]
const punchHand = [
  '..SSSSSS.',
  '.SSSSSSSs',
  'SSSSSSSSs',
  'SSsssSSSs',
  'sSSSSfsSf',
  'sSSSsfssf',
  '.ssssfff.',
  '..fffff..'
]
const groundHand = [
  '...SSSS...',
  '..SSSSSSs.',
  '.SSSSSSSSs',
  'SSssssSSSs',
  'sSSSSSfSSs',
  'sSSSSsfSSs',
  'fsffffsfsf',
  '.ssSsSsSs.',
  '..ffffff..'
]
const extendedShoe = [
  '...RRRRw.',
  '..RWRRRWw',
  '.wwWRrrWw',
  'wwRWRrrWw',
  'wwRRWrWwv',
  'vwRRRrWv.',
  '.vrrrqwv.',
  '..vvwvv..'
]
const littlePunch = ['.SSSs','SSSSs','Sssss','ssssf','.fff.']
function comboPose (s,frame,look,poses) {
  if (!look) look=original
  const [x,y,hx,hy,fx,fy,bx,by,px,py,qx,qy,hair] = poses[frame]
  const punch = poses===punchFrames && frame>=3 && frame<=6
  const kick = poses===kickFrames && frame>=3 && frame<=6
  const slam = poses===slamFrames && frame>=5 && frame<=6
  function link (ax,ay,bx,by,rows,color) {
    const steps = Math.max(Math.abs(ax-bx),Math.abs(ay-by),1)
    const points = []
    for (let i=0;i<=steps;i++) {
      points.push([Math.round(ax+(bx-ax)*i/steps),Math.round(ay+(by-ay)*i/steps)])
    }
    for (const [u,v] of points) s(u,v,rows,color)
    for (const [u,v] of points) s(u,v,rows,color,false)
  }
  const leg = (start,tx,ty,palette) => link(start,31+y,tx,ty,['dbBbbd','dbBbbd','dbbbbd','dddbbd','ddddd.'],palette)
  const sleeve = (u,v,z,t) => link(u,v,z,t,['WWWWWw','WWWWWw','wwwwwv','bbbbbv','vwwwwv'],look.coat)
  leg(x-4,bx-2,35+by,look.rear)
  s(bx-2,37+by,shoe,darkLeg)
  if (!kick) {
    leg(x+1,fx-2,35+fy,look.pants)
    s(fx-2,37+fy,shoe)
  }
  sleeve(x+3,26+y,px,py+1)
  if (!punch && !slam) s(px,py,littlePunch,look.hands)
  s(x-6,24+y,look.uniform,look.coat)
  s(x-12,25+y,backpack,look.pack)
  s(x-7,26+y,['yyo...', '.yyo..', '..yy..', '...yo.'],look.pack,false)
  if (!slam) {
    sleeve(x-7,27+y,qx,qy)
    s(qx,qy,littlePunch,look.hands)
  }
  hairstyle(s,hair,hx,hy,look)
  if (punch) {
    s(px-3,py+1,['WWwb','WWwb','WWwb','wwvb','wwvb','vvbd'],look.coat)
    s(px,py,punchHand,look.hands)
  }
  if (kick) {
    leg(x+1,fx-4,37+fy,look.pants)
    // 运动裤侧缝沿小腿方向延展。
    for (let i=x+3; i<fx-1; i++) {
      const lineY = Math.round(31+y+(i-x-3)*(6+fy-y)/(fx-x-4))
      s(i,lineY,['b','w','b'],look.pants,false)
    }
    s(fx-2,35+fy,extendedShoe)
  }
  if (slam) {
    sleeve(x-7,27+y,qx,qy)
    s(qx,qy,groundHand,look.hands)
    s(px,py,groundHand,look.hands)
  } else if (poses===slamFrames && frame===3) {
    s(px,py-3,punchHand,look.hands)
    s(qx,py-3,punchHand,look.hands)
  }
}
function combo1 (s,f,look) { comboPose(s,f,look,punchFrames) }
function combo2 (s,f,look) { comboPose(s,f,look,kickFrames) }
function combo3 (s,f,look) { comboPose(s,f,look,slamFrames) }

// 校园里的蓝队、紫队和短跑队员。
const school = [
  '...ZZZZZLLLZZ....',
  '..ZZZZZZZZZZZZZ..',
  '.zZZZZZZZzZZZZZz.',
  '.zZzZZZZZZZZZZZZz',
  '.zZZZZZZZZZzZZZZz',
  '.zZzeeeZZZZZZZzeE',
  '.zZe###eeZZZZe##z',
  'zzze#WW##zZe#WW#z',
  'Zze#WWAWW#z#WAWW#',
  'zez#WA#AA#z#A#AA#',
  '.eze#AAA#zez#AA#e',
  '.ezzE###zzzzE##ze',
  '..ezzeezz#z#zzzz.',
  '...ezze#######ze.',
  '...ezz#W#qq#W#ze.',
  '....ee#######ee..',
  '.....EeeeeeeeE...'
]
const crop = [
  '.....VVV.N......',
  '...VVVVNVVVNNN..',
  '..VVNwwVVVwVVNN.',
  '.VVNNVVVVVVNVNNNN',
  '.VNNNNVNNNNNNNNNN',
  'VNNN.NNN..N..NNNN',
  'VNNN.NN.........',
  'NNN..N..........',
  'NN..............'
]
const patch = [
  '.AYy',
  'AWy.',
  'Ay..'
]
const tuft = [
  '...iil...i.......',
  '...iliiiiii......',
  'i..iliilliillii..',
  'iliiiiiuiiiuiiiu.',
  'iiuiiuuiuuuiiuuu.',
  '.uiiuuuuuIuuuIIu.',
  '.uuuuIIuI.I..I...',
  '.uII.I...........',
  '.II..............'
]
const purple = Object.assign({},paint,{B:paint.i,b:paint.u,d:paint.I,t:paint.l,
  Z:'#9bd985',z:'#66b079',e:'#43846a',E:'#28526c'})
const sprint = Object.assign({},paint,{B:paint.R,b:paint.r,d:paint.q,t:paint.P,
  Z:'#83f0be',z:'#36c998',e:'#219882',E:'#1e5364'})
const suit = [
  '..dwbbbwwd..',
  '.tBBdwwdBBb.',
  'tBBBBdwdBBBb',
  'wBBbBBwBBBBw',
  'wbBBbBwBwwBw',
  '.bBBbBwBBBBb',
  '.bbbBBWbBbb.',
  '.dwwwwWwwwd.',
  '.bBBbbdbBBb.',
  '..bbbd.dbb..'
]
const trainers = [
  'bBBbw.',
  'dbbwwb',
  'Ndbbbd',
  'NNNNNN'
]
const grab = [
  '.ZLZZ.',
  'ZZZZZz',
  'zZZZZz',
  'ezzezz',
  '.eeze.'
]
const reach = [
  '..wWWWw',
  '.BBtBBw',
  '..bBBbw',
  '...bbbw'
]
const track = [
  [3,0,-6,0,0,0],[4,0,-6,-1,1,0],[5,0,-7,-2,2,-1],[3,0,-6,-2,1,-1],
  [1,0,-3,-1,0,0],[-5,-1,2,0,-1,0],[-7,-2,4,0,-2,-1],[-6,-2,3,0,-1,-1],[-3,-1,2,0,0,0]
]
const runnerHead = [
  '.....NNNNNVNNNN..',
  '...NVVVVNNVVVVNN.',
  '.VNNVVwwVVVwwVVN.',
  'NNNVVVVVVVVVVNNNN',
  '.NRPPRRRRRRRRRRRR',
  'NRRRRWWWWWWWWWWWR',
  'NRRRRRRRRRRRRRRRR',
  '.NzzZzZZZZZZZZZZz',
  'NZzZE##eZZZZZZz##',
  '.zzZ#AW##eZZz##W#',
  '.ezz#AWA##zz##WA#',
  '.ezzE#AA##ez##A#e',
  '..zzze###zzze##ze',
  '...ezzeezz#z#zeze',
  '....ezz#WWWWWW#ze',
  '.....ez#######ze.',
  '......eeeeeeeee..'
]
function zombie (s,frame,p,fast) {
  const [fx,fy,bx,by,arm,bob] = fast ? steps[frame] : track[frame]
  const y = fast ? steps[frame][6]+1 : bob+1
  const x = fast ? 2 : 0
  const foot = (xx,yy) => {
    s(Math.round(xx*.75)-1,27+(yy>>1),['bBBw','bBBw','dbbw','dbbd'], p)
    s(xx,30+yy,trainers,p)
  }
  foot(fx-1,fy)
  s(x+5-arm,16+y+arm,['wWWWw.','tBBbwz','bBBbwe','.bbbd.'],p)
  s(x+9-arm,15+y+arm,grab,p)
  s(-6,18+y,suit,p)
  foot(bx,by)
  if (fast) {
    s(x-15,7+y-(frame%2),['.rRRRRRRrr','rRRR....rr','...RRRRRRr','..rr...rrr'],p)
    s(x-6,2+y,runnerHead,p)
  } else {
    s(-8,3+y,school,p)
    s(-9,(p === purple?1:2)+y,p === purple?tuft:crop,p)
    s(-9,10+y,patch,p,false)
  }
  s(-7,20+y,['.twWWw','tBBBBB','bBBBBB','dbbBbb','.ddbd.'],p)
  s(-6+arm,21+y-(arm>>1),reach,p)
  s(arm,20+y-(arm>>1),grab,p)
}
function normal(s,f){zombie(s,f,paint,false)}
function normal2(s,f){zombie(s,f,purple,false)}
function runner(s,f){zombie(s,f,sprint,true)}

// 校队队长。头盔、护肩和大号球鞋。
const helmet = [
  '.........yyyyyy.........',
  '......yyYYYYYyyyyo......',
  '....yyYAAYYYNWNYYYyo....',
  '...yYAAAYYYNWWWNYYYyo...',
  '..yYAWAYYYYNYWYNYYYYyo..',
  '.yYAAAYYYyyNyWyNYYYYYyo.',
  '.yYYAYYYyoyNywyNyyyyyyo.',
  'yYYYYYYyooyNyyyNyooyyyyo',
  'yYyyYYyooyyNyyyNyyyoooyo',
  'yYYYyyooyyyyooooyyyyoyyo',
  'yyyoooyyyyYYYYYYYYYYYYyy',
  'oyyYYYyyyoooooooyyyyyyoo',
  'oyyYyoool###########ooo.',
  'oyYYoVV#zzZZZZzZZZZZze#.',
  '.oyyoNw#ze###zzze###ze#.',
  '.oyyoNV#z#WWW##z#AWW#e#.',
  '.ooyoNV#z#AA#A#z#A#A#e#.',
  '..oyooV#ze#AA#ezE#A#ee#.',
  '...ooNw#zze##zzze##ze#..',
  '.....Nwwwwwwwwwwwwwwwww.',
  '.....NVV#eze######e#VVV.',
  '.......w#ez#WWWWWWe#ww..',
  '.......wwwwwwwwwwwwww...',
  '........VVVVVVVVVVVV....'
]
const pad = [
  '..WWWWWw..',
  '.wWWWWWWw.',
  'wWWYYyYYWw',
  'wYYWWwWWYw',
  'vwwwwwwwwv',
  'VvvvvvvvvV',
  '..VVVVVV..'
]
const vest = [
  '..yoyYYYYYYYYooy..',
  '.yyoyyyyyyyyyyoyy.',
  'YYoyYYydYYYYdYYoyY',
  'YYoyYYYdYYddYYyoYY',
  'yoyyyYYyddYYYyyyoy',
  'oyYYyYYYYYYYYYYYYo',
  '.YYyyyYYddddddYYy.',
  '.yyyyyYYddYYddYyy.',
  '..yyyyYYddddddYy..',
  '..oyyyyyddYYddyo..',
  '..oyyyyyddddddyo..',
  '...oooyyyyyyooo...',
  '...VVwwwwwwwVVV...',
  '...NNddNNNNddNN...'
]
const club = [
  '..ZLLZZ.',
  '.ZZZZZZZ',
  'ZLZzzZZz',
  'ZZzzZZze',
  'zZzezzee',
  'ezzzzzze',
  '.eeeeee.',
  '..EEEE..'
]
const boot = [
  '.bBBbvw..',
  '.bbbdww..',
  'dbdVvwYYy',
  'dbbBBbyyy',
  'VVVVVVVVV',
  'NNNNNNNNN'
]
function tank (s,frame) {
  const [fx,fy,bx,by,arm,bob]=track[frame]
  const leg = (xx,yy) => {
    s(Math.floor(xx*.8)-2,32+(yy>>1),['dbBBbbd','dbBBbbd','dbBBbbd','ddbdbbd','dbdbbdd','dbbbddd'])
    s(xx-3,36+yy,boot)
  }
  leg(fx+2,fy)
  s(9-arm,21+bob+arm,pad)
  s(13-arm,24+bob+arm,club)
  s(-9,20+bob,vest)
  leg(bx-1,by)
  s(-13,24+bob,['.yyyyo.','yyYYyyo','wyYYyyv','wwwwwwv','VVVvvVV'])
  s(-15,21+bob,pad)
  s(-10,2+bob,helmet)
  s(-12+arm,28+bob-(arm>>1),club)
}

// 丧尸校长。两鬓灰白、额头发亮，挥着点名册巡视操场。
const principalColors = Object.assign({},paint,{
  i:'#502787',u:'#361d5a',I:'#271640',l:'#945ace',
  Z:'#93ee87',z:'#50bf76',e:'#269063',E:'#18495c'
})
const receding = [
  '............ZZZZZZZZ............',
  '.........ZZZLLLLLLZZZZZ.........',
  '.......ZZLLLWWLLLLLLZZZZZ.......',
  '......ZZLLWWLLLLLZZZZZZZZZ......',
  '.....zZLLWLLLLZZZZZZZZZZZZz.....',
  '....zZLLLLZZZZZZZZZZZZZZZZZz....',
  '.vv.zZZZZZZZZzzzzzzzzZZZZZZz.vv.',
  'vwwvzZZZZZZZZZZZZZZZZZZZZZZzvwwv',
  'vWWWvzZZZZZzZZzzzzzzZZZZZZzvWWWv',
  '.vwwwvzZZZZZZZZZZZZZZZZZZzvwwwv.',
  '.wwwwvzVVVVZZZZZZZZZZZVVVVzvwwv.',
  '.vwwvvzwWwwVVZZZZZZZVVwwWwzvvwv.',
  '.vwwvvzZVVwwwVVzzzzVwwwVVZzvvwv.',
  '.vwvvvzZZZVVVVVzzzzVVVVVZZzvvwv.',
  '.VvvvzZZZZZZZZZZZZZZZZZZZZzzvvV.',
  '.VvvvzzZZZZZZZZZZZZZZZZZZZzzzvV.',
  'zZzVvzzZZZZZZZZZZZZZZZZZZZZzzVzZ',
  'ZZzVvzzZZZZZZZZZZZZZZZZZZZZzzVzZ',
  'ZezzezzZZZZZZZZZZZZZZZZZZZZzzzez',
  'zezeezzZZZZZZZZZZZZZZZZZZZZzzzez',
  '.eeEezZZZzzzzzzzZZzzzzzzZZZzeee.',
  '...EezZZZZZZZZZeZZeZZZZZZZZze...',
  '...EezZZzzzzzzzzzzzzzzzzZZZze...',
  '...EezZzeeZZZZZZZZZZZZZZeeZze...',
  '...EezzeZZZZZZZZZZZZZZZZZZeze...',
  '....EezzZzzzzzzzzzzzzzzzzZze....',
  '....Eeezzzzzzzzzzzzzzzzzzzee....',
  '.....Eeezzzzzzzzzzzzzzzzzee.....',
  '......Eeezzzzzzzzzzzzzzzee......',
  '.......EEeeeeeeeeeeeeeeeE.......',
  '.........EEEEEEEEEEEEEE.........'
]
const principalGlasses = [
  '....###########..###########.',
  '####WWtttttttt####Wttttttttt#',
  '...#WttttttWWt#zz#tttttttWWt#',
  '...#tttR##tWtt#zz#ttR##tWttt#',
  '...#tttR##tttt#zz#ttR##ttttt#',
  '...#ttttttttt#zzzz#tttttttt#.',
  '....#########......########..'
]
const roar = [
  '..###########...',
  '.#WWW#WWWWWWW#..',
  '#qwww#wwWW#wwq#.',
  '#qq####www###q#.',
  '.#q#########q#..',
  '.#qqrrRRRRrrq#..',
  '..#WRRPPPRRW#...',
  '...#########....'
]
const lapels = [
  '...illiiiiiiiiiiiiiiiiiiillii...',
  '..liiliiiiWWWWWWWWWWWWiilliill..',
  '.liiliiiuiWWwwwwwwwwWWiuiiiliil.',
  'iliiliiiuiwWWWwwwwWWWwiuiiiliili',
  'liiiliiiuiiwWWRRRRWWwiiuiiiliiii',
  'iiiiiiliiuiiwWrrRrWwiiuiiliiiiii',
  'iiiiiuilliuuiwRRRRwiuuiiiluiiiii',
  '.iiiuuuiiliuuwRRRRwuuiiliuuuiii.',
  '..iuuuuiiliiuwRPRRwuuiiliuuuii..',
  '..uuuuuiliiuuwRRRrwuuiiliuuuuu..',
  '...uuuuilliuuwRRRrwuuiiliiuuu...',
  '...iuuuiiliuuwRRRrwuuiliwwwui...',
  '...iiuuiilliuwRRRrwuilliWWWui...',
  '...iuuuuiiliuwRRRrwuiliiuuuui...',
  '...uuuuuuiiluwwrrwwuliiuuuuuu...',
  '...uuuuuuuiliuwrrwuiliuuuuuuu...',
  '...uuuuuuuiiuuuwwuuuiiuuuuuuu...',
  '...uuuuuuuuuiuuyyuuuiuuuuuuuu...',
  '...IuuuuuuuuuuuuuuuuuuuuuuuuI...',
  '..IuuuuuuuuuuuuuuuuuuuuuuuuuuI..',
  '..IuuuuuuuuuuuuYYuuuuuuuuuuuuI..',
  '.IuuuuuuuuuuuuuuuuuuuuuuuuuuuuI.',
  '.IuuuuuuuuuuuII..IIuuuuuuuuuuuI.',
  '..IIIIIIIIIIII....IIIIIIIIIIII..'
]
const register = [
  '..WWWWWWWWWW.',
  '.Wwwwwwwwwwwr',
  'rRRRRRRRRRRRr',
  'rPrRRRRRRRRRr',
  'rPrRYYYYYYYRr',
  'rPrRYWWWWWYRr',
  'rPrRYrrrrrYRr',
  'rPrRYWWWWWYRr',
  'rPrRYYYYYYYRr',
  'rPrRRRRRRRRRr',
  'rPrRRRRRRRRRr',
  'rPrRRRRRRRRRr',
  'rPrRRRRRRRRRr',
  'rPrRRRRRRRRRr',
  'rPrRRRRRRRRRr',
  'rPrRRRRRRRRRr',
  'rPrRRRRRRRRRr',
  'qrrrrrrrrrrrq'
]
const sleeve = [
  '..liiiiuu...',
  '.iiliiiiiu..',
  'iuuiiiiuuu..',
  'uuiiuuuuuuu.',
  'uiuuuwwwvvv.',
  'iuuwwWWWWwwv',
  'IuwWWWWWWWWv',
  '.Ivwwwwwwwwv',
  '...vvvvvvvv.'
]
const principalFist = [
  '....ZLLLZZ....',
  '..ZLLZZZZZZz..',
  '.ZLLZZZZZZZZz.',
  'ZLZZZZzzZZZzz.',
  'ZZZZZzZZZZZzze',
  'ZZZZzeZZzzzzee',
  'zZZzzezeeeeeze',
  'zzzzezZZZZZZze',
  'ezzzezzzezzzee',
  '.eeeezzzezzee.',
  '..EeeeeeEeeE..',
  '....EEEEEE....'
]
const loafers = [
  '.uuuuuuu....',
  '.VNNNNVVN...',
  'VNVvvvVVVV..',
  'VVvvvvvvVNV.',
  'VVVVVVVVVVVN',
  'NNNNNVNNNNNN',
  'NNNNNNNNNNNN'
]
function boss (s,frame) {
  const [fx,fy,bx,by,arm,bob]=track[frame]
  const y=bob*2
  const p=principalColors
  const leg = (xx,yy) => {
    s(Math.floor(xx*.85)-3,46+yy,['uuiiiiuiI','uiiiiiuuI','uiiiuuuuI','uuuuuuuiI','uuiuuiiiI','uiiiiiuuI','uuuuuuuuI','uuuuuIII.'],p)
    s(xx-3,54+yy,loafers)
  }
  leg(fx+4,fy)
  leg(bx-4,by)
  s(-16,26+y,lapels,p)
  for(const side of [-1,1]) {
    const mid = side*17
    const swing = side*arm
    s(mid-6+arm,30+y+swing,sleeve,p)
    s(mid-6+arm,35+y+swing,sleeve,p)
  }
  s(-15,3+y,receding,p)
  s(-12,16+y,principalGlasses,p,false)
  s(-5,24+y,roar,p,false)
  s(-23+arm,41+y-arm,principalFist,p)
  s(16,24+y+2*arm,register)
  s(13+arm,36+y+2*arm,principalFist,p)
}

// 六组老师在校园里挥手求援。
const books = Object.assign({},character,{
  T:'#ff8eb2',U:'#f64881',M:'#b52862',J:'#812251',
  D:'#592442',K:'#8f3740',k:'#b15543',G:'#e78558',g:'#ffbe68'
})
const maths = Object.assign({},character,{
  T:'#6ae7f0',U:'#1caed4',M:'#1b71a8',J:'#1e3b6c'
})
const sport = Object.assign({},character,{
  T:'#ffbe3e',U:'#ff7224',M:'#da392b',J:'#752343',
  S:'#ffc286',s:'#ed8d57',f:'#b94831',
  D:'#341c35',K:'#532333',k:'#773240',G:'#aa4c3b',g:'#e4864b'
})
const arts = Object.assign({},books,{
  T:'#de96ff',U:'#9259d8',M:'#623695',J:'#411c6d',
  D:'#472537',K:'#813747',k:'#b35746',G:'#eb9552',g:'#ffe496'
})
const lab = Object.assign({},maths,{
  T:'#fffdf8',U:'#e7f8ff',M:'#88b5ce',J:'#39538a',
  D:'#22606a',K:'#357e88',k:'#51a9ac',G:'#a0eee6',g:'#f5fff2'
})
const garden = Object.assign({},books,{
  T:'#88e390',U:'#42be78',M:'#207051',J:'#16333b',
  D:'#271a2d',K:'#482439',k:'#683647',G:'#98565d',g:'#b98463'
})
const faculty = [books,maths,sport,arts,lab,garden]
const beret = [
  '.......MMU..........',
  '....UUUMUUUUUUU....',
  '..UUTTTTTTTUUUUUU..',
  '.UTTTTTTTUUUUUUUUU.',
  'UTTTTTUUUUUUUUUUUUM',
  'UUUUUUUUUUUMMMMMMMM',
  '.UUMMMMMMMMYYy.....',
  '..MM.......yYo.....'
]
const canvasBoard = [
  '.ooooooo.',
  'oAWWWWWWo',
  'oWWWWtWWo',
  'oWWWttWWo',
  'oWWWWWWYo',
  'oWWZWWYYo',
  'oWZZZZZzo',
  'oZZzzzzzO',
  'OoooooooO'
]
const beaker = [
  '...WWWW..',
  '...tWWt..',
  '...tZzt..',
  '..tZZzzt.',
  '.tWZZzzzt',
  'tWZZZZzzt',
  'tZZZZzzet',
  '.teeeeet.'
]
const sprout = [
  'ZZZ....ZZ',
  'ZZz..ZZZz',
  '.ezzeZZz.',
  '....ez...',
  '....e....',
  'yyyyyyyyy',
  'ooooooooy',
  '.yyyyyyo.',
  '.oyyyooo.',
  '..ooooo..'
]
const teaching = [
  '.....SSSSSSS.....',
  '...SSSSSFSSSSS...',
  '..SSSSFFFFFFSSS..',
  '..SSSSSSSSSSSSSs.',
  '.SSSSSSSCCSSCCSSs',
  '.SSSSSCCSSSSSSCCs',
  '.sSSSSSSSSSSSSSSs',
  'ssSSSS###SSSS###s',
  'SfsSSS#W#SSSS#W#s',
  'sfsSSS###SSSS###s',
  '.ssSSSCCCSSsSCCCs',
  '..sSScSSSSSSSSccs',
  '...sSSSSS###SSSs.',
  '....sSSSS#r#SSs..',
  '.....ssSS###Ss...',
  '.......ssssss....'
]
const softHair = [
  '......KKKKKK.......',
  '....KKkkkkkkKKK....',
  '..KKkGGGGkkkkkkK...',
  '.KKkGGkkkkGkkGGkK..',
  '.KkGGkkkKKkKKkkKkK.',
  'KKkkkkkKKDDKKKKKKKK',
  'KkGGkkKKD..DDKKKKKD',
  'KkkkKKKDS....DDKKKD',
  'KYYkKKD........DDKD',
  'KKKkKD..........DKD',
  'KYYKD............DD',
  'KKKD...............',
  'KkKD...............'
]
const neatHair = [
  '.....KKK.KKK....KK.',
  '...KKkkkKkkkKKKKkK.',
  '..KkkGGkkkGGGkkkKK.',
  '.KkGGkkKkkkGkkkkKKK',
  '.KkkkkKKKKkkkkKkKKD',
  'KKkKKKKDDKKKKKKKKD.',
  'KKKKKDD..DDKKKKDD..',
  'KKKKDD.....DDDD....',
  'KKKD...............',
  'KKD................',
  'KKD................'
]
const sweatband = [
  '.........K.........',
  '.....K..KkK..K...K.',
  '..KKKkkKkkkKKkKKKK.',
  '..KkkkGGkkkGGGkkKK.',
  '.KKkkkkGGkkkGkkkkKK',
  '.KKKKkkkkkkkkKKKKK.',
  '.wwWWWWWWWWWWWWWWW.',
  'wwWWWWWWWWWWWWWWWWW',
  'vvwwwwwwwwwwwwwwwww',
  'KKD................',
  'KKD................'
]
const tutorTop = [
  '...uWWWWWWWWu..',
  '..UuWwwsswWWuU.',
  '.TUuUWWWWWWuUUT',
  'TTUUuUWWWWuUUTT',
  'TTUUUuUWWuUUUTT',
  'UUUUUUuWuUUUUUU',
  '.UUUUUuWuUUUUU.',
  '.MUUUUuWuUUTTU.',
  '.MUUUUuWuUUMMU.',
  '.MUUUUuWuuUUUU.',
  '.MUUUUuWuuUUUU.',
  '.MUUUUuWuuUUUU.',
  '.MMMMMMMMMMMMM.'
].map(row=>row.replace(/u/g,'M'))
const wavingHand = [
  '..S.S.S.',
  'S.S.S.S.',
  'SSSSSSS.',
  'sSSSSSSs',
  'SsSSSSS.',
  '.sSSSSs.',
  '..ssss..'
]
const book = [
  '.WWWWWw',
  'tWWWWWw',
  'tBBBBBb',
  'tBWWWBb',
  'tBBBBBb',
  'tBBBBBb',
  'tBBBBBb',
  'tBBBBBb',
  'bbbbbbb'
]
const geometry = [
  'A.........',
  'AA........',
  'AYA.......',
  'AYYA......',
  'AYoYA.....',
  'AY.oYA....',
  'AY..oYA...',
  'AYooooyo..',
  'YYYYYYYYo.',
  'oooooooooo'
]
const basketball = [
  '...KKKK...',
  '.KyKyYYYK.',
  '.yKyKyYYy.',
  'oyKyKyYyyK',
  'oKyKyKKKKy',
  'KKKKyyyyKy',
  'oyyKoyyyKo',
  '.ooyKyyKo.',
  '.oooKyKoK.',
  '...KKKK...'
]
const wavePose = [
  [2,1,0],[3,0,0],[4,1,0],[5,2,0],[4,1,0],[2,0,-1],[0,-1,-1],[-2,0,-1],[0,-1,-1]
]
function teacher (s,frame,p) {
  const [dx,dy,bob]=wavePose[frame]
  const lady=p===books || p===arts || p===garden
  const gym=p===sport
  if (lady) s(-10,7+bob,[
    '..KKKKKKKKKKKKKKKK.',
    '.KKKKKKKKKKKKKKKKKK',
    'KKKKKKKKKKKKKKKKKKK',
    'KkKKKKKKKKKKKKKKKKK',
    'KkKKKKKKKKKKKKKKKKK',
    'KkKKKKKKKKKKKKKKKKK',
    'KkKKKKKKKKKKKKKKKKK',
    'KkKKKKKKKKKKKKKKKKK',
    'KkKKKKKKKKKKKKKKKKK',
    'KkKKKKKKKKKKKKKKKKK',
    'KkKKKKKKKKKKKKKKKKK',
    'KkKKKKKKKKKKKKKKKKK',
    'KKKKKKKKKKKKKKKKKKK',
    'KKKKKKKKKKKKKKKKKKK',
    'KKKKKKKKKKKKKKKKKKK',
    'KKKKKKKKKKKKKKKKKKK',
    'DKKD..DDDKDKDD..DDD'
  ],p)
  for (const x of [-6,1]) {
    s(x,32,['VVVVV','VVVNV','NVVNV','NVVNV','NVVNV','NVVNV','NNNNN','NNNNN'],p)
    s(x,39,gym ? ['Wwwww.','UUMWWU','MUMUUU','wwwwww'] : ['VVVNN.','NVVVVV','NNNNNN','DDDDDD'],p)
  }
  if (lady) s(-7,32,['.VVVVVVVVVVV.','.VVVVVVVNVVN.','VVVVVVVVNVVNN','NVVVNVVVNVVNN','NNNNNNNNNNNNN'],p)
  s(6,22+bob,['.TTUUU.','TTTUUUU','UUUUUMM','MUUUMM.','.MMM...'],p)
  s(10+(dx>>1),19+dy+bob,['.wwww..','WWWWWw.','wWWWWw.','wwWWWw.','vwwwwv.','.vvvv..'],p)
  s(10+dx,13+dy+bob,wavingHand,p)
  s(-7,21+bob,tutorTop,p)
  if (p===garden) {
    s(-5,24+bob,['YUUUUUUUUUY','YUUUUUUUUUY','YYUYYYYYUYY','UUUYAAAYUUU','UUUYAYAYUUU','UUUYYYYYUUU','UUUUUUUUUUU'],p,false)
    s(-14,4+bob,bun,p)
  }
  s(-8,6+bob,teaching,p)
  s(-10,2+bob,lady?softHair:gym?sweatband:neatHair,p)
  if (p===arts) s(-11,2+bob,beret,p)
  if (p===lab) {
    s(-8,12+bob,[
      '...BBBBBB...BBBBBB',
      'BBBtWWtWwBBBtwWWtw',
      '...W##WtwBBBtw##tw',
      '...tWWtwW...WtWWwt',
      '...BBBBBB...BBBBBB'
    ],p,false)
    s(1,26+bob,['JJJ','JJJ','.J.','.J.','.J.'],p,false)
  }
  if (p===maths) {
    s(-7,12+bob,[
      '...#####..#####.',
      '###t...####...t#',
      '...w...#..#...w#',
      '...w...#..#...w#',
      '...#...#..#...#.',
      '....###....###..'
    ],p,false)
  }
  const prop = p===arts ? canvasBoard : p===lab ? beaker : p===garden ? sprout : lady ? book : gym ? basketball : geometry
  s(-7,23+bob,prop,p)
  s(-9,27+bob,['TTU...','TUUU..','UUUUUU','UMMMMM','.MMMMM'],p)
  s(-6,28+bob,['.SSSS','SSSSS','sSSSs','.sss.'],p)
}
function teacher0 (s,f) { teacher(s,f,books) }
function teacher1 (s,f) { teacher(s,f,maths) }
function teacher2 (s,f) { teacher(s,f,sport) }
function teacher3 (s,f) { teacher(s,f,arts) }
function teacher4 (s,f) { teacher(s,f,lab) }
function teacher5 (s,f) { teacher(s,f,garden) }

// 被困的同学。用帽子、双马尾和眼镜区分，呼救时稍稍踮脚。
const classmates = [
  makeLook({skin:2,hair:2,dye:0,outfit:2}),
  makeLook({skin:1,hair:3,dye:1,outfit:4}),
  makeLook({skin:0,hair:1,dye:0,outfit:3,eyes:4})
]
const smallPacks = [
  Object.assign({},paint,{A:'#c5faff',Y:'#62dfff',y:'#1584ec',o:'#283dac'}),
  Object.assign({},paint,{A:'#facbff',Y:'#ce76fc',y:'#9536d7',o:'#5830a8'}),
  Object.assign({},paint,{A:'#ffc597',Y:'#ff8264',y:'#f42a3e',o:'#a91742'})
]
const littleCap = [
  '..........YY...........',
  '.......YYAAAAYY........',
  '.....YYAAAAYYYYYY......',
  '....YAWWAYYYYYYYYy.....',
  '...YAWWAYYYYYRRYYYy....',
  '..yYAAYYYYYRRRWRYYy....',
  '..yYAYYYYYYYRRRYYYyy...',
  '.yYYYYyyyyyyyyyyyyyyyy.',
  '.yyyyyyYYYYYYYYYYYYYYYY',
  'yyyooyyoooooooooooooooo',
  'ooo....................'
]
const littleBow = [
  'RR...RR',
  'RPR.RPR',
  'rRRRRRr',
  'rRrRrRr',
  'rr...rr'
]
const smallHood = [
  '...wwwWWWWw..',
  '..WWWbbWWWWw.',
  '.WWWWWbbWWWWw',
  'WWWwWWbbWWWWW',
  'wWWwWWbbWWWWw',
  'vwwwWWbbWWwwv',
  '.wwwwwbbwwww.',
  '.vvvvvbbvvvv.'
]
const classFace = [
  ['..DDsStSSSSSSSsSSSStSs','...DsStSSSSS###SSSSts.','....sStSSSSS#r#SSSss..','......ssSSSS###SSss...','........sssssssss.....'],
  ['..DDsScccSSSSSsSSScccs','...DsSSSSSSS###SSSSSs.','....sSSSSSS#rrr#SSSs..','......ssSSSS###SSss...','........sssssssss.....'],
  ['..DDssSSSSSSSSsSSSSsss','...DsSSSSSS####SSSSSs.','....ssSSSS#WWWW#SSSs..','......ssSSS####SSss...','........sssssssss.....']
]
for (let i=0;i<3;i++) classmates[i].face.splice(18,5,...classFace[i])
function student (s,frame,kid) {
  const [dx,dy,bob] = wavePose[frame]
  const look = classmates[kid]
  const shirt = look.coat
  const skin = look.head
  const y = bob
  for (const x of [-6,1]) {
    s(x,31,['dbbbd','dbbbd','dbbbd','ddbdb','ddddd'],look.pants)
    s(x,35,['.WWww.','wWWwvb','bbbbbd','wwwwww'])
  }
  s(5,24+y,['.wWWwwww.', 'WWWwwwww.', 'WWwvvvvvv', '.vvvvvvv.'],shirt)
  function wave () {
    s(12+(dx>>1),21+dy+y,['WWww','wWWw','wWWw','wWWw','vwww'],shirt)
    s(12+dx,16+dy+y,['.S.S.S','SSSSSS','SSSSSS','sSSSSs','.ssss.'],skin)
  }
  if (kid!==1) wave()
  s(-6,24+y,smallHood,shirt)
  s(-4,26+y,['WW..WW','.W..W.','.W..W.'],paint,false)
  s(-12,24+y,backpack,smallPacks[kid])
  s(-7,26+y,['wWWw','WWWW','wWWw','vwwv','vvv.'],shirt)
  s(-7,30+y,['.SSS','SSSS','sSSs','.ss.'],skin)
  if (kid===0) {
    s(-10,3+y,look.face,skin)
    s(-11,2+y,littleCap)
  } else hairstyle(s,0,0,y-1,look)
  if (kid===1) {
    s(-14,10+y,littleBow,books)
    s(9,10+y,littleBow,books)
    wave()
  }
}
function student0 (s,f) { student(s,f,0) }
function student1 (s,f) { student(s,f,1) }
function student2 (s,f) { student(s,f,2) }

// 四帧表情直接烘焙在各自角色的右侧，不必在战斗中逐像素绘制。
const emotions = {
  normal:'ouch',normal2:'ouch',runner:'ouch',tank:'ouch',boss:'ouch',
  teacher0:'thanks',teacher1:'thanks',teacher2:'thanks',
  teacher3:'thanks',teacher4:'thanks',teacher5:'thanks',
  student0:'thanks',student1:'thanks',student2:'thanks'
}
const dizzyStar = ['..Y..','AAYYY','.AYy.','.y.y.']
const bulging = [
  '..WWWW..',
  '.WWWWWW.',
  'WWWWWWWW',
  'WWW##WWW',
  'WWW##WWW',
  'WWWWWWWW',
  '.wWWWWw.',
  '..wwww..'
]
const crossed = [
  '..WWWW..',
  '.W#WW#W.',
  'W##WW##W',
  'WW####WW',
  'WW####WW',
  'W##WW##W',
  '.W#WW#W.',
  '..wwww..'
]
const spiral = [
  '..WWWW..',
  '.WWWWWW.',
  'WW####WW',
  'W#WWWW#W',
  'W#W##W#W',
  'W#WW###W',
  '.W##WWW.',
  '..wwww..'
]
const scream = [
  '.WW#WW.',
  'qww#wwq',
  'q#####q',
  'q##rrrq',
  '.rRPRr.'
]
const rattled = [
  '.WWWW..WW.',
  'WwwwwWWwwW',
  '#qqqqwwqqq',
  '.rrrqqqqq.',
  '..RPRRRr..'
]
const dizzyEye = [
  '...WWWWW...',
  '..WWWWWWW..',
  '.WWW#WW#WW.',
  'WW####W###W',
  'WWWW#####WW',
  'WWW#####WWW',
  'WW###WW###W',
  '.w##WWWW#w.',
  '..wwWWWww..',
  '...wwwww...'
]
const startledMouth = [
  '..WWWW#WWW..',
  '.qwww##wwww.',
  'qq#########q',
  'q##########q',
  'q##rrrrrr##q',
  '.rRRPPPRRRr.',
  '..rrRRRRrr..'
]
function ouch (s,id,t) {
  const f = [1,3,5,7][t]
  const y = track[f][5]
  const side = t<2 ? 1 : -1
  if (id==='boss') {
    boss(s,f)
    s(-9,14+2*y,dizzyEye)
    s(5,14+2*y,dizzyEye)
    s(-3,24+2*y,startledMouth)
    s(-24,2+side,dizzyStar)
    s(21,2-side,dizzyStar)
    return
  }
  if (id==='tank') {
    tank(s,f)
    s(-3,14+y,crossed)
    s(6,14+y,crossed)
    s(1,22+y,scream)
    s(-16,3+side,dizzyStar)
    s(12,1-side,dizzyStar)
    return
  }
  const fast = id==='runner'
  const violet = id==='normal2'
  const delta = fast ? steps[f][6]+1 : 1+y
  const x = fast ? -2 : -5
  zombie(s,f,fast ? sprint : violet ? purple : paint,fast)
  const eyes = fast ? crossed : violet ? spiral : bulging
  s(x,8+delta,eyes)
  s(x+9,8+delta,eyes)
  s(x+(fast ? 4 : 5),16+delta,fast ? rattled : scream)
  s(x-9,1+side,dizzyStar)
  s(x+13,-2-side,dizzyStar)
}
const smile = [
  'SS###SSSSS###SS',
  'S#####SSS#####S',
  '##SSS##S##SSS##',
  'cccSSSSSSSSSccc',
  'ccc#######SSccc',
  'SSS#WWWWW#SSSSS',
  '.SS#rrrrr#SSSS.',
  '..SS#RPR#SSSS..',
  '...SS###SSSS...'
]
const glassesSmile = [
  '######SSS######',
  '#t##S#####t##S#',
  '###S##SS###S###',
  '#SSSS#SSS#SSSS#',
  '#####SSSSS#####',
  'ccS#######SSScc',
  'SSS#WWWWW#SSSSS',
  '.SS#rRRRr#SSSS.',
  '..SS#####SSSS..'
]
function happyTears (s,x,y,t) {
  const dy = t%2
  s(x-1,y+dy,['.Wtt','WttB','tBB.','Bt..'],paint,false)
  s(x+12,y+dy,['ttW.','BttW','.BBt','..tB'],paint,false)
  s(x-6-(t%3),y-2+dy,['.W.','Wtt','.BB'])
  if (dy) s(x+16,y-3,['.W','tt','B.'])
}
function thanks (s,id,t) {
  const f = [1,3,5,7][t]
  const variant = Number(id.slice(-1))
  const child = id.startsWith('student')
  const p = child ? classmates[variant].head : faculty[variant]
  if (child) student(s,f,variant)
  else teacher(s,f,p)
  const eyeglasses = child ? variant===2 : variant===1 || variant===4
  const x = child ? -4 : -5
  const y = (child ? 15 : 12) + wavePose[f][2]
  s(x,y,eyeglasses ? glassesSmile : smile,p,false)
  if (child) s(x+4,y+9,['SSSSSSS'],p,false)
  happyTears(s,x,y+(eyeglasses ? 4 : 3),t)
}
function expression (s,id,t) {
  if (emotions[id]==='ouch') ouch(s,id,t)
  else thanks(s,id,t)
}

// 单张图集。常规角色第一列待机、后八列循环，连招各占一整行，下半张只存受击剪影。
function createSprites (makeCanvas) {
  const types = { hero, normal, normal2, runner, tank, boss, teacher0, teacher1, teacher2, teacher3, teacher4, teacher5, student0, student1, student2, combo1, combo2, combo3 }
  // 两套动画共用一行，兼容最大边长 2048 的离屏画布。
  const pairs = [
    ['hero','combo1'], ['combo2','combo3'],
    ['normal','normal2'], ['runner','tank'], ['boss','teacher0'],
    ['teacher1','teacher2'], ['teacher3','teacher4'],
    ['teacher5','student0'], ['student1','student2']
  ]
  const stride = 64 * 26
  const white = 64 * pairs.length
  const sheet = makeCanvas(stride, white*2)
  const g = sheet.getContext('2d')
  const frames = Object.create(null)
  const canWrite = typeof g.createImageData === 'function' && typeof g.putImageData === 'function'
  const data = canWrite ? g.createImageData(stride,64) : null
  const mask = canWrite ? g.createImageData(stride,64) : null
  const colors = Object.create(null)
  let current = original
  function bake (i) {
    const pair = pairs[i]
    if (data) {
      data.data.fill(0)
      mask.data.fill(0)
    } else if (frames[pair[0]]) {
      g.clearRect(0,i*64,stride,64)
      g.clearRect(0,i*64+white,stride,64)
    }
    paintFrames(pair[0],i,0)
    paintFrames(pair[1],i,13*64)
    if (data) {
      g.putImageData(data,0,i*64)
      g.putImageData(mask,0,i*64+white)
    }
  }
  function paintFrames (id,i,offset) {
    const animation = frames[id] = []
    const count = emotions[id] ? 13 : 9
    for (let f=0;f<count;f++) {
      const up = id.startsWith('combo') ? 12 : f>=9 && id!=='boss' ? 6 : 0
      const p = pixels()
      const stamp = up ? (x,y,rows,palette,border)=>p.stamp(x,y+up,rows,palette,border) : p.stamp
      if (f>=9) expression(stamp,id,f-9)
      else types[id](stamp,f,current)
      let l=64,r=0,t=64,b=0
      for (let index=0;index<p.pix.length;index++) {
        const value = p.pix[index]
        if (!value) continue
        const x = index%64, y = index>>6
        const px = offset+f*64+x, py = i*64+y
        l = Math.min(l,x)
        t = Math.min(t,y)
        b = Math.max(b,y+1)
        if (data) {
          const color = colors[value] || (colors[value]=parseInt(value.slice(1),16))
          const a = (y*stride+px)*4
          data.data[a]=color>>16
          data.data[a+1]=(color>>8)&255
          data.data[a+2]=color&255
          data.data[a+3]=255
          mask.data[a]=mask.data[a+1]=mask.data[a+2]=mask.data[a+3]=255
        } else {
          let n=1
          while (x+n<64 && p.pix[index+n] === value) n++
          g.fillStyle=value
          g.fillRect(px,py,n,1)
          g.fillStyle='#ffffff'
          g.fillRect(px,py+white,n,1)
          index+=n-1
        }
        r=Math.max(r,index%64+1)
      }
      animation.push({ x:offset+f*64+l, y:i*64+t, left:l-32, top:t-up, w:r-l, h:b-t })
    }
  }
  for (let i=0;i<pairs.length;i++) bake(i)
  function setLook (value) {
    const next = makeLook(value)
    if (current.choice.gender===next.choice.gender &&
        lookOptions.every(option=>current.choice[option.id]===next.choice[option.id])) return
    current = next
    bake(0)
    bake(1)
  }

  function draw (ctx,id,x,y,height,facing,phase,hit,attackStage,progress,emotion) {
    const set = frames[id] || frames.normal
    const f = phase ? 1 + (Math.floor(phase*4/Math.PI)&7) : 0
    const attack = id==='hero' && attackStage>=1 && attackStage<=3 && frames['combo'+attackStage]
    const reaction = emotion && emotions[id]===emotion
    const src = attack ? attack[Math.max(0,Math.min(8,Math.floor((progress||0)*9)))] :
      reaction ? set[9+(Math.floor((phase||0)*2/Math.PI)&3)] : set[f]
    const scale = height/set[0].h
    const w = src.w*scale, h = src.h*scale
    const mirrored = facing < 0
    const dx = (mirrored ? -x : x) + src.left*scale
    const dy = y-(set[0].top+set[0].h-src.top)*scale
    if (mirrored) {
      ctx.save()
      ctx.scale(-1,1)
    }
    ctx.drawImage(sheet,src.x,src.y,src.w,src.h,dx,dy,w,h)
    if (hit > 0) {
      const a = ctx.globalAlpha
      ctx.globalAlpha = a*Math.min(reaction ? 0.34 : 1,hit)
      ctx.drawImage(sheet,src.x,src.y+white,src.w,src.h,dx,dy,w,h)
      ctx.globalAlpha = a
    }
    if (mirrored) ctx.restore()
  }
  return {draw,setLook}
}

module.exports = {createSprites,lookOptions}
