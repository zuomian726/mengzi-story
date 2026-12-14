'use strict'

// 以 2×2 像素为一格，所有装饰在切换场地时一次性绘制。
// 开放区域为 (110,100)~(590,350)，教室的课桌按世界坐标固定。
function makeInterior(makeCanvas, id) {
  const canvas = makeCanvas(1400, 900)
  const ctx = canvas.getContext('2d')
  const lab = id === 'lab', hall = id === 'hall', music = id === 'music', lib = id === 'library'
  const cls = !lab && !hall && !music && !lib
  const dark = '#343655', ink = '#4a4153', sky = '#83cbe8', white = '#fff7dd'
  const shade = 'rgba(38,38,76,.22)', soft = 'rgba(41,40,79,.105)', light = 'rgba(255,249,216,.22)'
  // 上墙、下墙、木作暗面、木作亮面、装饰色、深色装饰
  const theme = lab ? ['#e3efe5','#9dc8ce','#436188','#91b3c5','#5cbccc','#26638a']
    : lib ? ['#f7dcae','#c78657','#69465a','#d28c51','#579787','#336564']
      : music ? ['#ffe1ba','#cc8b83','#6a4556','#db9869','#d26a69','#8c4d64']
        : hall ? ['#ffebbb','#8cbdc1','#4e657b','#80abbd','#4697b5','#325e8a']
          : ['#ffe7b7','#9bc1b1','#865255','#d78c51','#3f9b83','#2d6769']
  const [wall, lower, post, trim, color, deep] = theme
  let state = ({class:754, library:308, music:401, lab:218, hall:95})[id] || 121
  function rng(n) {
    state = ((state * 1664525 + 1013904223) >>> 0)
    return Math.floor(state / 4294967296 * n)
  }
  function pick(a) { return a[rng(a.length)] }
  let old, flooring = false
  function r(x,y,w,h,c) {
    if (flooring) {
      const x2=Math.min(600,x+w), y2=Math.min(362,y+h)
      x=Math.max(100,x); y=Math.max(97,y)
      w=x2-x; h=y2-y
    }
    if (w < 1 || h < 1) return
    if (c !== old) { ctx.fillStyle = c; old = c }
    ctx.fillRect(Math.round(x)*2,Math.round(y)*2,Math.round(w)*2,Math.round(h)*2)
  }
  function line(x,y,X,Y,c,size=1) {
    const n=Math.max(1,Math.abs(X-x),Math.abs(Y-y))
    for (let i=0;i<=n;i++) r(x+(X-x)*i/n,y+(Y-y)*i/n,size,size,c)
  }
  function frame(x,y,w,h,c,k=1) {
    r(x,y,w,k,c); r(x,y+h-k,w,k,c); r(x,y+k,k,h-2*k,c); r(x+w-k,y+k,k,h-2*k,c)
  }
  function box(x,y,w,h,base,edge=ink,lit=light,depth=shade) {
    r(x,y,w,h,edge); r(x+1,y+1,w-2,h-2,base)
    r(x+1,y+1,w-2,1,lit); r(x+1,y+2,1,h-3,lit)
    r(x+1,y+h-2,w-2,1,depth); r(x+w-2,y+2,1,h-4,depth)
  }
  function oval(x,y,a,b,c) {
    for (let j=-b;j<=b;j++) {
      const length=Math.round(a*Math.sqrt(1-j*j/((b+.24)*(b+.24))))
      r(x-length,y+j,length*2+1,1,c)
    }
  }
  function ring(x,y,a,b,c,size=1) {
    for (let j=-b;j<=b;j++) {
      const x1=Math.round(a*Math.sqrt(1-j*j/(b*b)))
      const x2=Math.abs(j)>b-size ? 0 : Math.round((a-size)*Math.sqrt(1-j*j/((b-size)*(b-size))))
      r(x-x1,y+j,x1-x2+1,1,c); r(x+x2,y+j,x1-x2+1,1,c)
    }
  }
  function star(x,y,a,c) {
    for (let i=0;i<a;i++) {
      const b=i===0 ? a : Math.floor((a-i)*(a-i)/a*.44)
      r(x-b,y+i,2*b+1,1,c)
      if (i) r(x-b,y-i,2*b+1,1,c)
    }
  }
  function note(x,y,h,c) {
    oval(x,y,Math.round(h/4),Math.round(h/6),c)
    r(x+Math.round(h/4)-1,y-h,Math.ceil(h/10),h,c)
    line(x+Math.round(h/4),y-h,x+Math.round(h*.57),y-Math.round(h*.68),c,Math.ceil(h/6))
  }
  function openBook(x,y,s,c,shadow) {
    for (const d of [-1,1]) {
      for (let i=0;i<s;i++) {
        const h=Math.round(Math.sin(i/s*2.4)*s*.16)
        r(x+d*i,y-h,1,Math.round(s*.72),c)
        r(x+d*i,y-h+Math.round(s*.72),1,Math.ceil(s/12),shadow)
        if (i>s*.17 && i<s*.82) {
          for(let j=1;j<=3;j++) r(x+d*i,y-h+Math.round(s*j*.17),1,1,shadow)
        }
      }
    }
    r(x,y,1,s*.75,shadow)
  }

  // 拼花木板、地砖和上蜡后的局部反光。
  function floor() {
    if (lab || hall) {
      const tones = hall ? ['#d5cbb1','#dacfb6','#d3c8b0','#d7cbb3','#d1c8b4'] :
        ['#adcacc','#b2cfd0','#b6d0ce','#afcac9','#b1cbcd']
      const size = hall ? 24 : 18
      r(92,80,516,294,hall?'#b4ac9e':'#89adb8')
      for(let j=0; j<Math.ceil(292/size); j++) for(let i=(lab?-14:-11);i<=(lab?14:10);i++) {
        const x=350+i*size, y=225+(j-(hall?6:8))*size
        r(x+1,y+1,size-1,size-1,pick(tones))
        r(x+1,y+1,size-1,1,light); r(x+1,y+2,1,size-2,light)
        if(hall && (i+j)%2) r(x+1,y+1,size-1,size-1,'rgba(122,137,154,.09)')
        if ((i+j)%2===0 && hall) {
          r(x-2,y-1,5,3,'#809aac');r(x-1,y-2,3,5,'#809aac')
          r(x,y,1,1,white)
        }
        if(rng(5)===0) r(x+2,y+size-3,3+rng(6),1,soft)
      }
      if(lab) {
        // 科学实验室地砖中的电路板和分子图。
        const trace='rgba(49,107,134,.23)', joint='rgba(54,107,122,.29)'
        for (const sx of [-1,1]) for (const sy of [-1,1]) {
          for(let n=0;n<3;n++) {
            const x=350+sx*(119+n*12), y=225+sy*(78-n*14)
            const end=x-sx*(11+n*6)
            r(sx===1?x:109,y,sx===1?592-x:x-109,1,trace)
            line(x,y,end,y+sy*(11+n*6),trace)
            ring(end,y+sy*(11+n*6),3,3,joint)
          }
        }
        const hex = [[-30,0],[-15,-22],[15,-22],[30,0],[15,22],[-15,22],[-30,0]]
        for(const [cx,cy] of [[350,225],[395,247],[305,203]]) {
          for (let i=0;i<6;i++) {
            const [x,y]=hex[i], [X,Y]=hex[i+1]
            line(cx+x,cy+y,cx+X,cy+Y,trace,2)
            oval(cx+x,cy+y,4,3,joint)
          }
        }
        ring(350,225,18,13,trace)
        for(const x of [178,490]) for (let n=0;n<3;n++) {
          r(x+n*7,222,4,4,trace); r(x+n*7,229,4,2,trace)
        }
      } else {
        // 走廊地面嵌入蓝灰腰线、罗盘和指引箭头。
        const tint='rgba(58,105,148,.29)'
        for (const x of [148,550]) {
          r(x,95,3,108,tint);r(x,247,3,113,tint)
          r(x+5,95,1,108,tint);r(x+5,247,1,113,tint)
        }
        for (const y of [153,297]) {
          for(const x of [110,385]) {
            r(x,y,205,3,tint); r(x,y+5,205,1,tint)
          }
        }
        oval(350,225,72,49,'rgba(130,163,165,.18)')
        ring(350,225,72,49,tint,2);ring(350,225,66,44,tint)
        ring(350,225,44,30,tint)
        for(let i=0;i<8;i++) {
          const t=Math.PI*i/4, len=i%2===0?1:.65
          const x=350+Math.round(60*Math.cos(t)*len),y=225+Math.round(39*Math.sin(t)*len)
          for(const sign of [-1,1]) {
            const ax=350+Math.round(14*Math.cos(t)+sign*7*Math.sin(t))
            const ay=225+Math.round(10*Math.sin(t)-sign*6*Math.cos(t))
            line(x,y,ax,ay,tint)
            line(ax,ay,350+Math.round(7*Math.cos(t)),225+Math.round(5*Math.sin(t)),tint)
          }
          line(x,y,350+Math.round(7*Math.cos(t)),225+Math.round(5*Math.sin(t)),tint)
        }
        star(350,225,11,tint)
        for(const d of [-1,1]) for(let n=0;n<3;n++) {
          const x=350+d*(138+12*n)
          line(x,225,x-7*d,218,tint,3);line(x,225,x-7*d,232,tint,3)
        }
      }
    } else {
      const tones=lib ? ['#b37d60','#b78164','#b67b58','#bd8767','#ba8462'] :
        music ? ['#c38f7f','#ca9380','#c6907c','#cd9b85','#c99380'] :
          ['#d8aa77','#dcb17e','#dfb480','#d6a677','#d7ac7a']
      const grout=lib?'#976248':music?'#ab776e':'#c19369'
      r(92,84,516,292,grout)
      for(let y=92;y<365;y+=11) {
        for(let x=65-rng(35);x<600;x+=54) {
          r(x+1,y,53,10,pick(tones));r(x+1,y,53,1,'rgba(255,225,166,.29)')
          r(x+1,y,1,10,'rgba(255,225,166,.20)')
          for(let m=0;m<3;m++) {
            const k=x+3+rng(22)
            r(k,y+2+rng(7),5+rng(18),1,m?'rgba(255,242,181,.105)':'rgba(100,51,54,.085)')
          }
          if(rng(7)===0) {
            r(x+43,y+5,6,1,soft);r(x+45,y+4,3,1,soft)
          }
        }
      }
      if(lib) {
        // 低饱和织毯，双线包边和藏书章。
        for(const x of [143,549]) for(let y=130;y<=321;y+=3) r(x,y,8,2,'#e6bd84')
        r(149,125,404,202,shade);r(148,123,403,201,'#6d4652')
        r(150,125,399,197,'#64978e')
        for(let y=127;y<322;y+=4) r(150,y,399,1,'rgba(17,64,74,.06)')
        const weave='rgba(234,209,153,.51)'
        frame(154,129,391,189,weave,2);frame(158,133,383,181,weave)
        frame(166,141,367,165,'rgba(61,101,106,.45)')
        for(const x of [161,537]) for(const y of [136,310]) {
          oval(x,y,8,8,'#508584');star(x,y,7,weave)
        }
        for(const x of [191,509]) for(let y=160;y<=290;y+=16) star(x,y,3,'rgba(245,223,163,.22)')
        const pale='rgba(232,208,152,.28)', faded='rgba(53,98,107,.33)'
        ring(350,225,66,47,pale,2);ring(350,225,60,42,pale)
        openBook(350,215,38,pale,faded)
        for(const x of [255,445]) {star(x,225,8,pale);r(x-22,225,14,1,pale);r(x+9,225,14,1,pale)}
      } else if(music) {
        const accent='rgba(100,58,88,.24)',ivory='rgba(255,230,186,.40)'
        for(const y of [117,319]) {
          r(129,y,442,15,accent)
          for (let i=0;i<44;i++) {
            const x=130+i*10
            r(x,y+1,9,13,ivory)
            if (![2,6].includes(i%7)) r(x+8,y+1,4,8,accent)
          }
        }
        for(let x=111;x<590;x++) {
          const wave=Math.round(Math.sin((x-160)*.019)*27)
          for(let n=0;n<5;n++) r(x,209+wave+n*8,1,1,'rgba(109,59,92,.21)')
        }
        for(let x=152;x<=564;x+=48) {
          const wave=Math.round(Math.sin((x-160)*.019)*27)
          note(x,217+wave+8*rng(4),13+rng(8),accent)
        }
        for(const x of [179,482]) for(const y of [155,281]) star(x,y,6,ivory)
      } else {
        // 课桌之间的白粉笔跳房子和几何涂鸦。
        const chalk='rgba(255,244,198,.41)'
        for(const x of [158,524]) for(const y of [135,292]) {
          line(x,y+16,x+9,y,chalk);line(x+9,y,x+18,y+16,chalk);r(x,y+16,19,1,chalk)
          ring(x+9,y+10,14,12,chalk)
        }
        for(let i=0;i<7;i++) {
          const y=162+i*17, doubled=i===1 || i===4
          frame(doubled?326:338,y,doubled?49:25,18,chalk)
          if (doubled) r(350,y,1,17,chalk)
          if(i===6 || i===0) star(350,y+8,5,chalk)
        }
        // 跳房子编号，从靠近操场的一端起跳。
        const numbers=['010110010010111','111001111100111','111001111001111',
          '101101111001001','111100111001111','111100111101111','111001001010010']
        const positions=[[350,5],[338,4],[362,4],[350,3],[350,2],[338,1],[362,1]]
        positions.forEach(([x,row],i)=>{
          for (let k=0;k<15;k++) if(numbers[i][k]==='1') r(x-3+k%3*2,166+row*17+Math.floor(k/3)*2,2,2,chalk)
        })
        for(const x of [275,425]) {
          for(const y of [130,316]) { star(x,y,7,chalk);star(x+11,y-5,3,chalk) }
        }
      }
    }
    for(let i=0;i<710;i++) r(107+rng(485),100+rng(253),1+rng(3),1,i%3?'rgba(255,252,222,.09)':'rgba(48,40,69,.06)')
  }
  // 朝向操场的推窗、窗外树影和釉面砖窗台。
  function windowBay(x,w) {
    box(x-2,20,w+4,55,post);box(x,21,w,52,'#5681a1',ink)
    r(x+3,24,w-6,43,sky);r(x+3,37,w-6,17,'#b3e4f0')
    r(x+8,35,18,3,'#ecf9ed');r(x+11,33,8,3,'#ecf9ed')
    r(x+3,56,w-6,13,'#508779')
    for(let i=0;i<Math.floor(w*.84);i++) {
      const a=x+6+rng(w-12), b=45+rng(19)
      oval(a,b,3+rng(2),3,pick(['#5c9b61','#79b65b','#9acb65','#62a569']))
      r(a-2,b-2,3,2,'#cfe66e')
    }
    for(let i=1;i<30;i++) {
      r(x+10+i,63-i,3,1,'rgba(255,255,242,.27)')
      r(x+15+i,63-i,1,1,'rgba(255,255,242,.27)')
    }
    for(let q=0;q<=3;q++) {
      const a=x+Math.round(q*(w-4)/3)
      r(a,22,4,49,'#426080');r(a+1,22,2,49,'#fff6d5')
    }
    box(x,34,w,4,'#b0ced8',post,white)
    box(x-3,68,w+6,6,'#e0be8b',post,white)
    r(x-1,74,w+3,3,shade)
    for (const d of [-1,1]) {
      for(let k=0;k<4;k++) {
        const a=d<0?x+k*2:x+w-2-k*2
        r(a,20,2,43-k*8,k%2?'#94b7cf':'#c7e2e5')
        r(a,58-k*8,2,4,'#6f95b3')
      }
    }
    box(x-3,16,w+6,6,trim,post)
  }
  function plant(x,y) {
    oval(x+2,y,11,3,shade)
    box(x-6,y-10,12,11,'#b45b4e',ink,'#ffe295')
    r(x-4,y-7,3,6,'#e99565')
    box(x-8,y-12,16,5,'#e17d55',ink,'#ffd794')
    r(x-1,y-28,2,16,'#406447')
    for(let k=0;k<8;k++) {
      const s=k%2?-1:1, a=x+s*(3+rng(4)), b=y-27+Math.floor(k/2)*4
      oval(a,b,5,4,'#2d5d57');oval(a-s,b-1,4,3,k%3?'#5c9c50':'#98bd4f')
      r(a-2,b-3,4,2,'#c7dc63');r(a+2,b-2,2,1,'#94c455')
    }
  }
  function books(x,y,w,rows) {
    box(x,y,w,rows*15+6,'#84554a',ink,'#e2b162')
    for(let j=0;j<rows;j++) {
      const Y=y+3+j*15
      r(x+3,Y,w-6,13,'#573c4d')
      for(let i=x+4;i<x+w-6;) {
        const h=6+rng(6), width=2+rng(3)
        const c=pick(['#c36255','#759bb3','#c78a58','#71a587','#9b7999','#dcbb72','#ded5b1','#66817d'])
        r(i,Y+12-h,width,h,c);r(i,Y+12-h,1,h,light)
        r(i,Y+14-h,width,1,light);r(i,Y+10,width,1,shade)
        if(rng(4)===0) r(i,Y+8,width,1,'#e4d0a3')
        i+=width+1
      }
      r(x+2,Y+13,w-4,2,'#d89356');r(x+2,Y+13,w-4,1,'#f2bb6a')
    }
    box(x-1,y-3,w+2,6,'#ce8851',ink,'#ffd289')
    r(x,y+rows*15+6,w,3,shade)
  }
  function lockers(x,y,n,h) {
    const w=17*n+4
    box(x,y,w,h,post,ink)
    for(let i=0;i<n;i++) {
      const X=x+2+i*17, f=hall?['#86b8c5','#77a4ba','#89b2cc'][i%3]:lower
      box(X,y+2,17,h-5,f,deep,'#d0e8db')
      for(let j=0;j<3;j++) r(X+4,y+6+3*j,9,1,deep)
      r(X+12,y+Math.round(h/2),2,5,deep);r(X+12,y+Math.round(h/2),1,4,white)
      r(X+4,y+h-11,8,4,white);r(X+5,y+h-10,5,1,'#a1b2b5')
    }
    box(x-1,y-3,w+2,5,trim,post,white)
    r(x,y+h,w,3,shade)
  }
  function notebook(x,y,c) {
    r(x+1,y+1,10,8,shade);r(x,y,10,7,ink);r(x+1,y,9,6,c);r(x+1,y,1,6,light)
    r(x+3,y+1,5,2,white);r(x+2,y+6,7,1,'#f8dda8')
  }
  function desk(cx,cy,kind) {
    const x=cx-30,y=cy-13
    oval(cx+1,cy+11,32,6,shade)
    for(const a of [x+6,x+36]) {
      box(a,y,18,12,'#9c5c42')
      box(a,y-1,18,7,'#d99153',ink,'#ffda7f')
      r(a+3,y+3,12,1,'#a95f47')
    }
    for(let i=0;i<2;i++) {
      const X=x+30*i
      for(const p of [X+2,X+24]) {
        r(p,y+14,4,12,dark);r(p+1,y+16,2,8,'#8e959c');r(p+1,y+21,1,3,'#ded8c6')
        r(p-1,y+25,6,2,dark)
      }
      box(X+2,y+12,26,10,'#ae6841',ink,'#edaa59')
      r(X+5,y+16,20,4,'#784d4b');r(X+5,y+17,18,1,'#d29655')
      box(X,y+4,30,11,'#eda959',ink,'#ffe589')
      r(X+1,y+12,28,1,'#bc7646');r(X+3,y+6,15,1,'#f9c273')
      if ((kind+i)%3===0) {
        openBook(X+14,y+6,7,'#fff6d7','#8895a1')
        r(X+23,y+6,1,6,'#526799')
      } else if((kind+i)%3===1) notebook(X+11,y+5,kind===3?'#6ba999':'#d76053')
    }
  }
  function lesson(x) {
    // “语文”板书使用手绘点阵，烘焙和运行时均不依赖系统字体。
    const glyphs = [
      [
        '.#............',
        '..#..########.',
        '........#.....',
        '.......#......',
        '......######..',
        '###....#...#..',
        '..#...#....#..',
        '..#.##########',
        '..#...........',
        '..#...#######.',
        '..#.#.#.....#.',
        '..##..#.....#.',
        '..#...#######.',
        '......#.....#.'
      ],[
        '.....##.......',
        '......##......',
        '..............',
        '##############',
        '...#......#...',
        '...##....##...',
        '....#....#....',
        '....##..##....',
        '.....####.....',
        '......##......',
        '....######....',
        '...##....##...',
        '.###......###.',
        '##..........##'
      ]
    ]
    glyphs.forEach((rows,n) => rows.forEach((row,j) => {
      for(let i=0;i<row.length;i++) if(row[i]==='#') {
        r(x+10+n*36+i*2,31+j*2,2,2,(i+j)%7?'#fff6d9':'#eee9d0')
      }
    }))
    r(x+10,60,63,1,'#9ac4a8')
    r(x+35,60,13,1,'#e9ca8a')
  }
  function landscape(x) {
    // 《登鹳雀楼》：远山、斜阳、黄河和近处的层楼。
    const gold='#ffe39c', mist='#98cdbd', chalk='#e2e9c7', water='#91cdc5'
    oval(x+32,40,7,7,'#f4c279')
    oval(x+32,39,6,6,gold)
    r(x+11,36,13,1,chalk);r(x+15,34,6,1,chalk)
    r(x+39,40,8,1,mist)
    for(const [a,b] of [[43,33],[51,36]]) {
      r(x+a,b,2,1,chalk);r(x+a+2,b+1,1,1,chalk);r(x+a+3,b,2,1,chalk)
    }
    for (const [a,b,h,c] of [[7,19,9,mist],[18,32,6,mist],[31,45,11,chalk],[46,57,7,mist]]) {
      const e=Math.min(70,b+b-a)
      line(x+a,49,x+b,49-h,c);line(x+b,49-h,x+e,49,c)
    }
    r(x+7,50,68,1,water)
    for (const [a,b,w] of [[10,53,18],[31,52,11],[26,54,12],[23,56,14],[17,58,25],[10,60,20],[43,54,7],[46,58,11],[61,56,10]]) {
      r(x+a,b,w,1,a===10||a===43?water:gold)
    }
    r(x+51,52,25,2,chalk)
    for(let k=0;k<2;k++) {
      const y=34+k*9
      r(x+58-k,y+4,11+2*k,5,'#8a7762')
      for (const j of [-1,0,1]) r(x+63+j*(4+k),y+4,1,6,gold)
      line(x+63,y,x+55-k*2,y+4,chalk);line(x+63,y,x+71+k*2,y+4,chalk)
      r(x+54-k*2,y+4,19+k*4,1,chalk)
      r(x+54-k*2,y+3,1,2,gold);r(x+72+k*2,y+3,1,2,gold)
    }
    r(x+63,31,1,4,gold)
  }
  function chalkboard(x,w) {
    box(x,24,w,45,'#ba8051',ink,'#fcd98c')
    box(x+3,27,w-6,38,'#356564','#523d4a','#7c9183')
    const chalk='#dce5c5'
    if(music) {
      for(let i=0;i<5;i++) r(x+9,38+4*i,w-18,1,'#779c8c')
      for(let i=0;i<5;i++) note(x+13+i*13,42+rng(14),10,chalk)
    } else if(lab) {
      ring(x+21,46,10,9,chalk);oval(x+21,46,3,3,'#fdd386')
      line(x+33,50,x+51,39,chalk);line(x+51,39,x+66,45,chalk)
      for(const a of [[33,50],[51,39],[66,45]])oval(x+a[0],a[1],3,3,chalk)
    } else if (x<350) lesson(x)
    else landscape(x)
    box(x-1,65,w+2,5,'#ce915d',ink,'#f6cf94')
    r(x+7,62,10,3,'#dba873');r(x+7,64,10,1,'#63536a')
    r(x+21,64,5,1,white);r(x+27,64,5,1,'#d99d99')
    r(x,70,w,3,shade)
  }
  function piano(x,y) {
    box(x,y,80,35,'#3b3a55','#26243e','#84809b')
    box(x-1,y-2,82,6,'#51506a','#282339','#9a92ae')
    box(x+3,y+5,74,13,'#4b4562','#262337','#686582')
    r(x+32,y+24,16,2,'#ddac64')
    r(x+3,y+17,74,8,'#f7e6bd')
    for(let i=0;i<24;i++) {
      r(x+3+3*i,y+17,1,8,'#846d73')
      if (![2,6].includes(i%7)) r(x+6+3*i,y+17,2,5,'#292744')
    }
    r(x,y+25,80,2,'#211f36')
    for(const a of [x+1,x+73]) box(a,y+25,6,13,'#55485a')
    r(x+32,y+34,5,2,'#dfac5e');r(x+42,y+34,5,2,'#dfac5e')
    openBook(x+40,y+7,11,white,'#8b7891')
    r(x,y+38,80,3,shade)
  }
  function flask(x,y,c) {
    const glass='#cdeee9'
    r(x-3,y-14,7,9,deep);r(x-2,y-14,5,8,glass)
    r(x-4,y-15,9,2,deep);r(x-3,y-15,7,1,white)
    for(let i=0;i<7;i++) {
      const w=3+Math.floor(i*.7)
      r(x-w,y-7+i,2*w+1,1,deep);r(x-w+1,y-7+i,2*w-1,1,i<2?glass:c)
    }
    r(x-7,y,15,1,deep);r(x-3,y-6,1,4,white);r(x+2,y-4,2,2,light)
  }
  function labTable(x,w) {
    box(x,72,w,24,'#9dbbc1',deep,white)
    for(let i=4;i<w-12;i+=17) {
      box(x+i,76,15,17,'#c3d5ca',post);r(x+i+3,79,8,2,deep)
    }
    box(x-2,68,w+4,8,'#557b99',dark,'#a9d9d1')
    for(let i=11;i<w-8;i+=20) flask(x+i,71,pick(['#74c8e0','#a48bc5','#78c98d','#ec9067']))
    r(x,96,w,3,shade)
  }
  function poster(x,y) {
    box(x,y,60,39,'#c78458',ink,'#ffe69e')
    for(const [a,b,c] of [[4,4,white],[25,6,'#ffe791'],[39,10,'#a2d8da']]) {
      r(x+a+2,y+b+2,16,22,shade);r(x+a,y+b,16,22,c)
      r(x+a+5,y+b+4,7,5,pick(['#e99472','#6ea7bb','#89aa71']))
      r(x+a+7,y+b,2,2,'#bc5044')
      for(let i=0;i<3;i++)r(x+a+2,y+b+11+i*3,7+rng(6),1,'#93827e')
    }
  }

  function walls() {
    // 透视外缘及前景墙体，留出上、下两道门。
    r(0,0,700,450,'#444360')
    for(let y=0;y<450;y+=14) for(let x=-20+(y%28?20:0);x<700;x+=40) {
      if (x>=87 && x<564 && y>=11 && y<378) continue
      r(x,y,39,13,pick(['#555576','#585876','#5c5a79','#565974']))
      r(x+1,y,37,1,'#666682')
    }
    r(70,1,560,411,shade);r(78,3,544,404,dark)
    r(81,6,538,397,post);frame(81,6,538,397,trim,3)
    r(89,9,522,381,wall)
    r(92,61,516,36,lower);r(92,59,516,4,post);r(92,59,516,1,trim)
    for(let x=95;x<608;x+=18) {
      r(x,63,1,32,soft); r(x+1,63,1,32,light)
      r(x,10,1,49,'rgba(134,73,73,.06)')
    }
    r(92,10,516,8,shade);r(92,18,516,3,soft)
    box(91,90,518,8,trim,post)
    box(82,5,536,9,trim,dark,'#ffdf93')
    flooring=true
    floor()
    flooring=false
    // 边缘阴影
    r(95,95,510,7,shade);r(95,102,510,4,soft)
    r(103,96,9,270,shade);r(112,96,5,270,soft);r(589,96,10,270,shade)
    r(103,350,496,12,soft)
    for (const x of [88,598]) {
      box(x,10,15,358,trim,post,white)
      r(x+4,14,5,350,light)
      r(x+11,13,2,353,shade)
      for(const y of [13,90,198,246,351]) box(x-3,y,21,9,trim,post)
    }
    box(87,359,526,37,lower,post)
    box(86,358,528,9,trim,dark,'#ffe1a0')
    box(86,391,528,9,trim,dark,'#ffe1a0')
    for(let x=93;x<608;x+=18) {
      r(x,367,1,24,soft);r(x+1,367,1,24,light)
    }
    // 教室内向右下方倾斜的窗格光影。
    for (const x of [119,475]) {
      for(let i=0;i<90;i++) {
        const shift=Math.floor(i*.49)
        if (i%35===16 || i%35===17) continue
        const c=i<33?'rgba(255,249,191,.20)':i<67?'rgba(255,249,191,.145)':'rgba(255,249,191,.085)'
        for(let a=0;a<3;a++) r(x+shift+27*a,98+i,24,1,c)
      }
    }
    for(let j=0;j<35;j++) {
      const a=112+rng(471),b=105+rng(236)
      r(a,b,2,1,light)
    }
  }
  function doors() {
    // 门洞能看到相邻场地的阶梯。
    box(312,12,76,86,post,dark,'#ffeeaa')
    box(316,16,68,83,trim,post,white)
    r(321,21,58,77,dark)
    r(324,22,52,54,'#405175')
    for(let i=0;i<8;i++) {
      r(323,49+6*i,54,5,i<4?'#657693':'#8c9caf')
      r(323,49+6*i,54,1,i<4?'#8895ac':'#b2bcc7')
    }
    for(const x of [315,378]) {
      box(x,23,7,76,trim,post)
      r(x+1,86,5,11,shade)
    }
    box(310,11,80,14,deep,dark,white)
    for(let i=0;i<5;i++) box(316+i*14,13,13,9,'#88bdcb',deep,'#bef7e2')
    box(311,95,78,6,trim,post,'#ffe3ac')
    r(322,98,56,1,'#efc784')
    // 朝下的出口。
    r(315,358,70,47,dark)
    r(320,358,60,45,'#536284')
    for(let i=0;i<7;i++) {
      r(320,358+6*i,60,5,i<3?'#a5a9ae':'#76819d')
      r(320,358+6*i,60,1,i<3?'#e2d1b8':'#9aa9be')
    }
    for(const x of [309,379]) box(x,352,12,53,trim,dark,'#ffe0a7')
    box(317,356,66,5,trim,post,'#ffe9b3')
    if (hall) {
      for(const x of [60,598]) {
        r(x,201,42,48,dark);box(x-2,199,46,6,trim,post);box(x-2,246,46,6,trim,post)
        for(let j=0;j<6;j++) {
          r(x+7*j,205,6,41,'#8e99ac');r(x+7*j,205,1,41,'#ccd2cd')
        }
      }
    }
  }
  function furnish() {
    windowBay(118,86);windowBay(496,86)
    for (const x of [219,397]) {
      if(cls || music || lab) chalkboard(x,84)
      else if(lib) books(x,27,84,4)
      else poster(x+10,25)
    }
    if(music) {
      piano(216,59)
      for(const x of [407,454]) {
        box(x,62,22,35,'#4c4963',dark,'#928398')
        for (const y of [70,85]) {
          oval(x+11,y,7,7,'#262a47');ring(x+11,y,6,6,'#bba56f')
          oval(x+11,y,3,3,'#767084');r(x+9,y-2,2,2,'#ae92a0')
        }
      }
    }
    if(cls) {
      // 黑板下的讲台。
      box(236,76,53,20,'#bb7548',post)
      box(240,79,45,14,'#df9654',post)
      box(233,71,59,9,'#ecad60',ink,'#ffe5a4')
      openBook(263,72,8,white,'#93867a')
      r(236,96,53,3,shade)
      for(let i=0;i<4;i++) desk(i%2?470:230,i<2?175:275,i)
    }
    if(hall) {lockers(115,57,5,40);lockers(496,57,5,40)}
    if(lab) {labTable(212,94);labTable(394,94)}
    for (const x of [88,591]) {
      if(lib) {
        for(const y of [98,165,232,299]) books(x,y,21,4)
      } else if(hall || lab) {
        for(const y of [103,151,258,307]) lockers(x,y,1,42)
      } else {
        for(const y of [103,248]) books(x,y,21,3)
        for(const y of [161,303]) lockers(x,y,1,42)
      }
    }
    for(const x of [121,210,490,580]) plant(x,100)
    for(const x of [111,276,424,589]) plant(x,357)
    if(!hall) for(const x of [104,596]) plant(x,238)
    for(const x of [146,213,437,504]) {
      if(hall || lab) lockers(x,365,3,29)
      else books(x,364,57,2)
    }
    for(const x of [114,285,396,568]) {
      box(x,362,18,32,trim,post)
      box(x+3,366,12,19,deep,post)
      star(x+9,375,5,'#f4cc75')
    }
    // 校园广播的壁挂音箱、出音孔和工作指示灯。
    r(208,7,3,7,ink);r(209,7,1,7,'#eac39a')
    r(198,14,27,23,shade)
    box(196,11,28,23,'#bc805b',ink,'#ffdd94')
    box(198,13,24,19,'#efe3c8',post,white)
    box(200,15,20,12,'#7d8b92',ink,'#c4ccbd')
    for(let j=0;j<3;j++) for(let i=0;i<6;i++){
      r(201+i*3+j%2,17+j*3,2,2,dark)
    }
    r(201,28,8,1,post);r(201,29,6,1,'#b5aa92')
    r(215,28,4,2,'#b24343');r(215,28,2,1,'#ff9d62')
    // 学科挂画。
    r(481,13,23,24,shade)
    box(479,11,23,24,trim,ink,'#ffdd94')
    box(481,13,19,20,white,post)
    if (music) {
      note(488,27,10,deep)
      r(485,29,11,1,color)
    } else if(lab) {
      flask(490,30,color)
    } else if(hall) {
      star(490,22,7,color)
    } else {
      openBook(490,21,7,deep,color)
      line(488,24,494,16,'#b66344',2);r(487,25,2,2,ink)
      r(486,29,9,1,trim)
    }
    for(const x of [136,520]) {
      box(x,10,44,5,'#d8dbbe',post);r(x+3,11,38,2,'#fffed7')
    }
    if(cls || hall || music) for(const start of [226,398]) {
      for(let i=0;i<78;i++) r(start+i,13+Math.round(Math.sin(i/77*Math.PI)*5),1,1,ink)
      for(let i=0;i<7;i++) {
        const x=start+5+i*11,y=14+Math.round(Math.sin((5+i*11)/77*Math.PI)*5)
        const hue=['#d06453','#e9b241','#429f98','#587cad'][i%4]
        for(let j=0;j<7;j++)r(x-3+Math.floor(j/2),y+j,7-Math.floor(j/2)*2,1,hue)
      }
    }
  }
  walls()
  furnish()
  doors()
  return canvas
}

module.exports = { makeInterior }
