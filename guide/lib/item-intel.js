// Enemy item knowledge: which items matter, what build they point to, and how to answer them.
// Item names are the current shop names (deadlock-api 2026-10-23); Korean names come from ITEM_KO.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object') module.exports = api;
  else root.ItemIntel = api;
})(globalThis, () => {
  'use strict';
  // Display language: ui/i18n.js (the global I18N in a window, required in node). Without it, Korean.
  const I18N = (typeof module === 'object' && module.exports ? require('./i18n.js') : globalThis.I18N) || null;
  const L = (ko, en) => (I18N ? I18N.L(ko, en) : ko),
    // Item text: the Korean client's (ITEM_KO desc), or the shop's own English description in English
    // (only where the Korean has one, so both languages show the same items).
    desc = (koText, item) =>
      I18N
        ? I18N.pick(
            koText,
            koText
              ? String(item?.description || '')
                  .replace(/\s+/g, ' ')
                  .replace(/(?<=[a-z])\.(?=[A-Z0-9])/g, '. ')
                  .trim()
              : ''
          )
        : koText;
  // Getters that pick the language when read, so a language switch shows on the next render.
  const localized = (ko, en) => {
    const out = {};
    for (const k of Object.keys(ko)) Object.defineProperty(out, k, { enumerable: true, get: () => L(ko[k], en[k]) });
    return out;
  };
  // Threat groups: what the item does to you, and the answer (counter items by English shop name).
  const THREATS = {
    heal: {
      ko: '회복',
      en: 'Healing',
      tip: '긴 교전에서 계속 회복합니다. 치유 억제를 맞히고 짧게 몰아쳐 끝내세요.',
      tipEn: 'Heals through long fights. Land anti-heal and end it with a short burst.',
      counters: ['Healbane', 'Toxic Bullets', 'Decay'],
      items: [
        'Healing Tempo',
        'Healing Nova',
        'Rescue Beam',
        'Leech',
        'Siphon Bullets',
        'Vampiric Burst',
        'Bullet Lifesteal',
        'Spirit Lifesteal',
        'Restorative Locket',
        'Celestial Blessing',
        'Radiant Regeneration',
        'Infuser',
        'Lifestrike'
      ]
    },
    gunBurst: {
      ko: '무기 폭딜',
      en: 'Gun burst',
      tip: '사격 피해가 매우 큽니다. 긴 사선을 피하고 총탄 방어를 올리세요.',
      tipEn: 'Very high gun damage. Avoid long sightlines and build bullet defense.',
      counters: ['Metal Skin', 'Bullet Resilience', 'Return Fire', 'Plated Armor'],
      items: [
        'Glass Cannon',
        'Crippling Headshot',
        'Lucky Shot',
        'Frenzy',
        'Ricochet',
        'Silencer',
        'Infinite Rounds',
        'Haunting Shot',
        'Armor Piercer',
        'Spiritual Overflow',
        'Headhunter',
        'Sharpshooter',
        'Mercurial Magnum'
      ]
    },
    spiritBurst: {
      ko: '마법 폭딜',
      en: 'Spirit burst',
      tip: '능력 한 번에 큰 피해가 들어옵니다. 마법 저항을 올리고 주요 능력이 빠진 뒤 싸우세요.',
      tipEn: 'One ability combo hits hard. Build Spirit resist and fight after their key abilities are used.',
      counters: ['Spirit Resilience', 'Spirit Shielding', 'Witchmail', 'Counterspell'],
      items: [
        'Echo Shard',
        'Refresher',
        'Boundless Spirit',
        'Spirit Burn',
        'Mystic Reverb',
        'Escalating Exposure',
        'Scourge',
        'Lightning Scroll',
        'Focus Lens',
        'Mystic Conduit',
        'Prism Blast',
        'Mystical Piano',
        'Transcendent Cooldown'
      ]
    },
    control: {
      ko: '제어·침묵',
      en: 'CC · silence',
      tip: '묶이거나 능력이 막힙니다. 약화 감소·마법 해제로 풀고, 뭉쳐 서지 마세요.',
      tipEn: "Locks you down or blocks abilities. Clear it with Debuff Reducer or Dispel Magic, and don't bunch up.",
      counters: ['Debuff Reducer', 'Dispel Magic', 'Unstoppable'],
      items: [
        'Silence Wave',
        'Knockdown',
        'Vortex Web',
        'Disarming Hex',
        'Slowing Hex',
        'Cursed Relic',
        'Arctic Blast',
        'Inhibitor',
        'Capacitor',
        'Shrink Ray',
        'Frostbite Charm'
      ]
    },
    dive: {
      ko: '진입·기습',
      en: 'Dive · gank',
      tip: '갑자기 붙어 옵니다. 혼자 다니지 말고, 진입기에 맞춰 제어기를 아껴 두세요.',
      tipEn: "Jumps on you suddenly. Don't walk alone, and save your CC for their engage.",
      counters: ['Knockdown', 'Slowing Hex', 'Silence Wave'],
      items: [
        'Phantom Strike',
        'Majestic Leap',
        'Warp Stone',
        'Magic Carpet',
        'Shadow Weave',
        'Veil Walker',
        'Shadow Strike',
        'Kinetic Dash'
      ]
    },
    gunDefense: {
      ko: '총탄 방어',
      en: 'Bullet defense',
      tip: '총으로는 잘 안 죽습니다. 마법 피해로 공격하거나 방어 관통을 고려하세요.',
      tipEn: 'Hard to kill with guns. Hit with Spirit damage or consider armor piercing.',
      counters: ['Armor Piercer', 'Spirit Burn', 'Escalating Exposure'],
      items: ['Metal Skin', 'Plated Armor', 'Bullet Resilience', 'Juggernaut', 'Return Fire']
    },
    spiritDefense: {
      ko: '능력 방어',
      en: 'Spirit defense',
      tip: '마법 피해가 덜 들어갑니다. 무기 피해로 마무리하세요.',
      tipEn: 'Takes less Spirit damage. Finish with weapon damage.',
      counters: ['Spirit Shredder', 'Toxic Bullets', 'Crippling Headshot'],
      items: [
        'Spirit Resilience',
        'Witchmail',
        'Spellbreaker',
        'Counterspell',
        "Diviner's Kevlar",
        'Divine Barrier',
        'Spirit Shielding'
      ]
    },
    immune: {
      ko: '면역·무적',
      en: 'Immunity',
      tip: '제어 면역이나 잠깐의 무적이 있습니다. 효과가 끝난 뒤 제어기와 궁극기를 쓰세요.',
      tipEn: 'Has CC immunity or brief invulnerability. Use CC and ultimates after it ends.',
      counters: ['Silence Wave', 'Knockdown'],
      items: ['Unstoppable', 'Ethereal Shift', 'Cheat Death', 'Colossus', 'Indomitable', 'Nullification Burst']
    }
  };
  // ko and tip read in the display language (en and tipEn hold the English).
  for (const t of Object.values(THREATS)) {
    const ko = t.ko,
      tip = t.tip;
    Object.defineProperties(t, {
      ko: { enumerable: true, get: () => L(ko, t.en) },
      tip: { enumerable: true, get: () => L(tip, t.tipEn) }
    });
  }
  const SLOT_KO = { weapon: '무기', spirit: '마법', vitality: '생명' };
  const SLOT_EN = { weapon: 'Weapon', spirit: 'Spirit', vitality: 'Vitality' };
  // How each answer item works against the enemy, for the shop strip. HOW_VS overrides it where the
  // same item answers a threat in a different way.
  const HOW_KO = {
    Healbane: "회복할 적에게 마법 피해를 넣어 치유 감소 적용.",
    'Toxic Bullets': "같은 적을 계속 사격해 출혈·치유 감소 적용.",
    Decay: "회복을 막을 적에게 사용해 치유 감소 적용.",
    'Metal Skin': "집중 사격을 받는 순간 사용해 총탄 피해 차단.",
    'Bullet Resilience': "보유 시 총탄 피해 감소 · 체력 절반 아래에서 추가 보호.",
    'Return Fire': '공격받으면 해당 적에게 총탄 자동 반격.',
    'Plated Armor': '보유 시 일부 총탄 피해·적중 효과 차단.',
    'Spirit Resilience': "보유 시 마법 피해 감소.",
    'Spirit Shielding': '큰 마법 피해를 받으면 방벽으로 흡수.',
    Witchmail: '큰 마법 피해를 받으면 능력 재사용 대기시간 감소.',
    Counterspell: '다음 패리로 적 능력·아이템 피해와 효과 차단.',
    'Debuff Reducer': "보유 시 상태 이상 지속 시간 감소.",
    'Dispel Magic': "해제 가능한 약화가 걸렸을 때 사용.",
    Unstoppable: "제어기에 맞기 전에 사용해 기절·침묵 방지.",
    Knockdown: "진입한 적에게 사용 → 지연 후 기절.",
    'Slowing Hex': "도주·진입할 적에게 사용해 이동기 봉쇄.",
    'Silence Wave': "능력을 쓰려는 적에게 맞혀 침묵.",
    'Armor Piercer': '총탄 저항이 높은 적을 사격해 방어 관통.',
    'Spirit Burn': '마법 피해를 집중해 폭발·화상·치유 감소 적용.',
    'Escalating Exposure': '마법 피해를 반복해 해당 적에게 주는 마법 피해 증가.',
    'Spirit Shredder': "총을 먼저 맞혀 마법 저항을 깎은 뒤 능력 연계.",
    'Crippling Headshot': "헤드샷을 맞혀 적 저항·회복 감소."
  };
  const HOW_EN = {
    Healbane: "Deal Spirit damage to the healing enemy to apply anti-heal.",
    'Toxic Bullets': "Keep shooting the same enemy to apply bleed and anti-heal.",
    Decay: "Use on the healing enemy to apply anti-heal.",
    'Metal Skin': "Activate when focused by guns to block bullet damage.",
    'Bullet Resilience': "Passive bullet protection, stronger below half health.",
    'Return Fire': 'Taking damage automatically fires a bullet at the attacker.',
    'Plated Armor': 'Passively blocks some bullet damage and on-hit effects.',
    'Spirit Resilience': "Passively reduces Spirit damage.",
    'Spirit Shielding': 'Heavy Spirit damage triggers a protective barrier.',
    Witchmail: 'Heavy Spirit hits reduce an ability cooldown.',
    Counterspell: 'Your next parry blocks enemy ability and item damage and effects.',
    'Debuff Reducer': "Passively shortens debuff duration.",
    'Dispel Magic': "Use after a removable debuff lands.",
    Unstoppable: "Activate before CC hits to prevent stuns and silence.",
    Knockdown: "Use on the diver; stuns after a delay.",
    'Slowing Hex': "Use on an escaping or diving enemy to lock movement abilities.",
    'Silence Wave': "Hit enemies before their cast to silence them.",
    'Armor Piercer': 'Shoot high-resist enemies to pierce their bullet defense.',
    'Spirit Burn': 'Concentrate Spirit damage to trigger an explosion, burn and anti-heal.',
    'Escalating Exposure': 'Repeat Spirit hits to increase your Spirit damage to that enemy.',
    'Spirit Shredder': "Shoot first to lower Spirit resist, then follow with abilities.",
    'Crippling Headshot': "Land a headshot to reduce enemy resists and healing."
  };
  const HOW_VS_KO = {
    immune: {
      'Silence Wave': '면역이 끝난 직후 맞혀 다시 버티기 전에 능력을 막으세요.',
      Knockdown: '면역이 끝난 걸 보고 걸어야 기절이 들어갑니다.'
    },
    spiritDefense: { 'Toxic Bullets': '사격을 누적해 출혈·치유 감소 적용. 출혈은 마법 피해입니다.' }
  };
  const HOW_VS_EN = {
    immune: {
      'Silence Wave': 'Land it right as immunity ends, before they can hold out again.',
      Knockdown: 'Cast it after immunity ends or the stun will not land.'
    },
    spiritDefense: { 'Toxic Bullets': 'Keep shooting to apply bleed and anti-heal. Bleed is Spirit damage.' }
  };
  // Read in the display language (HOW.Healbane, HOW_VS.immune.Knockdown).
  const HOW = localized(HOW_KO, HOW_EN),
    HOW_VS = Object.fromEntries(Object.keys(HOW_VS_KO).map(k => [k, localized(HOW_VS_KO[k], HOW_VS_EN[k])]));

  function lookup(catalog, ko) {
    const byId = new Map(catalog.map(i => [i.id, i])),
      byName = new Map(catalog.map(i => [i.name, i])),
      koById = new Map((ko || []).map(i => [i.id, i]));
    // Item name in the display language (the Korean client's name in Korean).
    const koName = item =>
      I18N && item?.id != null ? I18N.item(item.id, catalog, ko) || item?.name || '' : koById.get(item?.id)?.ko || item?.name || '';
    return { byId, byName, koById, koName };
  }
  // Classify a set of items: build direction by cost share per slot, plus threat groups.
  function inferBuild(itemIds, catalog, ko) {
    const { byId, byName, koById, koName } = lookup(catalog, ko);
    const owned = itemIds.map(id => byId.get(id)).filter(Boolean);
    if (!owned.length) return null;
    const cost = { weapon: 0, spirit: 0, vitality: 0 };
    for (const i of owned) cost[i.slot] = (cost[i.slot] || 0) + (i.cost || 500);
    const total = cost.weapon + cost.spirit + cost.vitality || 1;
    const share = Object.fromEntries(Object.entries(cost).map(([k, v]) => [k, Math.round((v / total) * 100)]));
    const top = Object.entries(share).sort((a, b) => b[1] - a[1]);
    const build =
      top[0][1] >= 55
        ? top[0][0]
        : top[0][0] === 'vitality' || top[1][0] === 'vitality'
          ? `${top[0][0]}+vitality`
          : 'hybrid';
    const label =
      build === 'hybrid'
        ? L('무기·마법 혼합', 'Weapon · Spirit mix')
        : build.includes('+')
          ? L(`${SLOT_KO[top[0][0]]} + 생명`, `${SLOT_EN[top[0][0]]} + Vitality`)
          : L(`${SLOT_KO[build]} 빌드`, `${SLOT_EN[build]} build`);
    const threats = [];
    for (const [key, t] of Object.entries(THREATS)) {
      const hits = owned.filter(i => t.items.includes(i.name));
      if (hits.length)
        threats.push({ key, ko: t.ko, tip: t.tip, items: hits.map(i => koName(i)), counters: t.counters });
    }
    // Answers, most-cited first; only items that exist in the shop.
    const votes = new Map();
    for (const t of threats) for (const c of t.counters) votes.set(c, (votes.get(c) || 0) + t.items.length);
    if (share.weapon >= 55) for (const c of THREATS.gunBurst.counters) votes.set(c, (votes.get(c) || 0) + 1);
    if (share.spirit >= 55) for (const c of THREATS.spiritBurst.counters) votes.set(c, (votes.get(c) || 0) + 1);
    const counters = [...votes]
      .filter(([name]) => byName.has(name))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name]) => ({ name, ko: koName(byName.get(name)), desc: desc(koById.get(byName.get(name).id)?.desc || '', byName.get(name)) }));
    const key = owned
      .filter(i => i.tier >= 3)
      .sort((a, b) => b.tier - a.tier || (b.cost || 0) - (a.cost || 0))
      .slice(0, 4)
      .map(i => ({ id: i.id, name: i.name, ko: koName(i), desc: desc(koById.get(i.id)?.desc || '', i), tier: i.tier }));
    return { share, build, label, threats, counters, key };
  }
  // Without seen items: the hero's usual core items from public stats, read the same way.
  function expectedBuild(heroId, types, catalog, ko) {
    const t = (types || []).find(x => x.id === heroId);
    if (!t?.coreItems?.length) return null;
    const result = inferBuild(t.coreItems, catalog, ko);
    return result && { ...result, expected: true, curve: t.curve };
  }
  return { THREATS, HOW, HOW_VS, SLOT_KO, SLOT_EN, inferBuild, expectedBuild };
});
