// 角色資料：改平衡只動這裡。passive 為引擎辨識的被動 id。
const ELEMENT_RING = ['火','冰','風','地','雷','鋼','毒','星','暗','光']; // 前者剋後者，環狀
const HEROES = [
 {id:'chuguang',name:'初光',role:'均衡・新手推薦',hp:255,atk:54,def:27,ult:'十字星光線',element:'光',color:'#ffe9a8',passive:'first_strike',passiveText:'首回合普攻 +20%',img:'images/heroes/chuguang.webp'},
 {id:'chiyan',name:'赤焰',role:'玻璃大砲',hp:230,atk:59,def:22,ult:'赤焰風暴',element:'火',color:'#ff5a2e',passive:'low_hp_atk',passiveText:'血量低於 30% 時攻擊 +25%',img:'images/heroes/chiyan.webp'},
 {id:'bingyi',name:'冰翼',role:'控場',hp:240,atk:57,def:25,ult:'雙極螺旋砲',element:'冰',color:'#7fd8ff',passive:'weaken',passiveText:'普攻 20% 使對手下回合傷害 -30%',img:'images/heroes/bingyi.webp'},
 {id:'cangdian',name:'蒼電',role:'連擊',hp:250,atk:54,def:26,ult:'蒼電奔流',element:'雷',color:'#4dc3ff',passive:'combo',passiveText:'普攻 25% 追加一次 40% 傷害',img:'images/heroes/cangdian.webp'},
 {id:'gangyin',name:'鋼印',role:'坦克',hp:270,atk:49,def:32,ult:'鋼印光線',element:'鋼',color:'#c9d6e2',passive:'guard_plus',passiveText:'防禦減傷再 +10%',img:'images/heroes/gangyin.webp'},
 {id:'yeren',name:'夜刃',role:'刺客',hp:240,atk:56,def:24,ult:'夜刃斬擊',element:'暗',color:'#9a6bff',passive:'full_hp_slayer',passiveText:'對滿血對手普攻 +30%',img:'images/heroes/yeren.webp'},
 {id:'xinghuan',name:'星環',role:'法師',hp:235,atk:57,def:24,ult:'星環脈衝',element:'星',color:'#ff8ae2',passive:'energy_plus',passiveText:'每 2 回合多獲得 1 格能量',img:'images/heroes/xinghuan.webp'},
 {id:'jinyi',name:'金翼',role:'速度',hp:245,atk:55,def:26,ult:'金翼閃光',element:'風',color:'#ffd343',passive:'dodge',passiveText:'15% 機率閃避普攻',img:'images/heroes/jinyi.webp'},
 {id:'yinjiao',name:'銀角',role:'重裝',hp:275,atk:48,def:32,ult:'銀河衝擊',element:'地',color:'#e8eef4',passive:'ult_resist',passiveText:'受必殺傷害 -20%',img:'images/heroes/yinjiao.webp'},
 {id:'ziyao',name:'紫曜',role:'均衡・後期',hp:260,atk:51,def:31,ult:'紫曜光輪',element:'毒',color:'#b46cff',passive:'regen',passiveText:'每回合結束回復 6 HP',img:'images/heroes/ziyao.webp'},
];
const MONSTERS = [
 {id:'embraspine',name:'焰脊巨龍',role:'均衡',hp:260,atk:52,def:28,ult:'蒼焰吐息',element:'火',color:'#35c8ff',passive:'burn',passiveText:'普攻附帶燃燒（下回合 -8 HP）',img:'images/game/embraspine.webp'},
 {id:'trihydra',name:'三首金雷龍',role:'爆發',hp:245,atk:56,def:24,ult:'三重雷擊',element:'雷',color:'#ffd343',passive:'ult_plus',passiveText:'必殺傷害 +15%',img:'images/game/trihydra.webp'},
 {id:'lumimoth',name:'鱗光天蛾',role:'控場',hp:210,atk:48,def:22,ult:'鱗粉風暴',element:'風',color:'#2ee6c8',passive:'miss_aura',passiveText:'20% 使對手普攻落空',img:'images/game/lumimoth.webp'},
 {id:'ironwyrm',name:'鋼甲機龍',role:'坦克',hp:255,atk:50,def:34,ult:'零度冷凍砲',element:'鋼',color:'#bfe9ff',passive:'armor',passiveText:'受普攻傷害 -15%',img:'images/game/ironwyrm.webp'},
 {id:'crystalord',name:'星晶魔龍',role:'法師',hp:235,atk:58,def:25,ult:'晶簇光束',element:'星',color:'#b46cff',passive:'energy_plus',passiveText:'每 2 回合多獲得 1 格能量',img:'images/game/crystalord.webp'},
 {id:'galewing',name:'赤翼風神',role:'速度',hp:225,atk:55,def:22,ult:'音爆俯衝',element:'風',color:'#ff7a3c',passive:'dodge',passiveText:'15% 機率閃避普攻',img:'images/game/galewing.webp'},
 {id:'spikeshell',name:'棘甲背龍',role:'重裝反傷',hp:275,atk:46,def:36,ult:'尖刺翻滾',element:'地',color:'#ffb347',passive:'reflect',passiveText:'受普攻時反彈 8 點傷害',img:'images/game/spikeshell.webp'},
 {id:'abyssweb',name:'深淵巨蛛',role:'控場',hp:235,atk:50,def:27,ult:'天羅絲網',element:'毒',color:'#7dff57',passive:'guard_heal',passiveText:'防禦時額外回復 10 HP',img:'images/game/abyssweb.webp'},
 {id:'dustdemon',name:'微塵甲魔',role:'爆發',hp:250,atk:57,def:26,ult:'微塵光線',element:'地',color:'#ff5a2e',passive:'low_hp_atk',passiveText:'血量低於 30% 時攻擊 +25%',img:'images/game/dustdemon.webp'},
 {id:'islandape',name:'島嶼巨猿',role:'力量',hp:265,atk:54,def:27,ult:'雷霆巨拳',element:'雷',color:'#ffe14d',passive:'heavy_hit',passiveText:'普攻 20% 額外多扣 10 HP',img:'images/game/islandape.webp'},
];
function elementAdvantage(a,b){ // 回傳 1.15 / 0.9 / 1
  const i=ELEMENT_RING.indexOf(a), j=ELEMENT_RING.indexOf(b);
  if(i<0||j<0) return 1;
  if((i+1)%ELEMENT_RING.length===j) return 1.15;
  if((j+1)%ELEMENT_RING.length===i) return 0.9;
  return 1;
}
