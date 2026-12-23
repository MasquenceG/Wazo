// Wazo — what the player sees / hears for each game event (src/game/events.js).
// Pure: no DOM. The UI turns the descriptors into popups, toasts, sounds and badges;
// the scenes play the animations themselves.
//
// feedbackFor(event, state, now) -> {
//   popup?: { kind, title, text?, lines?: string[], rewards?: RewardView[], claimEvent?, claimBonus?, icon?, signature? },
//   toast?: string, sfx?: string, badges?: string[] (bottom buttons: care|play|walk|style|shop|carnet|quests),
//   once?: string (show this feedback once per session), afterAnim?: 'molt' (popup shown by the
//   scene once its animation is over) }
// RewardView = { label, icon: { sprite, frame?, ramp? } }

import { SPECIALS } from '../data/items.js';
import { describeReward, getTomorrowTeaser } from '../game/store.js';
import { COLOR_BY_ID, itemName } from '../game/catalog.js';
import { tt } from './texts-ui.js';
import { formatDate } from './format.js';

const SPECIAL_BY_ID = new Map(SPECIALS.map((s) => [s.id, s]));

/** Icon descriptor of a 'spriteId' or 'spriteId:tag' string (SPECIALS[].icon, shop entries). */
export function parseIcon(icon) {
  if (!icon) return null;
  const [sprite, frame] = String(icon).split(':');
  return frame ? { sprite, frame } : { sprite };
}

/** prop.birdhouse tag of a birdhouse step (1 planks, 2 roof, 3 done). */
export const BIRDHOUSE_TAG = { 1: 'planks', 2: 'roof', 3: 'done' };

/** Icon of a resolved reward. */
export function rewardIcon(r) {
  switch (r.kind) {
    case 'special':
      return parseIcon((SPECIAL_BY_ID.get(r.id) || {}).icon) || { sprite: 'fx.sparkle' };
    case 'seeds':
      return { sprite: 'ui.seed' };
    case 'friendship':
      return { sprite: 'ui.heart' };
    case 'color':
      return { swatch: (COLOR_BY_ID.get(r.id) || {}).ramp || null };
    case 'decor':
      return { sprite: 'ui.icons', frame: 'walk' };
    case 'feeder':
      return { sprite: 'prop.feeder', frame: 'full' };
    case 'letter':
      return { sprite: 'fx.heart' };
    case 'title':
      return { sprite: 'ui.icons', frame: 'book' };
    default:
      return r.id ? { sprite: r.id } : { sprite: 'fx.sparkle' };
  }
}

/** Resolved rewards -> views for popups. */
export function rewardViews(rewards, state) {
  return (rewards || []).map((r) => ({ label: describeReward(r, state), icon: rewardIcon(r) }));
}

const BADGE_OF_KIND = { food: 'care', color: 'style', acc: 'style', perch: 'style', decor: 'walk', treasure: 'carnet', feeder: 'walk' };

/** Bottom-bar buttons to flag after a level-up. */
export function badgesForUnlocks(unlocks) {
  const out = new Set();
  for (const k of unlocks || []) {
    if (k.startsWith('minigame.') || k.startsWith('trick.') || k === 'cuddle' || k === 'song') out.add('play');
    else if (k === 'workshop' || k === 'accessories') out.add('style');
    else if (k === 'shop' || k.startsWith('decor.')) out.add('shop');
    else if (k === 'feeder') out.add('walk');
  }
  return [...out];
}

/** Refusals that need no "error" sound: gentle reminders (GDD: never punitive). */
const SOFT_REFUSALS = new Set(['full', 'clean', 'watered', 'empty', 'notReady', 'requires', 'noFeast', 'noSeeds']);

function refusedText(ev, state) {
  if (ev.text) return ev.text;
  switch (ev.reason) {
    case 'requires':
      return tt('shop.requiresPrevious', {}, state);
    case 'noFeast':
      return tt('feeder.noFeast', {}, state);
    case 'noSeeds':
      return tt('garden.noSeeds', {}, state);
    case 'watered':
      return tt('garden.watered', {}, state);
    case 'empty':
      return tt('garden.empty', {}, state);
    case 'notReady':
      return ev.action === 'replayConcert' ? tt('concert.notReady', {}, state) : null;
    case 'noFood':
      return tt('care.refused.noFood', {}, state);
    case 'locked':
      return tt('care.refused.locked', { level: ev.level }, state);
    case 'seeds':
      return tt('care.refused.seeds', {}, state);
    case 'feederFull':
      return tt('feeder.alreadyFull', {}, state);
    case 'owned':
      return tt('shop.owned', {}, state);
    case 'unavailable':
      return tt('shop.unavailable', {}, state);
    case 'nestEmpty':
      return tt('nest.empty', {}, state);
    case 'phase':
      return tt('care.refused.phase', {}, state);
    default:
      return null;
  }
}

function nestText(ev, state) {
  if (ev.kind === 'seeds') return tt('nest.seeds', { amount: ev.amount }, state);
  if (ev.kind === 'treasure') {
    const item = itemName(ev.id);
    return ev.duplicate ? tt('nest.treasureDuplicate', { item, seeds: ev.seeds }, state) : tt('nest.treasure', { item }, state);
  }
  return tt('nest.food', { item: itemName(ev.id) }, state);
}

/**
 * A perfect first game wins bronze, silver and gold at once: one popup per game
 * (the best medal's title, every tier, every reward) instead of three. Pure.
 */
export function mergeMedals(events) {
  const byGame = new Map();
  for (const ev of events) if (ev.type === 'medal') byGame.set(ev.game, [...(byGame.get(ev.game) || []), ev]);
  if (![...byGame.values()].some((list) => list.length > 1)) return events;
  const out = [];
  for (const ev of events) {
    if (ev.type !== 'medal') {
      out.push(ev);
      continue;
    }
    const list = byGame.get(ev.game);
    if (list.length === 1) out.push(ev);
    else if (ev === list[list.length - 1]) {
      out.push({ ...ev, tiers: list.map((m) => m.tier), rewards: list.flatMap((m) => m.rewards || []) });
    }
  }
  return out;
}

/**
 * @param {object} ev game event
 * @param {object} state game state (after the action)
 * @param {number} now
 * @returns {object} feedback descriptor ({} = nothing)
 */
export function feedbackFor(ev, state, now = 0) {
  switch (ev.type) {
    case 'welcome':
      // secretHello: `hello` is already the greeting of the secret date
      return { toast: `${ev.hello} ${ev.text}`, long: true, sfx: ev.secretHello ? 'bell' : null };
    case 'v11Intro':
      return { popup: { kind: 'intro', title: ev.title, text: ev.text, rewards: rewardViews(ev.rewards, state) }, sfx: 'bell' };
    case 'v13Intro':
      return { popup: { kind: 'intro', title: ev.title, text: ev.text, lines: ev.lines }, sfx: 'bell' };
    case 'partnerNamed':
      return { toast: ev.text, long: true, sfx: ev.first ? 'levelUp' : null };
    case 'reunion':
      return { popup: { kind: 'reunion', title: tt('reunion.title', {}, state), text: ev.text, rewards: rewardViews(ev.rewards, state) }, sfx: 'levelUp' };
    case 'newDay':
      return { toast: tt('days.counter', { n: ev.daysTogether }, state) };
    case 'daysTogether':
      return {
        popup: { kind: 'days', title: tt('days.title', { n: ev.count }, state), text: tt('days.gift', {}, state), rewards: rewardViews(ev.rewards, state) },
        sfx: 'bell',
      };
    case 'feederEmpty':
      return { toast: tt('feeder.empty', {}, state) };
    case 'eventStart':
      return {
        popup: {
          kind: 'event',
          title: ev.title,
          text: ev.text,
          signature: ev.signature || null,
          rewards: ev.claimable ? [] : undefined,
          claimEvent: ev.claimable ? ev.id : null,
        },
        sfx: 'bell',
      };
    case 'capReached':
      return { toast: tt('care.capReached', {}, state), once: `cap:${ev.source}` };
    case 'levelUp': {
      const rewards = rewardViews(ev.rewards, state);
      // A label already shown as a reward chip is not repeated.
      const lines = (ev.labels || []).filter((l) => !rewards.some((r) => r.label === l));
      if (ev.shopNew) lines.push(ev.shopNewText || tt('friendship.shopNew', {}, state));
      const badges = badgesForUnlocks(ev.unlocks);
      if (ev.shopNew && !badges.includes('shop')) badges.push('shop');
      return {
        popup: {
          kind: 'level',
          title: tt('friendship.levelTitle', { level: ev.level }, state),
          text: tt('friendship.levelUp', {}, state),
          lines,
          rewards,
        },
        sfx: 'levelUp',
        badges,
      };
    }
    case 'molt':
      return {
        popup: { kind: 'molt', title: tt('friendship.molt', {}, state), text: tt('friendship.moltSouvenir', {}, state), rewards: [] },
        afterAnim: 'molt',
      };
    case 'certificate':
      return {
        popup: {
          kind: 'certificate',
          title: tt('friendship.certificateTitle', {}, state),
          text: tt('friendship.certificate', { date: formatDate(ev.at) }, state),
          lines: ev.hatchedAt != null ? [tt('friendship.hatchedOn', { date: formatDate(ev.hatchedAt) }, state)] : [],
        },
        badges: ['carnet'],
      };
    case 'letter':
      return {
        popup: { kind: 'letter', title: ev.title, text: ev.text, signature: ev.signature, rewards: rewardViews(ev.rewards, state) },
        sfx: 'bell',
        badges: ['carnet'],
      };
    case 'seeds':
      return ev.reason === 'shop' ? {} : { sfx: 'seeds' };
    case 'item':
      if (ev.duplicate) return {};
      return BADGE_OF_KIND[ev.kind] && ev.source !== 'shop' ? { badges: [BADGE_OF_KIND[ev.kind]] } : {};
    case 'collectionComplete':
      return {
        popup: {
          kind: 'collection',
          title: ev.shelf ? tt(`carnet.shelf${ev.shelf}`, {}, state) : tt('carnet.treasureBox', {}, state),
          text: ev.text || tt('carnet.collectionComplete', {}, state),
          rewards: rewardViews(ev.rewards, state),
        },
        sfx: 'levelUp',
        badges: ['carnet'],
      };
    case 'reconcile':
      return { toast: ev.text };
    case 'feed':
      return ev.cake ? { toast: tt('care.cake', {}, state) } : {};
    case 'favoriteFood':
      return { toast: ev.text, long: !!ev.discovered };
    case 'notFavorite':
      return { toast: ev.text, long: true };
    case 'whistle':
      return ev.ownSong ? { toast: tt('care.ownSong', {}, state), once: 'ownSong' } : {};
    case 'featherEnd':
      return { toast: ev.text };
    case 'cuddle':
      return { toast: ev.text };
    case 'nestFind':
      return {
        popup: { kind: 'nest', title: tt('nest.title', {}, state), text: nestText(ev, state), rewards: rewardViews(ev.rewards, state) },
        sfx: 'pop',
      };
    case 'questDone':
      return { toast: `${tt('quests.done', {}, state)} ${ev.quest.text}`, sfx: 'buy', questsBadge: true };
    case 'allQuestsDone':
      return {
        popup: {
          kind: 'allQuests',
          title: ev.text,
          text: tt('quests.yawn', {}, state),
          lines: [tt('quests.bonus', {}, state), getTomorrowTeaser(state, now)],
          claimBonus: true,
        },
        sfx: 'levelUp',
      };
    case 'questBonus':
      return { popup: { kind: 'questBonus', title: tt('quests.bonusClaimed', {}, state), rewards: rewardViews(ev.rewards, state) } };
    case 'newSpecies': {
      const first = ev.carnetCount === 1;
      return {
        popup: {
          kind: 'species',
          title: tt('visitors.newSpecies', {}, state),
          text: ev.name,
          species: ev.species,
          lines: first ? [tt('onboarding.firstPage', {}, state)] : [],
          rewards: ev.seeds ? rewardViews([{ kind: 'seeds', amount: ev.seeds }], state) : [],
        },
        sfx: 'levelUp',
        badges: ['carnet'],
      };
    }
    case 'stamp':
      return { toast: `${tt('visitors.stamp', {}, state)} ${ev.name} (+${ev.seeds})`, sfx: 'bell' };
    case 'observed':
      if (ev.kind !== 'again') return {};
      return { toast: tt('visitors.observed', { visitor: itemName(ev.species) }, state) + (ev.seeds ? ` (+${ev.seeds})` : '') };
    case 'carnetMilestone':
      return {
        popup: { kind: 'milestone', title: tt('carnet.title', {}, state), text: tt(`carnet.milestones.${ev.id}`, {}, state), rewards: rewardViews(ev.rewards, state) },
        sfx: 'levelUp',
      };
    case 'eventClaimed':
      return { popup: { kind: 'eventGift', title: tt('events.claimed', {}, state), rewards: rewardViews(ev.rewards, state) }, sfx: 'buy' };
    case 'wish':
      return { toast: tt('events.perseids.wish', { seeds: ev.seeds }, state) };
    case 'bought':
      // a birdhouse step has its own popup (event 'birdhouse')
      if (ev.kind === 'special' && String(ev.id).startsWith('special.birdhouse')) return { sfx: 'buy' };
      return { toast: tt('shop.bought', { item: ev.name }, state), sfx: 'buy', badges: [BADGE_OF_KIND[ev.kind]].filter(Boolean) };
    case 'feederFilled':
      return { toast: ev.text || tt(ev.kind === 'feast' ? 'feeder.feastFilled' : 'feeder.filled', {}, state), sfx: 'seeds' };
    case 'bath':
      return ev.bubbles ? { toast: ev.text || tt('care.bubbles', {}, state) } : {};
    case 'refused': {
      const text = refusedText(ev, state);
      if (!text) return {};
      return { toast: text, sfx: SOFT_REFUSALS.has(ev.reason) ? null : 'error' };
    }

    // --- v1.1 -----------------------------------------------------------------
    case 'medal':
      return {
        // ev.tiers: several medals won by the same game (see mergeMedals)
        popup: { kind: 'medal', title: ev.text, text: (ev.tiers || [ev.tier]).map((tier) => tt(`play.medal.${tier}`, {}, state)).join(' · '), rewards: rewardViews(ev.rewards, state) },
        sfx: 'levelUp',
        badges: ['play'],
      };
    case 'medalsAllGold':
      return { popup: { kind: 'medal', title: ev.text, rewards: rewardViews(ev.rewards, state) }, sfx: 'levelUp' };
    case 'weeklyStart':
      if (ev.active === false) return {};
      return {
        popup: {
          kind: 'weekly',
          title: ev.text || tt('weekly.start', { theme: ev.name }, state),
          text: ev.effectText,
          lines: [ev.goalText, ev.daysLeftText].filter(Boolean),
        },
        sfx: 'bell',
        badges: ['quests'],
      };
    case 'weeklyDone':
      return {
        popup: { kind: 'weekly', title: ev.name || tt('weekly.title', {}, state), text: ev.text || tt('weekly.done', {}, state), rewards: rewardViews(ev.rewards, state) },
        sfx: 'levelUp',
        badges: ['quests'],
      };
    case 'weeklyEnded':
      return { toast: ev.text || tt('weekly.ended', {}, state), long: true };
    case 'sown':
      return { toast: tt('garden.sown', { plant: ev.name }, state), sfx: 'pop' };
    case 'watered':
      return { sfx: 'splash' };
    case 'bloom':
      // already in the herbarium: a soft line, no "new page" popup
      if (!ev.first) return { toast: `${ev.name} : ${tt('garden.stages', { variant: 3 }, state)}`, sfx: 'bell' };
      return {
        popup: {
          kind: 'bloom',
          icon: { sprite: 'prop.planter', frame: ev.plant },
          title: ev.name,
          text: ev.text,
          lines: ev.complete && ev.completeText ? [ev.completeText] : [],
          rewards: rewardViews(ev.rewards, state),
        },
        sfx: 'levelUp',
        badges: ev.first ? ['carnet'] : [],
      };
    case 'birdhouse':
      return {
        popup: {
          kind: 'birdhouse',
          icon: { sprite: 'prop.birdhouse', frame: BIRDHOUSE_TAG[ev.step] || 'done' },
          title: tt('birdhouse.step', { n: ev.step }, state),
          text: ev.text,
        },
        sfx: ev.done ? 'levelUp' : 'bell',
      };
    case 'displayChanged':
      return ev.id ? { toast: tt('display.shown', {}, state), sfx: 'pop' } : { sfx: 'pop' };
    default:
      return {};
  }
}
