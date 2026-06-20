let health = 15;
let armor = 2;
let ap = 3;
let startingAP = 3;
let activeProfile = "selene";
let rollHistory = [];
let calculatedFutureUsed = false;
let pendingRollResult = null;

const championProfiles = {
  selene: {
    name: "Selene",
    icon: "☾",
    health: 15,
    armor: 2,
    ap: 3,
    attributes: {
      might: 1,
      speed: 4,
      resolve: 2,
      focus: 5,
      influence: 3
    },
    passiveTitle: "Passive — Calculated Future",
    passiveText: "Once per turn, after a D20 roll, you may increase or decrease the result by 1.",
    basic: "Basic Attack: 1 AP → 1 Damage",
    signatureName: "Command Reality",
    signatureAttribute: "focus",
    signatureDifficulty: 17,
    signatureCost: 2,
    signatureSuccess: "Draw 1 card.",
    signatureNat20: "Draw 2 cards.",
    signatureNat1: "Opponent draws 1 card.",
    equipmentLimits: { weapon: 1, armor: 1, relic: 2 }
  },
  mark: {
    name: "Mark",
    icon: "⚔",
    health: 18,
    armor: 2,
    ap: 2,
    attributes: {
      might: 5,
      speed: 2,
      resolve: 4,
      focus: 1,
      influence: 3
    },
    passiveTitle: "Passive — Berserker Spirit",
    passiveText: "When Mark is below half health, gain +1 AP and add +2 Might to all Might checks.",
    basic: "Basic Attack: 1 AP → 1 Damage",
    signatureName: "Rage Surge",
    signatureAttribute: "might",
    signatureDifficulty: 18,
    signatureCost: 2,
    signatureSuccess: "Deal 2 damage to any target.",
    signatureNat20: "Deal 3 damage to any target.",
    signatureNat1: "Exhaust 1 AP.",
    equipmentLimits: { weapon: 1, armor: 1, relic: 2 }
  },
  custom: {
    name: "Custom Champion",
    icon: "♙",
    health: 20,
    armor: 0,
    ap: 6,
    attributes: {
      might: 3,
      speed: 3,
      resolve: 3,
      focus: 3,
      influence: 3
    },
    passiveTitle: "Passive — Custom",
    passiveText: "Use this slot for testing a custom Champion.",
    basic: "Basic Attack: 1 AP → 1 Damage",
    signatureName: "Signature Ability",
    signatureAttribute: "focus",
    signatureDifficulty: 17,
    signatureCost: 2,
    signatureSuccess: "Apply your custom Signature Ability success effect.",
    signatureNat20: "Apply your custom Signature Ability Nat 20 effect.",
    signatureNat1: "Apply your custom Signature Ability Nat 1 effect.",
    equipmentLimits: { weapon: 1, armor: 1, relic: 2 }
  }
};

let attributes = { ...championProfiles.selene.attributes };
let currentHandCount = Number(localStorage.getItem("cuCurrentHandCount") || 0);
let equipmentLoadout = { weapon: "", armor: "", relic1: "", relic2: "" };


/* =========================
   Card Effect Engine
   - Centralized source of active bonuses
   - Champion passives and future equipment effects plug in here
   ========================= */
const cardEffectDefinitions = {
  "Third Eye": {
    "icon": "🔮",
    "source": "Relic",
    "description": "+1 Focus, +1 max hand size.",
    "bonuses": {
      "attributes": {
        "focus": 1
      },
      "maxHand": 1
    }
  },
  "Titan Hammer": {
    "icon": "⚒",
    "source": "Weapon",
    "description": "+2 Might. Might Signature Techniques deal +1 damage.",
    "bonuses": {
      "attributes": {
        "might": 2
      },
      "damage": {
        "mightTechnique": 1
      }
    }
  },
  "Warrior’s Gauntlets": {
    "icon": "👊",
    "source": "Weapon",
    "description": "+1 Might. After you win a Might roll, gain 1 AP.",
    "bonuses": {
      "attributes": {
        "might": 1
      }
    }
  },
  "Holy Spear": {
    "icon": "✨",
    "source": "Weapon",
    "description": "+1 to Might checks.",
    "bonuses": {
      "attributes": {
        "might": 1
      }
    }
  },
  "Archmage’s Staff": {
    "icon": "🔮",
    "source": "Weapon",
    "description": "+3 Focus. Next Technique may cost 0 after Focus Signature success.",
    "bonuses": {
      "attributes": {
        "focus": 3
      }
    }
  },
  "Spellweaver Wand": {
    "icon": "🪄",
    "source": "Weapon",
    "description": "+2 Focus. Draw after successful Technique roll.",
    "bonuses": {
      "attributes": {
        "focus": 2
      }
    }
  },
  "Runebound Blade": {
    "icon": "⚔",
    "source": "Weapon",
    "description": "+1 Focus, +1 Basic Attack.",
    "bonuses": {
      "attributes": {
        "focus": 1
      },
      "damage": {
        "basic": 1
      }
    }
  },
  "Arcane Dagger": {
    "icon": "🗡",
    "source": "Weapon",
    "description": "+1 Focus. Draw then discard after Focus win.",
    "bonuses": {
      "attributes": {
        "focus": 1
      }
    }
  },
  "Simple Dagger": {
    "icon": "🗡",
    "source": "Weapon",
    "description": "+1 Basic Attack.",
    "bonuses": {
      "damage": {
        "basic": 1
      }
    }
  },
  "Long Sword": {
    "icon": "⚔",
    "source": "Weapon",
    "description": "+2 Basic Attack.",
    "bonuses": {
      "damage": {
        "basic": 2
      }
    }
  },
  "Energy Knife": {
    "icon": "⚡",
    "source": "Weapon",
    "description": "+1 AP, +1 Basic Attack.",
    "bonuses": {
      "maxAP": 1,
      "damage": {
        "basic": 1
      }
    }
  },
  "Bloodfang Blade": {
    "icon": "🩸",
    "source": "Weapon",
    "description": "+1 Basic Attack. Restore 2 Health when you defeat an Ally.",
    "bonuses": {
      "damage": {
        "basic": 1
      }
    }
  },
  "Champion’s Greatblade": {
    "icon": "⚔",
    "source": "Weapon",
    "description": "+3 Basic Attack. Free Basic after Might Technique success.",
    "bonuses": {
      "damage": {
        "basic": 3
      }
    }
  },
  "Arcane Barrier": {
    "icon": "🛡",
    "source": "Armor",
    "description": "+1 Armor. First damage each turn is reduced by 1.",
    "bonuses": {
      "armor": 1,
      "damageReduction": 1
    }
  },
  "Strategist’s Mantle": {
    "icon": "🧠",
    "source": "Armor",
    "description": "+1 Armor. If you have 4+ cards, first Focus roll per turn gains +1.",
    "bonuses": {
      "armor": 1,
      "conditionalRoll": {
        "focus": 1
      }
    }
  },
  "Scholar’s Robes": {
    "icon": "🧙",
    "source": "Armor",
    "description": "+1 Armor. First damage each turn is reduced by 1.",
    "bonuses": {
      "armor": 1,
      "damageReduction": 1
    }
  },
  "Crystal Ball": {
    "icon": "🔮",
    "source": "Relic",
    "description": "+1 Focus. After successful Focus check, scry 1.",
    "bonuses": {
      "attributes": {
        "focus": 1
      }
    }
  },
  "Scholar’s Journal": {
    "icon": "📘",
    "source": "Relic",
    "description": "+1 Focus.",
    "bonuses": {
      "attributes": {
        "focus": 1
      }
    }
  },
  "Study Time": {
    "icon": "📖",
    "source": "Relic",
    "description": "+1 Focus. Next Technique each turn costs 1 less AP.",
    "bonuses": {
      "attributes": {
        "focus": 1
      },
      "costReduction": {
        "technique": 1
      }
    }
  },
  "Knowledge Pool": {
    "icon": "🌊",
    "source": "Relic",
    "description": "+1 Focus. Draw 1 card when this enters play.",
    "bonuses": {
      "attributes": {
        "focus": 1
      }
    }
  },
  "Mindblade Crystal": {
    "icon": "💎",
    "source": "Relic",
    "description": "+1 Focus. Basic Attack scales with cards in hand.",
    "bonuses": {
      "attributes": {
        "focus": 1
      },
      "damage": {
        "basicByHand": 1
      }
    }
  },
  "Archmage’s Tome": {
    "icon": "📚",
    "source": "Relic",
    "description": "+3 Focus. Draw 1 at the start of your turn.",
    "bonuses": {
      "attributes": {
        "focus": 3
      }
    }
  },
  "Simple Rune": {
    "icon": "🔷",
    "source": "Relic",
    "description": "+1 AP.",
    "bonuses": {
      "maxAP": 1
    }
  }
};

let equippedEffectCards = [];

function syncEquippedEffectCardsFromLoadout() {
  equippedEffectCards = Object.values(equipmentLoadout || {}).filter(Boolean);
}

function loadEquippedEffectCards() {
  try {
    const savedLoadout = JSON.parse(localStorage.getItem("cuEquipmentLoadout") || "null");
    const oldList = JSON.parse(localStorage.getItem("cuEquippedEffectCards") || "[]");
    equipmentLoadout = savedLoadout || { weapon: oldList[0] || "", armor: "", relic1: oldList[1] || "", relic2: oldList[2] || "" };
  } catch (e) {
    equipmentLoadout = { weapon: "", armor: "", relic1: "", relic2: "" };
  }
  syncEquippedEffectCardsFromLoadout();
}

function saveEquippedEffectCards() {
  syncEquippedEffectCardsFromLoadout();
  localStorage.setItem("cuEquipmentLoadout", JSON.stringify(equipmentLoadout));
  localStorage.setItem("cuEquippedEffectCards", JSON.stringify(equippedEffectCards));
}

function getChampionPassiveEffects() {
  const effects = [];

  if (activeProfile === "mark" && isBerserkerActive()) {
    effects.push({
      id: "mark-berserker-spirit",
      name: "Berserker Spirit",
      icon: "🔥",
      source: "Mark Passive",
      description: "+1 Max AP and +2 Might rolls while below half Health.",
      bonuses: {
        maxAP: 1,
        roll: { might: 2 }
      }
    });
  }

  if (activeProfile === "selene") {
    effects.push({
      id: "selene-calculated-future",
      name: "Calculated Future",
      icon: "☾",
      source: "Selene Passive",
      description: calculatedFutureUsed ? "Used this turn. Refresh AP to ready it." : "Ready: after a D20 roll, adjust the result by +1 or -1 once this turn.",
      bonuses: {
        rollAdjust: calculatedFutureUsed ? 0 : 1
      }
    });
  }

  return effects;
}

function getEquipmentEffects() {
  return equippedEffectCards
    .map(name => {
      const def = cardEffectDefinitions[name];
      if (!def) return null;
      return {
        id: "equipment-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        name,
        icon: def.icon,
        source: def.source,
        description: def.description,
        bonuses: def.bonuses || {}
      };
    })
    .filter(Boolean);
}

function getActiveEffects() {
  return [...getChampionPassiveEffects(), ...getEquipmentEffects()];
}

function getActiveEffectBonusSummary() {
  const summary = {
    maxAP: 0,
    armor: 0,
    attributes: { might: 0, speed: 0, resolve: 0, focus: 0, influence: 0 },
    roll: { might: 0, speed: 0, resolve: 0, focus: 0, influence: 0 },
    damage: { basic: 0, basicByHand: 0, mightTechnique: 0 }
  };

  getActiveEffects().forEach(effect => {
    const bonuses = effect.bonuses || {};
    summary.maxAP += bonuses.maxAP || 0;
    summary.armor += bonuses.armor || 0;
    Object.entries(bonuses.damage || {}).forEach(([type, value]) => {
      summary.damage[type] = (summary.damage[type] || 0) + value;
    });
    Object.entries(bonuses.attributes || {}).forEach(([attr, value]) => {
      summary.attributes[attr] = (summary.attributes[attr] || 0) + value;
    });
    Object.entries(bonuses.roll || {}).forEach(([attr, value]) => {
      summary.roll[attr] = (summary.roll[attr] || 0) + value;
    });
  });

  return summary;
}

function getEffectiveAttributeValue(attribute) {
  const base = attributes[attribute] || 0;
  const summary = getActiveEffectBonusSummary();
  const attributeBonus = summary.attributes[attribute] || 0;
  const rollBonus = summary.roll[attribute] || 0;
  return {
    base,
    bonus: attributeBonus + rollBonus,
    total: base + attributeBonus + rollBonus
  };
}

function updateAttributeDisplay(attribute) {
  const box = document.getElementById(attribute);
  if (!box) return;
  const stat = getEffectiveAttributeValue(attribute);
  box.innerHTML = stat.bonus
    ? `${stat.total}<small class="attr-breakdown">${stat.base} ${stat.bonus > 0 ? "+" : ""}${stat.bonus}</small>`
    : `${stat.total}`;
}

function updateAllAttributeDisplays() {
  ["might", "speed", "resolve", "focus", "influence"].forEach(updateAttributeDisplay);
}

function getBasicAttackBreakdown() {
  const summary = getActiveEffectBonusSummary();
  const base = 1;
  const flatBonus = summary.damage.basic || 0;
  const handBonus = (summary.damage.basicByHand || 0) * Math.floor(currentHandCount / 2);
  const total = base + flatBonus + handBonus;
  const parts = [];
  if (flatBonus) parts.push(`Equipment +${flatBonus}`);
  if (handBonus) parts.push(`Hand bonus +${handBonus}`);
  return { base, flatBonus, handBonus, total, parts };
}

function updateBasicAttackDisplay() {
  const value = document.getElementById("basicAttackValue");
  const text = document.getElementById("championBasic");
  const breakdown = document.getElementById("basicAttackBreakdown");
  const data = getBasicAttackBreakdown();
  if (value) value.innerText = data.total;
  if (text) text.innerText = `1 AP → ${data.total} Damage`;
  if (breakdown) breakdown.innerText = data.parts.length ? `Base ${data.base} • ${data.parts.join(" • ")}` : `Base ${data.base}`;
}

function changeHandCount(amount) {
  currentHandCount = Math.max(0, currentHandCount + amount);
  localStorage.setItem("cuCurrentHandCount", currentHandCount);
  const el = document.getElementById("handCount");
  if (el) el.innerText = currentHandCount;
  updateDisplay();
}

function getCardsByType(type) {
  return cardDatabase
    .filter(c => (c.type || "").toLowerCase() === type.toLowerCase())
    .sort((a, b) => a.name.localeCompare(b.name));
}

function getEquipmentLoadoutValidation() {
  const profile = getActiveProfile();
  const limits = profile.equipmentLimits || { weapon: 1, armor: 1, relic: 2 };
  const equipped = {
    weapon: equipmentLoadout.weapon ? 1 : 0,
    armor: equipmentLoadout.armor ? 1 : 0,
    relic: [equipmentLoadout.relic1, equipmentLoadout.relic2].filter(Boolean).length
  };
  const warnings = [];
  const valid = [];

  if (equipped.weapon > (limits.weapon || 0)) warnings.push(`Weapon limit exceeded (${equipped.weapon}/${limits.weapon || 0})`);
  if (equipped.armor > (limits.armor || 0)) warnings.push(`Armor limit exceeded (${equipped.armor}/${limits.armor || 0})`);
  if (equipped.relic > (limits.relic || 0)) warnings.push(`Relic limit exceeded (${equipped.relic}/${limits.relic || 0})`);

  const selected = Object.values(equipmentLoadout).filter(Boolean);
  const duplicates = selected.filter((name, index) => selected.indexOf(name) !== index);
  [...new Set(duplicates)].forEach(name => warnings.push(`${name} equipped more than once`));

  valid.push(`Weapon ${equipped.weapon}/${limits.weapon || 0}`);
  valid.push(`Armor ${equipped.armor}/${limits.armor || 0}`);
  valid.push(`Relic ${equipped.relic}/${limits.relic || 0}`);

  return { equipped, limits, warnings, valid, legal: warnings.length === 0 };
}

function renderEquipmentValidation() {
  // Loadout legal check removed: fixed Champion equipment slots enforce limits in the UI.
}

function pruneIllegalEquipmentLoadout() {
  const profile = getActiveProfile();
  const limits = profile.equipmentLimits || { weapon: 1, armor: 1, relic: 2 };
  if ((limits.weapon || 0) < 1) equipmentLoadout.weapon = "";
  if ((limits.armor || 0) < 1) equipmentLoadout.armor = "";
  if ((limits.relic || 0) < 2) equipmentLoadout.relic2 = "";
  if ((limits.relic || 0) < 1) equipmentLoadout.relic1 = "";

  const seen = new Set();
  ["weapon", "armor", "relic1", "relic2"].forEach(slot => {
    const name = equipmentLoadout[slot];
    if (!name) return;
    if (seen.has(name)) equipmentLoadout[slot] = "";
    else seen.add(name);
  });
}

function populateEquipmentLoadout() {
  const map = { equipWeapon: "Weapon", equipArmor: "Armor", equipRelic1: "Relic", equipRelic2: "Relic" };
  Object.entries(map).forEach(([id, type]) => {
    const select = document.getElementById(id);
    if (!select) return;
    const current = select.value || "";
    select.innerHTML = `<option value="">Empty</option>` + getCardsByType(type).map(c => `<option value="${c.name}">${c.name}</option>`).join("");
    const slot = id.replace("equip", "").toLowerCase();
    const key = slot === "relic1" ? "relic1" : slot === "relic2" ? "relic2" : slot;
    select.value = equipmentLoadout[key] || current || "";
  });
  const hand = document.getElementById("handCount");
  if (hand) hand.innerText = currentHandCount;
  renderEquipmentTiles();
}

function getEquipmentSlotLabel(slot) {
  return ({ weapon: "Weapon", armor: "Armor", relic1: "Relic 1", relic2: "Relic 2" })[slot] || "Equipment";
}

function renderEquipmentTiles() {
  const panel = document.getElementById("equipmentTiles");
  if (!panel) return;
  const slots = ["weapon", "armor", "relic1", "relic2"];
  const equipped = slots
    .map(slot => ({ slot, name: equipmentLoadout[slot] }))
    .filter(item => item.name);

  if (!equipped.length) {
    panel.innerHTML = "";
    return;
  }

  panel.innerHTML = equipped.map(item => {
    const def = cardEffectDefinitions[item.name] || {};
    const card = cardDatabase.find(c => c.name === item.name) || {};
    const description = def.description || card.text || "Equipped.";
    const icon = def.icon || (card.type === "Weapon" ? "⚔️" : card.type === "Armor" ? "🛡️" : "🔮");
    return `
      <div class="equipment-tile" data-slot="${item.slot}">
        <span class="equipment-tile-icon">${icon}</span>
        <div>
          <b>${item.name}</b>
          <span>${getEquipmentSlotLabel(item.slot)} • ${description}</span>
        </div>
        <button class="equipment-remove-btn" type="button" aria-label="Remove ${item.name}" onclick="removeEquipmentSlot('${item.slot}')">−</button>
      </div>
    `;
  }).join("");
}

function removeEquipmentSlot(slot) {
  if (!equipmentLoadout || !Object.prototype.hasOwnProperty.call(equipmentLoadout, slot)) return;
  equipmentLoadout[slot] = "";
  saveEquippedEffectCards();
  populateEquipmentLoadout();
  updateDisplay();
}

function equipSlot(slot, cardName) {
  const previous = equipmentLoadout[slot] || "";
  equipmentLoadout[slot] = cardName;
  const duplicate = cardName && Object.entries(equipmentLoadout).some(([key, value]) => key !== slot && value === cardName);
  const profile = getActiveProfile();
  const limits = profile.equipmentLimits || { weapon: 1, armor: 1, relic: 2 };
  const relicCount = [equipmentLoadout.relic1, equipmentLoadout.relic2].filter(Boolean).length;

  if (duplicate) {
    equipmentLoadout[slot] = previous;
    showResultPopup("LOADOUT LIMIT", `<div class="popup-result fail"><p>${cardName} is already equipped.</p><h4>Choose a different card.</h4></div>`);
  } else if (slot.startsWith("relic") && relicCount > (limits.relic || 0)) {
    equipmentLoadout[slot] = previous;
    showResultPopup("LOADOUT LIMIT", `<div class="popup-result fail"><p>Relic limit reached.</p><h4>${relicCount}/${limits.relic || 0} Relics</h4></div>`);
  }

  pruneIllegalEquipmentLoadout();
  saveEquippedEffectCards();
  populateEquipmentLoadout();
  updateDisplay();
}

function isDisplayableEffect(effect) {
  const bonuses = effect?.bonuses || {};
  return !!(
    bonuses.maxAP ||
    bonuses.armor ||
    Object.keys(bonuses.attributes || {}).length ||
    Object.keys(bonuses.roll || {}).length ||
    bonuses.damage ||
    bonuses.costReduction
  );
}

function renderActiveEffects() {
  const panel = document.getElementById("activeEffectsPanel");
  if (!panel) return;

  // Equipment is already displayed as removable Equipment Tiles in the Loadout section.
  // Keep equipment bonuses active in the Card Effect Engine, but do not render them again
  // in Active Effects. This prevents duplicate-looking equipment rows.
  const effects = getActiveEffects()
    .filter(effect => effect.source !== "Equipment")
    .filter(isDisplayableEffect);

  if (!effects.length) {
    panel.innerHTML = "";
    return;
  }

  panel.innerHTML = effects.map(effect => `
    <div class="active-effect-pill active-effect-tile">
      <span>${effect.icon || "✦"}</span>
      <div>
        <b>${effect.name}</b>
        <span>${effect.description}</span>
      </div>
    </div>
  `).join("");
}

const defaultAppSettings = {
  diceAnimation: true,
  haptics: true,
  sounds: false,
  theme: "arcane"
};

let appSettings = { ...defaultAppSettings };

function loadAppSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem("cuAppSettings") || "null");
    appSettings = { ...defaultAppSettings, ...(saved || {}) };
  } catch (e) {
    appSettings = { ...defaultAppSettings };
  }
  applyTheme(appSettings.theme);
}

function saveAppSettings() {
  localStorage.setItem("cuAppSettings", JSON.stringify(appSettings));
}

function syncSettingsUI() {
  const dice = document.getElementById("settingDiceAnimation");
  const haptics = document.getElementById("settingHaptics");
  const sounds = document.getElementById("settingSounds");
  if (dice) dice.checked = !!appSettings.diceAnimation;
  if (haptics) haptics.checked = !!appSettings.haptics;
  if (sounds) sounds.checked = !!appSettings.sounds;
}

function saveSettingsFromUI() {
  appSettings.diceAnimation = !!document.getElementById("settingDiceAnimation")?.checked;
  appSettings.haptics = !!document.getElementById("settingHaptics")?.checked;
  appSettings.sounds = !!document.getElementById("settingSounds")?.checked;
  saveAppSettings();
}

function setTheme(themeName) {
  appSettings.theme = themeName;
  saveAppSettings();
  applyTheme(themeName);
}

function applyTheme(themeName) {
  document.body.classList.remove("theme-arcane", "theme-berserker", "theme-royal", "theme-light", "theme-champion");
  let resolved = themeName || "arcane";
  if (resolved === "champion") resolved = activeProfile === "mark" ? "berserker" : activeProfile === "selene" ? "arcane" : "royal";
  document.body.classList.add("theme-" + resolved);
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    const colors = { arcane: "#12091f", berserker: "#21060a", royal: "#1d1604", light: "#f6f1ff" };
    themeMeta.setAttribute("content", colors[resolved] || "#12091f");
  }
}

function haptic(pattern) {
  if (!appSettings.haptics || !navigator.vibrate) return;
  navigator.vibrate(pattern);
}

function playUISound(type = "roll") {
  if (!appSettings.sounds) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const soundMap = {
      roll: { freq: 180, end: 120, duration: 0.12, wave: "triangle" },
      success: { freq: 560, end: 780, duration: 0.16, wave: "sine" },
      nat20: { freq: 440, end: 1040, duration: 0.28, wave: "sawtooth" },
      nat1: { freq: 180, end: 80, duration: 0.22, wave: "square" }
    };
    const cfg = soundMap[type] || soundMap.roll;
    osc.type = cfg.wave;
    osc.frequency.setValueAtTime(cfg.freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, cfg.end), ctx.currentTime + cfg.duration);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + cfg.duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + cfg.duration + 0.03);
  } catch (e) {}
}

function feedbackForRoll(status) {
  if (status === "NAT 20") {
    haptic([100, 50, 100, 50, 200]);
    playUISound("nat20");
    document.body.classList.add("nat20-shake");
    setTimeout(() => document.body.classList.remove("nat20-shake"), 650);
  } else if (status === "NAT 1") {
    haptic([140, 80, 80]);
    playUISound("nat1");
  } else if (status === "SUCCESS") {
    haptic([45, 45, 45]);
    playUISound("success");
  } else {
    haptic(40);
    playUISound("roll");
  }
}

function hideSplashScreen() {
  const splash = document.getElementById("splashScreen");
  if (!splash) return;
  setTimeout(() => {
    splash.classList.add("splash-hidden");
    setTimeout(() => splash.remove(), 450);
  }, 900);
}

function testPolishEffects() {
  const roll = Math.floor(Math.random() * 20) + 1;
  const status = roll === 20 ? "NAT 20" : roll === 1 ? "NAT 1" : roll >= 10 ? "SUCCESS" : "FAILED";
  playRollAnimation(roll, () => {
    feedbackForRoll(status);
    showResultPopup("POLISH TEST", `<div class="popup-result ${status.toLowerCase().replace(/ /g, '-')}"><p><b>Roll:</b> ${roll}</p><h4>${status}</h4></div>`);
  });
}

function setText(id, value) {
  document.getElementById(id).innerText = value;
}

function getActiveProfile() {
  return championProfiles[activeProfile];
}

function loadChampionProfile() {
  activeProfile = document.getElementById("championSelect").value;
  pruneIllegalEquipmentLoadout();
  saveEquippedEffectCards();
  if (appSettings.theme === "champion") applyTheme("champion");
  resetGame();
}

function updateChampionInfo() {
  const profile = getActiveProfile();
  setText("championIcon", profile.icon);
  setText("championPassiveTitle", profile.passiveTitle);
  setText("championPassiveText", profile.passiveText);
  setText("signatureName", profile.signatureName);
  setText("signatureText", profile.signatureCost + " AP • " + capitalize(profile.signatureAttribute) + " " + profile.signatureDifficulty);
}

function updateDisplay() {
  setText("health", health);
  setText("armor", armor);
  setText("ap", ap);
  updateAllAttributeDisplays();
  updateChampionInfo();
  updateBasicAttackDisplay();
  populateEquipmentLoadout();
  renderActiveEffects();
}

function clearRoll() {
  const resultBox = document.getElementById("rollResult");
  const formulaBox = document.getElementById("rollFormula");

  resultBox.className = "";
  resultBox.innerText = "Tap an attribute to roll";
  formulaBox.innerText = "d20 + attribute = total";
}

function isBerserkerActive() {
  const profile = getActiveProfile();
  return activeProfile === "mark" && health > 0 && health < Math.ceil(profile.health / 2);
}

function getCurrentMaxAP() {
  const profile = getActiveProfile();
  const summary = getActiveEffectBonusSummary();
  return profile.ap + summary.maxAP;
}

function getRollBreakdown(attribute) {
  const base = attributes[attribute] || 0;
  const effects = getActiveEffects();
  const bonuses = [];

  effects.forEach(effect => {
    const attributeBonus = effect.bonuses?.attributes?.[attribute] || 0;
    const rollBonus = effect.bonuses?.roll?.[attribute] || 0;
    if (attributeBonus) bonuses.push({ source: effect.name, type: "Attribute", amount: attributeBonus });
    if (rollBonus) bonuses.push({ source: effect.name, type: "Roll", amount: rollBonus });
  });

  const bonusTotal = bonuses.reduce((sum, item) => sum + item.amount, 0);
  return { base, bonuses, bonusTotal, finalBonus: base + bonusTotal };
}

function formatBonusLines(attribute, breakdown) {
  const label = capitalize(attribute);
  const lines = [`<p><b>Base ${label}:</b> +${breakdown.base}</p>`];
  if (breakdown.bonuses.length) {
    lines.push(`<p><b>Bonuses:</b></p>`);
    breakdown.bonuses.forEach(b => lines.push(`<p class="bonus-line">${b.source}${b.type ? " (" + b.type + ")" : ""}: +${b.amount}</p>`));
  } else {
    lines.push(`<p><b>Bonuses:</b> None</p>`);
  }
  lines.push(`<p><b>Final ${label}:</b> +${breakdown.finalBonus}</p>`);
  return lines.join("");
}

function changeHealth(amount) {
  const wasBerserker = isBerserkerActive();
  health += amount;
  if (health < 0) health = 0;
  const nowBerserker = isBerserkerActive();
  if (!wasBerserker && nowBerserker) ap += 1;
  if (wasBerserker && !nowBerserker && ap > getCurrentMaxAP()) ap = getCurrentMaxAP();
  updateDisplay();
}

function changeArmor(amount) {
  armor += amount;
  if (armor < 0) armor = 0;
  updateDisplay();
}

function changeAP(amount) {
  ap += amount;
  if (ap < 0) ap = 0;
  updateDisplay();
}

function changeAttribute(attribute, amount) {
  attributes[attribute] += amount;
  if (attributes[attribute] < 0) attributes[attribute] = 0;
  updateDisplay();
}

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function playRollAnimation(finalRoll, afterAnimation) {
  if (!appSettings.diceAnimation) {
    haptic(30);
    playUISound("roll");
    afterAnimation();
    return;
  }

  const overlay = document.getElementById("rollAnimationOverlay");
  const die = document.getElementById("animatedD20");

  if (!overlay || !die) {
    afterAnimation();
    return;
  }

  haptic(35);
  playUISound("roll");
  overlay.classList.remove("open", "roll-critical");
  die.className = "animated-d20";
  die.innerText = "◇";

  requestAnimationFrame(() => {
    overlay.classList.add("open");
    if (finalRoll === 20) overlay.classList.add("roll-critical");
    die.classList.add("rolling", "rolling-v2");

    let ticks = 0;
    const ticker = setInterval(() => {
      ticks++;
      die.innerText = Math.floor(Math.random() * 20) + 1;
      if (ticks >= 18) clearInterval(ticker);
    }, 55);

    setTimeout(() => {
      clearInterval(ticker);
      die.innerText = finalRoll;
      die.classList.remove("rolling", "rolling-v2");
      die.classList.add("landed", "impact-v2");

      setTimeout(() => {
        overlay.classList.remove("open");
        setTimeout(afterAnimation, 120);
      }, finalRoll === 20 ? 820 : 580);
    }, 1120);
  });
}

function showResultPopup(title, bodyHtml) {
  const popup = document.getElementById("resultPopup");
  const titleBox = document.getElementById("popupTitle");
  const bodyBox = document.getElementById("popupBody");
  if (!popup || !titleBox || !bodyBox) return;
  titleBox.innerText = title;
  bodyBox.innerHTML = bodyHtml;
  popup.classList.add("open");
}

function closeResultPopup() {
  const popup = document.getElementById("resultPopup");
  if (popup) popup.classList.remove("open");
}

function getRollStatus(roll, total, difficulty) {
  if (roll === 20) return "NAT 20";
  if (roll === 1) return "NAT 1";
  if (difficulty !== null && total >= difficulty) return "SUCCESS";
  if (difficulty !== null) return "FAILED";
  return "ROLL";
}

function canUseCalculatedFuture() {
  return activeProfile === "selene" && !calculatedFutureUsed;
}

function formatCalculatedFutureControls(result) {
  if (!result || !canUseCalculatedFuture()) return "";
  return `
    <div class="calculated-future-panel">
      <b>Calculated Future</b>
      <p>Once per turn, after a D20 roll, you may increase or decrease the result by 1.</p>
      <div class="future-buttons">
        <button onclick="applyCalculatedFuture(-1)">-1</button>
        <button onclick="applyCalculatedFuture(1)">+1</button>
      </div>
    </div>
  `;
}

function buildRollPopupBody(result) {
  const adjustment = result.adjustment || 0;
  const adjustedTotal = result.total + adjustment;
  const status = getRollStatus(result.roll, adjustedTotal, result.difficulty);
  const adjustmentLine = adjustment ? `<p class="bonus-line"><b>Calculated Future:</b> ${adjustment > 0 ? "+" : ""}${adjustment}</p>` : "";
  const effect = result.isSignature ? getSignatureEffect(result.profile, status) : "";
  const effectBlock = effect ? `<div class="effect-block"><b>Effect:</b><p>${effect}</p></div>` : "";

  return `
    <div class="popup-result ${status.toLowerCase().replace(/ /g, '-')}">
      <p><b>Roll:</b> ${result.roll}</p>
      ${formatBonusLines(result.attribute, result.breakdown)}
      ${adjustmentLine}
      <p class="popup-total"><b>Total:</b> ${adjustedTotal}${result.difficulty !== null ? ` vs ${result.difficulty}` : ""}</p>
      <h4>${status}</h4>
      ${effectBlock}
      ${formatCalculatedFutureControls(result)}
    </div>
  `;
}

function showRollPopup(result) {
  pendingRollResult = result;
  showResultPopup(result.title, buildRollPopupBody(result));
}

function applyCalculatedFuture(delta) {
  if (!pendingRollResult || !canUseCalculatedFuture()) return;
  pendingRollResult.adjustment = delta;
  calculatedFutureUsed = true;
  showResultPopup(pendingRollResult.title, buildRollPopupBody(pendingRollResult));
  addRollHistory(`Calculated Future ${delta > 0 ? "+" : ""}${delta} applied to ${pendingRollResult.title}`);
}

function rollAttribute(attribute, difficulty = null, label = null) {
  const roll = Math.floor(Math.random() * 20) + 1;
  const breakdown = getRollBreakdown(attribute);
  const total = roll + breakdown.finalBonus;
  const name = label || capitalize(attribute) + " Roll";
  const status = getRollStatus(roll, total, difficulty);

  const result = {
    title: name.toUpperCase(),
    roll,
    attribute,
    breakdown,
    total,
    difficulty,
    status,
    isSignature: false,
    profile: null,
    adjustment: 0
  };

  playRollAnimation(roll, () => { feedbackForRoll(status); showRollPopup(result); });
  addRollHistory(`${name}: ${roll} + ${breakdown.finalBonus} = ${total}${difficulty ? " vs " + difficulty : ""}`);
}

function getSignatureEffect(profile, status) {
  const name = profile.signatureName;
  if (status === "FAILED") return "";

  if (activeProfile === "selene") {
    if (status === "NAT 1") return profile.signatureNat1 || "Opponent draws 1 card.";
    if (status === "NAT 20") return profile.signatureNat20 || "Draw 2 cards.";
    return profile.signatureSuccess || "Draw 1 card.";
  }

  if (activeProfile === "mark") {
    if (status === "NAT 1") return profile.signatureNat1 || "Exhaust 1 AP.";
    if (status === "NAT 20") return profile.signatureNat20 || "Deal 3 damage to any target.";
    return profile.signatureSuccess || "Deal 2 damage to any target.";
  }

  if (status === "NAT 1") return "Exhaust 1 AP.";
  if (status === "NAT 20") return `${name} resolves with its enhanced Nat 20 effect.`;
  return `${name} resolves successfully.`;
}

function applySignatureEffect(profile, status) {
  if (status === "FAILED") return;

  if (activeProfile === "mark") {
    if (status === "NAT 1") {
      ap = Math.max(0, ap - 1);
      return;
    }
    // Rage Surge damage is chosen/applied by the player; no automatic AP gain on Nat 20.
  }

  // Selene's Command Reality changes card draw only.
  // The app displays the correct draw effect, but does not change AP.
}

function rollSignature() {
  const profile = getActiveProfile();
  const maxAP = getCurrentMaxAP();

  if (ap < profile.signatureCost) {
    showResultPopup(profile.signatureName.toUpperCase(), `
      <div class="popup-result failed">
        <h4>NOT ENOUGH AP</h4>
        <p><b>Current AP:</b> ${ap}</p>
        <p><b>Needed:</b> ${profile.signatureCost}</p>
        <p><b>Current Max AP:</b> ${maxAP}</p>
      </div>
    `);
    return;
  }

  ap -= profile.signatureCost;

  const attribute = profile.signatureAttribute;
  const roll = Math.floor(Math.random() * 20) + 1;
  const breakdown = getRollBreakdown(attribute);
  const total = roll + breakdown.finalBonus;
  const status = getRollStatus(roll, total, profile.signatureDifficulty);

  applySignatureEffect(profile, status);
  updateDisplay();

  const result = {
    title: profile.signatureName.toUpperCase(),
    roll,
    attribute,
    breakdown,
    total,
    difficulty: profile.signatureDifficulty,
    status,
    isSignature: true,
    profile,
    adjustment: 0
  };

  playRollAnimation(roll, () => { feedbackForRoll(status); showRollPopup(result); });
  addRollHistory(`${profile.signatureName}: ${roll} + ${breakdown.finalBonus} = ${total} vs ${profile.signatureDifficulty}`);
}

function addRollHistory(entry) {
  rollHistory.unshift(entry);
  rollHistory = rollHistory.slice(0, 3);
  document.getElementById("rollHistory").innerHTML = rollHistory.join("<br>");
}

function refreshAP() {
  calculatedFutureUsed = false;
  pendingRollResult = null;
  const hand = document.getElementById("handCount");
  if (hand) hand.innerText = currentHandCount;
  ap = getCurrentMaxAP();
  updateDisplay();
}

function nextTurn() {
  refreshAP();
}

function resetGame() {
  const profile = getActiveProfile();

  health = profile.health;
  armor = profile.armor;
  ap = profile.ap;
  startingAP = profile.ap;
  attributes = { ...profile.attributes };
  rollHistory = [];
  calculatedFutureUsed = false;
  pendingRollResult = null;
  const hand = document.getElementById("handCount");
  if (hand) hand.innerText = currentHandCount;

  updateDisplay();
  clearRoll();
  setText("rollHistory", "No rolls yet.");
}

function newGame() {
  resetGame();
}

function toggleMenu(event){
  if (event) event.stopPropagation();
  const menu = document.getElementById("menuDropdown");
  const isOpen = menu.classList.contains("menu-open") || menu.style.display === "block";
  menu.classList.toggle("menu-open", !isOpen);
  menu.style.display = isOpen ? "none" : "block";
}

function closeMenu(){
  const menu = document.getElementById("menuDropdown");
  if (!menu) return;
  menu.classList.remove("menu-open");
  menu.style.display = "none";
}

function showOnly(pageId){
  ["trackerPage", "rulesPage", "cardDatabasePage", "championLibraryPage", "diceTrayPage", "deckBuilderPage", "balanceSimulatorPage", "soloAIPage", "campaignPage", "settingsPage", "patchNotesPage"].forEach(id => {
    const page = document.getElementById(id);
    if (!page) return;
    page.style.display = id === pageId ? "block" : "none";
  });
  closeMenu();
}

function showTracker(){
  showOnly("trackerPage");
}

function showRules(){
  showOnly("rulesPage");
}

function showCardDatabase(){ showOnly("cardDatabasePage"); renderCardDatabase(); }
function showChampionLibrary(){ showOnly("championLibraryPage"); renderChampionLibrary(); }
function showDiceTray(){ showOnly("diceTrayPage"); }
function showDeckBuilder(){ showOnly("deckBuilderPage"); renderDeckBuilder(); }
function showOpeningHandTester(){ showDeckBuilder(); }
function showBalanceSimulator(){ showOnly("balanceSimulatorPage"); populateSimCards(); }
function showSoloAI(){ showOnly("soloAIPage"); }
function showCampaign(){
  showOnly("campaignPage");
  updateCampaignDisplay();
}
function showSettings(){ showOnly("settingsPage"); syncSettingsUI(); }
function showPatchNotes(){ showOnly("patchNotesPage"); }


/* =========================
   Restored Companion App Features
   ========================= */
const cardDatabase = [
  {
    "name": "Arcane Surge",
    "type": "Signature Technique",
    "cost": "1 AP",
    "attribute": "Focus 12",
    "text": "Success: Gain +2 AP until end of turn. Nat 20: Gain +3 AP until end of turn and draw 1 card. Nat 1: Exhaust 1 AP."
  },
  {
    "name": "Arcane Calculation",
    "type": "Signature Technique",
    "cost": "1 AP",
    "attribute": "Focus 14",
    "text": "Success: Look at the top 3 cards of your deck. Add 1 to your hand and put the rest on the bottom. Nat 20: Draw 2 cards and your next Technique this turn costs 1 less AP. Nat 1: Exhaust 1 AP."
  },
  {
    "name": "Foresight Mastery",
    "type": "Signature Technique",
    "cost": "2 AP",
    "attribute": "Focus 15",
    "text": "Success: Draw 1 card. Your next D20 roll this turn gains +3. Nat 20: Draw 2 cards. Until end of turn, you may change one D20 roll result by +3 or -3. Nat 1: Exhaust 1 AP."
  },
  {
    "name": "Rage Surge",
    "type": "Signature Technique",
    "cost": "2 AP",
    "attribute": "Might 18",
    "text": "Success: Deal 2 damage to any target. Nat 20: Deal 3 damage to any target. Nat 1: Exhaust 1 AP."
  },
  {
    "name": "Titan Strike",
    "type": "Signature Technique",
    "cost": "2 AP",
    "attribute": "Might 14",
    "text": "Success: Deal damage equal to your Basic Attack +2. Nat 20: Deal damage equal to your Basic Attack +4; this damage cannot be reduced. Nat 1: Your Basic Attack deals -2 damage until the end of your next turn."
  },
  {
    "name": "Unbreakable Will",
    "type": "Signature Technique",
    "cost": "1 AP",
    "attribute": "Might 12",
    "text": "Success: Gain +2 Armor until your next turn. Your next Basic Attack gains +1 damage. Nat 20: Gain +3 Armor until your next turn and immediately make a Basic Attack for 0 AP. Nat 1: Your Armor is reduced to 0 until the start of your next turn."
  },
  {
    "name": "Stab",
    "type": "Technique",
    "cost": "3 AP",
    "attribute": "Universal",
    "text": "Deal 3 damage to any target."
  },
  {
    "name": "Quick Study",
    "type": "Technique",
    "cost": "1 AP",
    "attribute": "Focus",
    "text": "Draw 1 card."
  },
  {
    "name": "Seek Knowledge",
    "type": "Technique",
    "cost": "2 AP",
    "attribute": "Focus",
    "text": "Look at the top 2 cards of your deck and place them back in any order."
  },
  {
    "name": "Read the Scroll",
    "type": "Technique",
    "cost": "2 AP",
    "attribute": "Focus",
    "text": "Draw 2 cards."
  },
  {
    "name": "Smash",
    "type": "Reaction",
    "cost": "2 AP",
    "attribute": "Universal",
    "text": "Destroy target equipment."
  },
  {
    "name": "Disarm",
    "type": "Reaction",
    "cost": "2 AP",
    "attribute": "Universal",
    "text": "Destroy target weapon."
  },
  {
    "name": "Sudden Break",
    "type": "Reaction",
    "cost": "1 AP",
    "attribute": "Universal",
    "text": "Destroy target armor."
  },
  {
    "name": "Gank",
    "type": "Reaction",
    "cost": "2 AP",
    "attribute": "Universal",
    "text": "Deal 3 damage to target Ally."
  },
  {
    "name": "Rust",
    "type": "Reaction",
    "cost": "2 AP",
    "attribute": "Universal",
    "text": "Destroy target Relic."
  },
  {
    "name": "Second Chance",
    "type": "Reaction",
    "cost": "1 AP",
    "attribute": "Universal",
    "text": "Reroll. Choose the highest result."
  },
  {
    "name": "Loose Fitting",
    "type": "Reaction",
    "cost": "1 AP",
    "attribute": "Universal",
    "text": "Return target Armor to its owner’s hand."
  },
  {
    "name": "Bounce",
    "type": "Reaction",
    "cost": "1 AP",
    "attribute": "Universal",
    "text": "Return target Relic to its owner’s hand."
  },
  {
    "name": "Kill",
    "type": "Reaction",
    "cost": "1 AP",
    "attribute": "Universal",
    "text": "Destroy target Ally."
  },
  {
    "name": "Refresh",
    "type": "Reaction",
    "cost": "1 AP",
    "attribute": "Universal",
    "text": "Gain 2 AP until the end of your turn."
  },
  {
    "name": "Guardian",
    "type": "Ally",
    "cost": "1 AP",
    "attribute": "4 HP",
    "text": "Opponents must attack this Ally before your Champion."
  },
  {
    "name": "Support Mage",
    "type": "Ally",
    "cost": "1 AP",
    "attribute": "3 HP",
    "text": "Vibrant Chant — 1 AP: Once per turn, target Champion gains 2 Health."
  },
  {
    "name": "Towns Bank",
    "type": "Ally",
    "cost": "1 AP",
    "attribute": "2 HP",
    "text": "Exhaust this Ally to add 1 AP."
  },
  {
    "name": "Armor Smith",
    "type": "Ally",
    "cost": "1 AP",
    "attribute": "2 HP",
    "text": "Your first Resolve check per turn gains +1 Resolve."
  },
  {
    "name": "Royal Scholar",
    "type": "Ally",
    "cost": "1 AP",
    "attribute": "2 HP",
    "text": "Your first Focus check per turn gains +1 Focus."
  },
  {
    "name": "Inspiring Bard",
    "type": "Ally",
    "cost": "2 AP",
    "attribute": "2 HP",
    "text": "Once per turn, after a successful roll, gain 1 AP."
  },
  {
    "name": "Royal Advisor",
    "type": "Ally",
    "cost": "3 AP",
    "attribute": "3 HP",
    "text": "Your Signature Ability difficulty is reduced by 1."
  },
  {
    "name": "Scout",
    "type": "Ally",
    "cost": "1 AP",
    "attribute": "1 HP",
    "text": "When this enters play, draw 1 card then discard 1 card."
  },
  {
    "name": "Oracle",
    "type": "Ally",
    "cost": "3 AP",
    "attribute": "2 HP",
    "text": "At the start of your turn, look at the top 2 cards of your deck. You may put them back in any order."
  },
  {
    "name": "Time Mage",
    "type": "Ally",
    "cost": "3 AP",
    "attribute": "2 HP",
    "text": "Once per turn, you may reroll a D20 roll."
  },
  {
    "name": "Simple Dagger",
    "type": "Weapon",
    "cost": "2 AP",
    "attribute": "Weapon",
    "text": "Gain +1 for your Basic Attack."
  },
  {
    "name": "Holy Spear",
    "type": "Weapon",
    "cost": "2 AP",
    "attribute": "Weapon",
    "text": "Gain +1 for your Might checks."
  },
  {
    "name": "Long Sword",
    "type": "Weapon",
    "cost": "3 AP",
    "attribute": "Weapon",
    "text": "Gain +2 for your Basic Attack."
  },
  {
    "name": "Energy Knife",
    "type": "Weapon",
    "cost": "2 AP",
    "attribute": "Weapon",
    "text": "+1 AP. +1 Basic Attack."
  },
  {
    "name": "Bloodfang Blade",
    "type": "Weapon",
    "cost": "3 AP",
    "attribute": "Weapon",
    "text": "Gain +1 for your Basic Attack. Passive: When you defeat an Ally, restore 2 Health."
  },
  {
    "name": "Titan Hammer",
    "type": "Weapon",
    "cost": "4 AP",
    "attribute": "Weapon",
    "text": "+2 Might. Might Signature Techniques deal +1 damage."
  },
  {
    "name": "Warrior’s Gauntlets",
    "type": "Weapon",
    "cost": "2 AP",
    "attribute": "Weapon",
    "text": "+1 Might. After you win a Might roll, gain 1 AP."
  },
  {
    "name": "Champion’s Greatblade",
    "type": "Weapon",
    "cost": "5 AP",
    "attribute": "Legendary Weapon",
    "text": "+3 Basic Attack. After you succeed on a Might Technique, make a Basic Attack for 0 AP."
  },
  {
    "name": "Archmage’s Staff",
    "type": "Weapon",
    "cost": "5 AP",
    "attribute": "Legendary Weapon",
    "text": "+3 Focus. When you succeed with a Focus Signature Technique, your next Technique costs 0 AP."
  },
  {
    "name": "Spellweaver Wand",
    "type": "Weapon",
    "cost": "4 AP",
    "attribute": "Weapon",
    "text": "+2 Focus. After a successful Technique roll, draw 1 card."
  },
  {
    "name": "Runebound Blade",
    "type": "Weapon",
    "cost": "3 AP",
    "attribute": "Weapon",
    "text": "+1 Focus. +1 Basic Attack. Once per turn, look at the top card of your deck."
  },
  {
    "name": "Arcane Dagger",
    "type": "Weapon",
    "cost": "2 AP",
    "attribute": "Weapon",
    "text": "+1 Focus. After you win a Focus roll, draw 1 card then discard 1 card."
  },
  {
    "name": "Arcane Barrier",
    "type": "Armor",
    "cost": "2 AP",
    "attribute": "Armor",
    "text": "Gain +1 Armor. Passive: The first time you take damage each turn, reduce it by 1."
  },
  {
    "name": "Strategist’s Mantle",
    "type": "Armor",
    "cost": "3 AP",
    "attribute": "Armor",
    "text": "Gain +1 Armor. Passive: If you have 4 or more cards in hand, your first Focus roll per turn gains +1."
  },
  {
    "name": "Scholar’s Robes",
    "type": "Armor",
    "cost": "2 AP",
    "attribute": "Armor",
    "text": "Gain +1 Armor. Passive: The first time you take damage each turn, reduce it by 1."
  },
  {
    "name": "Crystal Ball",
    "type": "Relic",
    "cost": "3 AP",
    "attribute": "Relic",
    "text": "+1 Focus. Passive: Once per turn, after a successful Focus check, look at the top card of your deck. You may put it on the bottom of your deck."
  },
  {
    "name": "Scholar’s Journal",
    "type": "Relic",
    "cost": "1 AP",
    "attribute": "Relic",
    "text": "+1 Focus."
  },
  {
    "name": "Probability Engine",
    "type": "Relic",
    "cost": "5 AP",
    "attribute": "Legendary Relic",
    "text": "Once per turn, before making a Focus roll, declare a number. If the D20 lands on that number, treat it as a natural 20."
  },
  {
    "name": "Study Time",
    "type": "Relic",
    "cost": "2 AP",
    "attribute": "Relic",
    "text": "+1 Focus. Once per turn, the next Technique you play is reduced by 1 AP."
  },
  {
    "name": "Simple Rune",
    "type": "Relic",
    "cost": "2 AP",
    "attribute": "Relic",
    "text": "+1 AP."
  },
  {
    "name": "Knowledge Pool",
    "type": "Relic",
    "cost": "2 AP",
    "attribute": "Relic",
    "text": "+1 Focus. When this enters play, draw 1 card."
  },
  {
    "name": "Mindblade Crystal",
    "type": "Relic",
    "cost": "3 AP",
    "attribute": "Relic",
    "text": "+1 Focus. Passive: Your Basic Attack gains +1 damage for every 2 cards in your hand."
  },
  {
    "name": "Third Eye",
    "type": "Relic",
    "cost": "2 AP",
    "attribute": "Relic",
    "text": "+1 Focus. Your maximum hand size is increased by 1."
  },
  {
    "name": "Archmage’s Tome",
    "type": "Relic",
    "cost": "5 AP",
    "attribute": "Legendary Relic",
    "text": "+3 Focus. Passive: At the start of your turn, draw 1 card."
  }
];
let currentDeck = JSON.parse(localStorage.getItem("cuDeck") || "{}");
let soloAI = {active:false, hp:0, ap:0, turn:0, opponent:"mark", log:[]};

function renderCardDatabase() {
  const list = document.getElementById("cardDatabaseList"); if (!list) return;
  const q = (document.getElementById("cardSearch")?.value || "").toLowerCase();
  const type = document.getElementById("cardTypeFilter")?.value || "all";
  const attr = (document.getElementById("cardAttributeFilter")?.value || "all").toLowerCase();
  const cost = document.getElementById("cardCostFilter")?.value || "all";
  const costNum = c => Number(String(c.cost || "").match(/\d+/)?.[0] || 0);
  const matches = cardDatabase.filter(c => {
    const haystack = `${c.name} ${c.type} ${c.attribute} ${c.text}`.toLowerCase();
    const cCost = costNum(c);
    const costMatch = cost === "all" || (cost === "0-1" && cCost <= 1) || (cost === "2" && cCost === 2) || (cost === "3" && cCost === 3) || (cost === "4+" && cCost >= 4);
    return (type === "all" || c.type === type) && (attr === "all" || haystack.includes(attr)) && costMatch && haystack.includes(q);
  });
  list.innerHTML = matches.map(c => `<article class="feature-card"><div class="card-topline"><span>${c.cost}</span><b>${c.type}</b></div><h3>${c.name}</h3><small>${c.attribute}</small><p>${c.text}</p></article>`).join("") || "No cards found.";
}

function renderChampionLibrary() {
  const box = document.getElementById("championLibraryList"); if (!box) return;
  box.innerHTML = Object.entries(championProfiles).map(([key,c]) => `
    <article class="feature-card champion-library-card">
      <button type="button" class="champion-name-button" onclick="openChampionProfile('${key}')">
        <span>${c.icon}</span> ${c.name}
      </button>
      <small>${c.signatureName} • ${capitalize(c.signatureAttribute)} ${c.signatureDifficulty}</small>
      <p><b>${c.passiveTitle}</b><br>${c.passiveText}</p>
      <div class="champion-library-actions">
        <button onclick="openChampionProfile('${key}')">View Full Profile</button>
        <button onclick="loadChampionFromLibrary('${key}')">Load Champion</button>
      </div>
    </article>`).join("");
}

function loadChampionFromLibrary(key) {
  activeProfile = key;
  const select = document.getElementById('championSelect');
  if (select) select.value = key;
  resetGame();
  closeChampionProfile();
  showTracker();
}

function openChampionProfile(key) {
  const c = championProfiles[key];
  if (!c) return;
  const modal = document.getElementById("championProfileModal");
  const body = document.getElementById("championProfileBody");
  if (!modal || !body) return;
  const limits = c.equipmentLimits || { weapon: 1, armor: 1, relic: 2 };
  const attrRows = Object.entries(c.attributes).map(([attr, value]) => `
    <div class="profile-attribute-row"><span>${getAttributeIcon(attr)} ${capitalize(attr)}</span><b>${value}</b></div>
  `).join("");
  body.innerHTML = `
    <div class="profile-hero-card">
      <div class="profile-avatar">${c.icon}</div>
      <div>
        <h2>${c.name}</h2>
        <p>${capitalize(c.signatureAttribute)} Champion</p>
      </div>
    </div>

    <div class="profile-stat-grid">
      <div><span>HP</span><b>${c.health}</b></div>
      <div><span>Armor</span><b>${c.armor}</b></div>
      <div><span>AP</span><b>${c.ap}</b></div>
    </div>

    <section class="profile-section">
      <h3>Equipment Limits</h3>
      <div class="profile-limit-grid">
        <div><span>Weapon</span><b>${limits.weapon}</b></div>
        <div><span>Armor</span><b>${limits.armor}</b></div>
        <div><span>Relic</span><b>${limits.relic}</b></div>
      </div>
    </section>

    <section class="profile-section">
      <h3>Passive</h3>
      <strong>${c.passiveTitle.replace('Passive — ', '')}</strong>
      <p>${c.passiveText}</p>
      <small>${c.basic}</small>
    </section>

    <section class="profile-section">
      <h3>Signature Ability</h3>
      <strong>${c.signatureName}</strong>
      <p>${c.signatureCost} AP • ${capitalize(c.signatureAttribute)} ${c.signatureDifficulty}</p>
      <div class="signature-effects">
        <div><b>Success</b><span>${c.signatureSuccess || 'Apply the Signature Ability success effect.'}</span></div>
        <div><b>Nat 20</b><span>${c.signatureNat20 || 'Apply the Signature Ability Nat 20 effect.'}</span></div>
        <div><b>Nat 1</b><span>${c.signatureNat1 || 'Apply the Signature Ability Nat 1 effect.'}</span></div>
      </div>
    </section>

    <section class="profile-section">
      <h3>Attributes</h3>
      <div class="profile-attribute-grid">${attrRows}</div>
    </section>

    <button class="profile-load-button" onclick="loadChampionFromLibrary('${key}')">Load ${c.name} into Tracker</button>
  `;
  modal.classList.add("open");
}

function closeChampionProfile() {
  const modal = document.getElementById("championProfileModal");
  if (modal) modal.classList.remove("open");
}

function getAttributeIcon(attr) {
  return { might: "✊", speed: "➤", resolve: "⬟", focus: "◉", influence: "♛" }[attr] || "✦";
}

function rollTrayDie(sides) {
  const r = Math.floor(Math.random()*sides)+1;
  const finish = () => {
    setText("diceTrayResult", `D${sides}: ${r}`);
    setText("diceTrayFormula", `Rolled 1d${sides}`);
  };
  if (sides === 20) playRollAnimation(r, finish);
  else finish();
}
function rollTrayAttribute() {
  const a = document.getElementById("trayAttr").value;
  const d = Number(document.getElementById("trayDifficulty").value || 0);
  const roll = Math.floor(Math.random()*20)+1;
  const b = getRollBreakdown(a).finalBonus;
  const total = roll+b;
  playRollAnimation(roll, () => {
    setText("diceTrayResult", `${capitalize(a)} Total: ${total}`);
    setText("diceTrayFormula", `d20 ${roll} + ${b}${d ? ' vs '+d : ''}`);
  });
}

function saveDeck() { localStorage.setItem("cuDeck", JSON.stringify(currentDeck)); }
function deckSize() { return Object.values(currentDeck).reduce((a,b)=>a+b,0); }
function addDeckCard(name) { if(deckSize()>=50) return; currentDeck[name]=(currentDeck[name]||0)+1; saveDeck(); renderDeckBuilder(); }
function removeDeckCard(name) { if(!currentDeck[name]) return; currentDeck[name]--; if(currentDeck[name]<=0) delete currentDeck[name]; saveDeck(); renderDeckBuilder(); }
function clearDeck() { currentDeck={}; saveDeck(); renderDeckBuilder(); }
function expandedDeck() { return Object.entries(currentDeck).flatMap(([name,count])=>Array(count).fill(cardDatabase.find(c=>c.name===name)).filter(Boolean)); }
function validateDeck() {
  const deck = expandedDeck();
  const size = deck.length;
  const typeCounts = deck.reduce((acc, c) => { acc[c.type] = (acc[c.type] || 0) + 1; return acc; }, {});
  const apCosts = deck.map(c => Number(String(c.cost || "").match(/\d+/)?.[0] || 0));
  const avgAP = apCosts.length ? (apCosts.reduce((a,b)=>a+b,0) / apCosts.length).toFixed(1) : "0.0";
  const suggestions = [];
  const blockers = [];

  if (size < 50) blockers.push(`${50-size} cards needed`);
  if (size > 50) blockers.push(`${size-50} cards over limit`);

  if ((typeCounts.Ally || 0) < 6) suggestions.push("Consider more Allies");
  if ((typeCounts.Reaction || 0) < 5) suggestions.push("Consider more Reactions");
  if (((typeCounts.Weapon || 0) + (typeCounts.Armor || 0) + (typeCounts.Relic || 0)) < 8) suggestions.push("Consider more Equipment");
  if (Number(avgAP) > 3.1) suggestions.push("Average AP may be high");

  return {
    size,
    typeCounts,
    avgAP,
    blockers,
    suggestions,
    warnings: [...blockers, ...suggestions],
    legal: size === 50,
    clean: size === 50 && suggestions.length === 0
  };
}

function renderDeckValidation() {
  const panel = document.getElementById("deckValidationPanel");
  if (!panel) return;
  const v = validateDeck();
  const status = v.size === 50 ? (v.suggestions.length ? "warn" : "valid") : "bad";
  const statusText = v.size === 50
    ? (v.suggestions.length ? "✓ Legal 50-card deck — review suggestions." : "✓ Legal 50-card deck.")
    : "Deck incomplete — not legal yet.";
  const counts = ["Signature Technique", "Technique", "Reaction", "Weapon", "Armor", "Relic", "Ally"].map(t => `<span>${t}: ${v.typeCounts[t] || 0}</span>`).join("");
  const blockers = v.blockers.length ? `<div class="deck-validation-grid">${v.blockers.map(w=>`<span class="bad">✕ ${w}</span>`).join("")}</div>` : "";
  const suggestions = v.suggestions.length ? `<div class="deck-validation-grid">${v.suggestions.map(w=>`<span class="warn">Tip: ${w}</span>`).join("")}</div>` : "";
  panel.innerHTML = `<div class="${status}">${statusText}</div><div>Average AP: <b>${v.avgAP}</b></div><div class="deck-validation-grid">${counts}</div>${blockers}${suggestions}`;
}

function renderDeckBuilder() {
  const pool=document.getElementById("builderPool"), list=document.getElementById("currentDeckList"); if(!pool||!list) return;
  document.getElementById("deckCount").innerText = `${deckSize()} / 50`;
  const size = deckSize();
  document.getElementById("deckStatus").innerText = size === 50 ? "Legal size — review suggestions below." : (size < 50 ? `${50-size} cards needed.` : `${size-50} cards over limit.`);
  const q = (document.getElementById("builderSearch")?.value || "").toLowerCase();
  const type = document.getElementById("builderTypeFilter")?.value || "all";
  const poolCards = cardDatabase.filter(c => (type === "all" || c.type === type) && `${c.name} ${c.type} ${c.attribute} ${c.text}`.toLowerCase().includes(q));
  pool.innerHTML = poolCards.map(c=>`<article class="builder-row"><div><b>${c.name}</b><small>${c.type} • ${c.cost}</small></div><button onclick="addDeckCard('${c.name.replace(/'/g,"\\'")}')">+</button></article>`).join("") || "No cards found.";
  list.innerHTML = Object.entries(currentDeck).map(([name,count])=>`<article class="builder-row"><div><b>${name}</b><small>${count} copies</small></div><button onclick="removeDeckCard('${name.replace(/'/g,"\\'")}')">−</button></article>`).join("") || "No cards added.";
  renderDeckValidation();
}
function drawOpeningHand() {
  const box=document.getElementById("openingHandResult"); if(!box) return;
  const deck=expandedDeck(); if(deck.length<5) { box.innerHTML="Add at least 5 cards in Deck Builder."; return; }
  const hand=[...deck].sort(()=>Math.random()-.5).slice(0,5);
  box.innerHTML=hand.map(c=>`<article class="feature-card"><h3>${c.name}</h3><small>${c.type} • ${c.cost}</small><p>${c.text}</p></article>`).join("");
}

function populateSimCards() {
  const s=document.getElementById("simCardSelect"); if(!s) return;
  s.innerHTML = cardDatabase.map(c=>`<option>${c.name}</option>`).join("");
}
function loadSimCard() {}
function runBalanceSimulation() {
  const runs=Number(document.getElementById("simRuns")?.value||1000), bonus=Number(document.getElementById("simBonus")?.value||5), diff=Number(document.getElementById("simDifficulty")?.value||14);
  let success=0,n20=0,n1=0;
  for(let i=0;i<runs;i++){ const r=Math.floor(Math.random()*20)+1; if(r===20)n20++; if(r===1)n1++; if(r===20 || (r!==1 && r+bonus>=diff))success++; }
  const pct=n=>((n/runs)*100).toFixed(1)+"%";
  document.getElementById("simResults").innerHTML=`<article class="sim-card"><b>${pct(success)}</b><span>Success</span></article><article class="sim-card"><b>${pct(n20)}</b><span>Nat 20</span></article><article class="sim-card"><b>${pct(n1)}</b><span>Nat 1</span></article>`;
}

function startSoloAI() {
  const key=document.getElementById("aiOpponent").value; const p=championProfiles[key];
  soloAI={active:true,hp:p.health,ap:p.ap,turn:0,opponent:key,log:[`Started match against ${p.name} AI.`]}; renderSoloAI();
}
function resetSoloAI() { soloAI={active:false,hp:0,ap:0,turn:0,opponent:"mark",log:[]}; renderSoloAI(); }
function runSoloAITurn() {
  if(!soloAI.active) startSoloAI(); const p=championProfiles[soloAI.opponent]; soloAI.turn++; soloAI.ap=p.ap;
  const damage = document.getElementById("aiDifficulty").value === "Champion" ? 2 : 1;
  health=Math.max(0,health-damage); updateDisplay();
  soloAI.log.unshift(`Turn ${soloAI.turn}: ${p.name} AI attacks for ${damage}.`); renderSoloAI();
}
function renderSoloAI() {
  const p=championProfiles[soloAI.opponent]||championProfiles.mark;
  setText("aiTitle", `${p.icon} ${p.name} AI`); setText("aiHP", soloAI.active?soloAI.hp:"—"); setText("aiAP", soloAI.active?soloAI.ap:"—"); setText("aiTurn", soloAI.turn||0);
  const log=document.getElementById("aiLog"); if(log) log.innerHTML=(soloAI.log||[]).map(x=>`<div>${x}</div>`).join("")||"No AI actions yet.";
}

/* =========================
   Campaign Mode
   3 Waves + Boss Room
   ========================= */
const campaignNames = {
  aggressive: ["Iron Raider", "Crimson Duelist", "Ragebound Knight"],
  defensive: ["Stone Guard", "Shield Warden", "Aegis Sentinel"],
  control: ["Arcane Shade", "Mindbinder", "Chrono Adept"],
  boss: ["Void Titan", "Crownless King", "Abyss Dragon"]
};

const campaignTraits = {
  aggressive: ["Aggressive: Basic attacks deal +1 damage.", "Pressure: Attacks more often when ahead.", "Bloodlust: Deals +1 damage below half Health."],
  defensive: ["Defensive: Starts with bonus Armor.", "Guardian: Reduces first damage each turn by 1.", "Fortified: Gains Armor after attacking."],
  control: ["Control: First roll each turn gains +1.", "Disruption: May reduce your AP by 1.", "Focus: Signature-style attacks roll with a bonus."],
  boss: ["Boss Passive: Every third turn, unleashes a heavy attack.", "Boss Passive: Reduces the first damage each turn by 1.", "Boss Passive: Gains +1 AP when below half Health."]
};

let campaign = {
  active: false,
  room: 0,
  bossUnlocked: false,
  playerHP: 0,
  enemy: null,
  log: [],
  enemyTurn: 0
};

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function getCampaignChampionProfile() {
  const selected = document.getElementById("campaignChampion")?.value || "current";
  if (selected === "current") return getActiveProfile();
  return championProfiles[selected] || getActiveProfile();
}

function generateCampaignEnemy(room) {
  const isBoss = room === 4;
  const type = isBoss ? "boss" : pickRandom(["aggressive", "defensive", "control"]);
  const waveScale = [0, 0.7, 0.9, 1.1, 1.5][room];
  const baseHP = isBoss ? 34 : Math.round(12 + room * 3 + waveScale * 2);
  const apValue = isBoss ? 5 : Math.min(4, 1 + room);
  const armorValue = type === "defensive" ? room + 1 : isBoss ? 3 : room - 1;

  return {
    type,
    isBoss,
    name: pickRandom(campaignNames[type]),
    icon: isBoss ? "👑" : type === "aggressive" ? "⚔" : type === "defensive" ? "🛡" : "🔮",
    maxHP: baseHP,
    hp: baseHP,
    ap: apValue,
    armor: Math.max(0, armorValue),
    bonus: isBoss ? 4 : room,
    trait: pickRandom(campaignTraits[type])
  };
}

function startCampaign() {
  const profile = getCampaignChampionProfile();
  campaign = {
    active: true,
    room: 1,
    bossUnlocked: false,
    playerHP: profile.health,
    enemy: generateCampaignEnemy(1),
    log: [],
    enemyTurn: 0
  };
  addCampaignLog(`Campaign started with ${profile.name}. Wave 1 generated.`);
  updateCampaignDisplay();
}

function addCampaignLog(message) {
  campaign.log.unshift(message);
  campaign.log = campaign.log.slice(0, 12);
  const box = document.getElementById("campaignLog");
  if (box) box.innerHTML = campaign.log.map(line => `<div>${line}</div>`).join("");
}

function updateCampaignDisplay() {
  const enemy = campaign.enemy;
  const roomLabel = !campaign.active ? "—" : campaign.room < 4 ? `Wave ${campaign.room}` : "Boss Room";
  setText("campaignProgress", !campaign.active ? "Not Started" : campaign.room < 4 ? `${campaign.room}/3 Waves` : "Boss Fight");
  setText("campaignRoom", roomLabel);
  setText("campaignPlayerHP", campaign.active ? campaign.playerHP : "—");
  setText("campaignEnemyHP", enemy ? `${enemy.hp}/${enemy.maxHP}` : "—");
  setText("campaignEnemyIcon", enemy ? enemy.icon : "?");
  setText("campaignEnemyName", enemy ? enemy.name : "No Enemy Generated");
  setText("campaignEnemyTrait", enemy ? enemy.trait : "Start a campaign to generate Wave 1.");
  setText("campaignEnemyStats", enemy ? `AP ${enemy.ap} • Armor ${enemy.armor} • Roll Bonus +${enemy.bonus}` : "Balanced scaling keeps waves beatable and boss room challenging.");
}

function campaignDamageEnemy(amount) {
  if (!campaign.active || !campaign.enemy) return;
  const enemy = campaign.enemy;
  let damage = amount;
  if (enemy.armor > 0) {
    const blocked = Math.min(enemy.armor, damage);
    enemy.armor -= blocked;
    damage -= blocked;
  }
  enemy.hp = Math.max(0, enemy.hp - damage);
  updateCampaignDisplay();
  if (enemy.hp <= 0) {
    addCampaignLog(`${enemy.name} defeated. ${campaign.room < 4 ? "Advance to the next room." : "Boss defeated — campaign cleared!"}`);
  }
}

function campaignPlayerAttack() {
  if (!campaign.active || !campaign.enemy) return;
  campaignDamageEnemy(2);
  addCampaignLog(`You used Basic Attack for 2 damage.`);
}

function campaignPlayerSignature() {
  if (!campaign.active || !campaign.enemy) return;
  const profile = getCampaignChampionProfile();
  const roll = Math.floor(Math.random() * 20) + 1;
  const bonus = attributes[profile.signatureAttribute] || profile.attributes[profile.signatureAttribute] || 0;
  const total = roll + bonus;

  if (roll === 20) {
    campaignDamageEnemy(6);
    addCampaignLog(`NAT 20! ${profile.signatureName}: ${roll} + ${bonus} = ${total}. Deal 6 damage.`);
  } else if (roll === 1) {
    addCampaignLog(`NAT 1! ${profile.signatureName} failed.`);
  } else if (total >= profile.signatureDifficulty) {
    campaignDamageEnemy(4);
    addCampaignLog(`${profile.signatureName} succeeded: ${roll} + ${bonus} = ${total}. Deal 4 damage.`);
  } else {
    addCampaignLog(`${profile.signatureName} failed: ${roll} + ${bonus} = ${total}.`);
  }
}

function campaignEnemyTurn() {
  if (!campaign.active || !campaign.enemy || campaign.enemy.hp <= 0) return;
  const enemy = campaign.enemy;
  campaign.enemyTurn++;
  let damage = enemy.type === "aggressive" ? 3 : enemy.type === "control" ? 2 : 1;
  if (enemy.isBoss) damage = campaign.enemyTurn % 3 === 0 ? 6 : 3;
  if (enemy.type === "defensive") enemy.armor += 1;
  if (enemy.type === "control" && Math.random() < 0.35) damage += 1;
  campaign.playerHP = Math.max(0, campaign.playerHP - damage);
  addCampaignLog(`${enemy.name} attacks for ${damage}. Your campaign HP is now ${campaign.playerHP}.`);
  if (campaign.playerHP <= 0) addCampaignLog("Campaign failed. Reset and try again.");
  updateCampaignDisplay();
}

function advanceCampaignRoom() {
  if (!campaign.active) return;
  if (!campaign.enemy || campaign.enemy.hp > 0) {
    addCampaignLog("Defeat the current enemy before advancing.");
    return;
  }
  if (campaign.room < 3) {
    campaign.room++;
    campaign.enemy = generateCampaignEnemy(campaign.room);
    campaign.enemyTurn = 0;
    campaign.playerHP += 3;
    addCampaignLog(`Wave ${campaign.room} begins. You recover 3 HP.`);
  } else if (campaign.room === 3) {
    campaign.room = 4;
    campaign.bossUnlocked = true;
    campaign.enemy = generateCampaignEnemy(4);
    campaign.enemyTurn = 0;
    campaign.playerHP += 5;
    addCampaignLog("Boss Room unlocked. You recover 5 HP before the challenge.");
  } else {
    addCampaignLog("Campaign already cleared. Start a new campaign to play again.");
  }
  updateCampaignDisplay();
}

document.addEventListener("click", function(event) {
  const menuWrapper = document.querySelector(".menu-wrapper");
  if (menuWrapper && !menuWrapper.contains(event.target)) closeMenu();
});

document.addEventListener("touchstart", function(event) {
  const menuWrapper = document.querySelector(".menu-wrapper");
  if (menuWrapper && !menuWrapper.contains(event.target)) closeMenu();
}, { passive: true });


/* Native App Feel Upgrade */
let lastTouchEndTime = 0;

document.addEventListener("touchend", function(event) {
  const now = Date.now();
  if (now - lastTouchEndTime <= 320) {
    event.preventDefault();
  }
  lastTouchEndTime = now;
}, { passive: false });

document.addEventListener("gesturestart", function(event) {
  event.preventDefault();
});

function installTouchPressEffects() {
  const selector = "button, .attribute-row, .signature-card, .database-card, .builder-row, .reset-panel";
  document.querySelectorAll(selector).forEach(element => {
    if (element.dataset.pressReady === "true") return;
    element.dataset.pressReady = "true";
    element.addEventListener("pointerdown", () => element.classList.add("is-pressing"), { passive: true });
    element.addEventListener("pointerup", () => element.classList.remove("is-pressing"), { passive: true });
    element.addEventListener("pointercancel", () => element.classList.remove("is-pressing"), { passive: true });
    element.addEventListener("pointerleave", () => element.classList.remove("is-pressing"), { passive: true });
  });
}

function pulseButtonFeedback(target) {
  if (!target || !target.classList) return;
  target.classList.add("is-pressing");
  setTimeout(() => target.classList.remove("is-pressing"), 140);
}

document.addEventListener("click", function(event) {
  const target = event.target.closest("button, .attribute-row, .signature-card, .database-card, .builder-row, .reset-panel");
  pulseButtonFeedback(target);
});

const nativePolishObserver = new MutationObserver(() => installTouchPressEffects());
nativePolishObserver.observe(document.documentElement, { childList: true, subtree: true });

window.onload = function() {
  loadAppSettings();
  loadEquippedEffectCards();
  document.getElementById("championSelect").value = activeProfile;
  syncSettingsUI();
  resetGame();
  updateCampaignDisplay();
  installTouchPressEffects();

  // Startup route lock: the installed PWA should open only to Tracker.
  // Other pages remain available from the menu, but are hidden on initial load.
  showTracker();

  hideSplashScreen();
};
