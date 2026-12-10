// Wazo — what the player sees / hears for each game event (src/game/events.js).
// Pure: no DOM. The UI turns the descriptors into popups, toasts, sounds and badges;
// the scenes play the animations themselves.
//
// feedbackFor(event, state, now) -> {
//   popup?: { kind, title, text?, lines?: string[], rewards?: RewardView[], claimEvent?, claimBonus? },
//   toast?: string, sfx?: string, badges?: string[] (bottom buttons: care|play|walk|style|shop|carnet),
//   once?: string (show this feedback once per session), questsBadge?: boolean }
// RewardView = { label, icon: { sprite, frame?, ramp? } }

import { describeReward, getTomorrowTeaser } from '../game/store.js';
import { COLOR_BY_ID, itemName } from '../game/catalog.js';
import { tt } from './texts-ui.js';
import { formatDate } from './format.js';

/** Icon of a resolved reward. */
export function rewardIcon(r) {
  switch (r.kind) {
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

function refusedText(ev, state) {
  if (ev.text) return ev.text;
  switch (ev.reason) {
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
 * @param {object} ev game event
 * @param {object} state game state (after the action)
 * @param {number} now
 * @returns {object} feedback descriptor ({} = nothing)
 */
export function feedbackFor(ev, state, now = 0) {
  switch (ev.type) {
    case 'welcome':
      return { toast: `${ev.hello} ${ev.text}`, long: true };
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
          rewards: ev.claimable ? [] : undefined,
          claimEvent: ev.claimable ? ev.id : null,
        },
        sfx: 'bell',
      };
    case 'capReached':
      return { toast: tt('care.capReached', {}, state), once: `cap:${ev.source}` };
    case 'levelUp': {
      const rewards = rewardViews(ev.rewards, state);
      return {
        popup: {
          kind: 'level',
          title: tt('friendship.levelTitle', { level: ev.level }, state),
          text: tt('friendship.levelUp', {}, state),
          // A label already shown as a reward chip is not repeated.
          lines: (ev.labels || []).filter((l) => !rewards.some((r) => r.label === l)),
          rewards,
        },
        sfx: 'levelUp',
        badges: badgesForUnlocks(ev.unlocks),
      };
    }
    case 'molt':
      return { popup: { kind: 'molt', title: tt('friendship.molt', {}, state), text: tt('friendship.moltSouvenir', {}, state), rewards: [] } };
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
      return { popup: { kind: 'collection', title: tt('carnet.treasureBox', {}, state), text: tt('carnet.collectionComplete', {}, state), rewards: rewardViews(ev.rewards, state) }, sfx: 'levelUp' };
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
      return { toast: tt('shop.bought', { item: ev.name }, state), sfx: 'buy', badges: [BADGE_OF_KIND[ev.kind]].filter(Boolean) };
    case 'feederFilled':
      return { toast: tt('feeder.filled', {}, state), sfx: 'seeds' };
    case 'refused': {
      const text = refusedText(ev, state);
      if (!text) return {};
      return { toast: text, sfx: ev.reason === 'full' || ev.reason === 'clean' ? null : 'error' };
    }
    default:
      return {};
  }
}
