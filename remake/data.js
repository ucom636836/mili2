// 角色資料：改平衡只動這裡。passive 為引擎辨識的被動 id。
// spd 移動速度倍率；size 場上大小；face 圖片原本面向（1 右、-1 左）
// cut 場上用的圖（目前與 img 相同，stage 會自動柔邊融入場景）；有真去背圖時把 cut 改成去背檔；全身圖加 full:true；
// 有分解動作圖可再加 poses:{light,heavy,guard,hit,jump,ult,win}，缺的動作自動沿用 cut。
const ELEMENT_RING = ['火','冰','風','地','雷','鋼','毒','星','暗','光']; // 前者剋後者，環狀
const HEROES = [
 {id:'chuguang',name:'初光',role:'均衡・新手推薦',hp:255,atk:54,def:27,ult:'十字星光線',element:'光',color:'#ffe9a8',spd:1,size:1,face:-1,passive:'first_strike',passiveText:'每局首次命中傷害 +50%',img:'images/heroes/chuguang.webp?v=ab29893',cut:'images/heroes/chuguang.webp?v=ab29893',full:true},
 {id:'chiyan',name:'赤焰',role:'玻璃大砲',hp:230,atk:59,def:22,ult:'赤焰風暴',element:'火',color:'#ff5a2e',spd:1.08,size:1,face:-1,passive:'low_hp_atk',passiveText:'血量低於 30% 時傷害 +25%',img:'images/heroes/chiyan.webp?v=ab29893',cut:'images/heroes/chiyan.webp?v=ab29893',full:true},
 {id:'bingyi',name:'冰翼',role:'控場',hp:240,atk:55,def:25,ult:'雙極螺旋砲',element:'冰',color:'#7fd8ff',spd:1,size:1,face:-1,passive:'weaken',passiveText:'重擊命中使對手 4 秒內傷害 -25%',img:'images/heroes/bingyi.webp?v=ab29893',cut:'images/heroes/bingyi.webp?v=ab29893',full:true},
 {id:'cangdian',name:'蒼電',role:'連擊',hp:250,atk:54,def:26,ult:'蒼電奔流',element:'雷',color:'#4dc3ff',spd:1.1,size:1,face:-1,passive:'combo',passiveText:'輕攻 25% 機率追加 40% 傷害',img:'images/heroes/cangdian.webp?v=ab29893',cut:'images/heroes/cangdian.webp?v=ab29893',full:true},
 {id:'gangyin',name:'鋼印',role:'坦克',hp:270,atk:49,def:32,ult:'鋼印光線',element:'鋼',color:'#c9d6e2',spd:0.88,size:1.06,face:-1,passive:'guard_plus',passiveText:'防禦減傷再 +10%，不易破防',img:'images/heroes/gangyin.webp?v=ab29893',cut:'images/heroes/gangyin.webp?v=ab29893',full:true},
 {id:'yeren',name:'夜刃',role:'刺客',hp:246,atk:56,def:24,ult:'夜刃斬擊',element:'暗',color:'#9a6bff',spd:1.2,size:1,face:-1,passive:'full_hp_slayer',passiveText:'對手血量高於 80% 時傷害 +20%',img:'images/heroes/yeren.webp?v=ab29893',cut:'images/heroes/yeren.webp?v=ab29893',full:true},
 {id:'xinghuan',name:'星環',role:'法師',hp:235,atk:57,def:24,ult:'星環脈衝',element:'星',color:'#ff8ae2',spd:1,size:1,face:-1,passive:'energy_plus',passiveText:'能量累積 +30%',img:'images/heroes/xinghuan.webp?v=ab29893',cut:'images/heroes/xinghuan.webp?v=ab29893',full:true},
 {id:'jinyi',name:'金翼',role:'速度',hp:245,atk:52,def:26,ult:'金翼閃光',element:'風',color:'#ffd343',spd:1.22,size:1,face:-1,passive:'dodge',passiveText:'10% 機率閃避普攻',img:'images/heroes/jinyi.webp?v=ab29893',cut:'images/heroes/jinyi.webp?v=ab29893',full:true},
 {id:'yinjiao',name:'銀角',role:'重裝',hp:275,atk:48,def:32,ult:'銀河衝擊',element:'地',color:'#e8eef4',spd:0.86,size:1.08,face:-1,passive:'ult_resist',passiveText:'受必殺傷害 -25%',img:'images/heroes/yinjiao.webp?v=ab29893',cut:'images/heroes/yinjiao.webp?v=ab29893',full:true},
 {id:'ziyao',name:'紫曜',role:'均衡・後期',hp:260,atk:51,def:31,ult:'紫曜光輪',element:'毒',color:'#b46cff',spd:0.98,size:1.02,face:-1,passive:'regen',passiveText:'每 3 秒回復 2 HP',img:'images/heroes/ziyao.webp?v=ab29893',cut:'images/heroes/ziyao.webp?v=ab29893',full:true},
];
const MONSTERS = [
 {id:'embraspine',name:'焰脊巨龍',role:'均衡',hp:250,atk:52,def:28,ult:'蒼焰吐息',element:'火',color:'#35c8ff',spd:0.96,size:1.1,face:1,passive:'burn',passiveText:'重擊附帶燃燒，3 秒共 -12 HP',img:'images/game/embraspine.svg',cut:'images/cut/embraspine.webp?v=20270102d',full:true},
 {id:'trihydra',name:'三首金雷龍',role:'爆發',hp:250,atk:56,def:24,ult:'三重雷擊',element:'雷',color:'#ffd343',spd:0.96,size:1.12,face:1,passive:'ult_plus',passiveText:'必殺傷害 +15%',img:'images/game/trihydra.svg',cut:'images/cut/trihydra.webp?v=20270102d',full:true},
 {id:'lumimoth',name:'鱗光天蛾',role:'控場',hp:245,atk:53,def:22,ult:'鱗粉風暴',element:'風',color:'#2ee6c8',spd:1.18,size:1,face:-1,passive:'miss_aura',passiveText:'14% 機率使對手普攻落空',img:'images/game/lumimoth.svg',cut:'images/cut/lumimoth.webp?v=20270102d',full:true},
 {id:'ironwyrm',name:'鋼甲機龍',role:'坦克',hp:255,atk:50,def:34,ult:'零度冷凍砲',element:'鋼',color:'#bfe9ff',spd:0.86,size:1.1,face:-1,passive:'armor',passiveText:'受普攻傷害 -12%',img:'images/game/ironwyrm.svg',cut:'images/cut/ironwyrm.webp?v=20270102d',full:true},
 {id:'crystalord',name:'星晶魔龍',role:'法師',hp:235,atk:58,def:25,ult:'晶簇光束',element:'星',color:'#b46cff',spd:0.98,size:1.08,face:1,passive:'energy_plus',passiveText:'能量累積 +30%',img:'images/game/crystalord.svg',cut:'images/cut/crystalord.webp?v=20270102d',full:true},
 {id:'galewing',name:'赤翼風神',role:'速度',hp:245,atk:55,def:22,ult:'音爆俯衝',element:'風',color:'#ff7a3c',spd:1.22,size:1.08,face:1,passive:'dodge',passiveText:'12% 機率閃避普攻',img:'images/game/galewing.svg',cut:'images/cut/galewing.webp?v=20270102d',full:true},
 {id:'spikeshell',name:'棘甲背龍',role:'重裝反傷',hp:275,atk:46,def:36,ult:'尖刺翻滾',element:'地',color:'#ffb347',spd:0.84,size:1.06,face:-1,passive:'reflect',passiveText:'反彈所受普攻傷害的 15%',img:'images/game/spikeshell.svg',cut:'images/cut/spikeshell.webp?v=20270102d',full:true},
 {id:'abyssweb',name:'深淵巨蛛',role:'控場',hp:260,atk:55,def:27,ult:'天羅絲網',element:'毒',color:'#7dff57',spd:1.06,size:1.08,face:1,passive:'guard_heal',passiveText:'成功防禦時回復 3 HP',img:'images/game/abyssweb.svg',cut:'images/cut/abyssweb.webp?v=20270102d',full:true},
 {id:'dustdemon',name:'微塵甲魔',role:'爆發',hp:250,atk:57,def:26,ult:'微塵光線',element:'地',color:'#ff5a2e',spd:0.98,size:1.1,face:-1,passive:'low_hp_atk',passiveText:'血量低於 30% 時傷害 +25%',img:'images/game/dustdemon.svg',cut:'images/cut/dustdemon.webp?v=20270102d',full:true},
 {id:'islandape',name:'島嶼巨猿',role:'力量',hp:265,atk:54,def:27,ult:'雷霆巨拳',element:'雷',color:'#ffe14d',spd:1,size:1.1,face:-1,passive:'heavy_hit',passiveText:'重擊傷害 +20%',img:'images/game/islandape.svg',cut:'images/cut/islandape.webp?v=20270102d',full:true},
];
function elementAdvantage(a,b){ // 回傳 1.10 / 0.95 / 1（平衡調整：相剋 +10%／-5%）
  const i=ELEMENT_RING.indexOf(a), j=ELEMENT_RING.indexOf(b);
  if(i<0||j<0) return 1;
  if((i+1)%ELEMENT_RING.length===j) return 1.10;
  if((j+1)%ELEMENT_RING.length===i) return 0.95;
  return 1;
}
