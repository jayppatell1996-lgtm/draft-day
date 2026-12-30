/**
 * Draft squad validation (Phase 13).
 */

import { canPlayerFillSlot } from './squadValidation.js';

/** Message for the first player in a slot their role can't fill, or null. */
export function draftRoleError(slots) {
  const wrong = slots.find((s) => s.player?.role && !canPlayerFillSlot(s.player.role, s.slot_type));
  return wrong
    ? `${wrong.player.full_name} can't fill the ${wrong.slot_type} slot. Nothing was saved.`
    : null;
}

export function calculateDraftSpent(slots) {
  return slots.reduce((total, slot) => total + (slot.player?.price ?? 0), 0);
}

export function validateDraftSquad(slots, { salaryCap, requiredCount = 16 } = {}) {
  const filled = slots.filter((s) => s.player_id).length;
  const spent = calculateDraftSpent(slots);

  if (filled < requiredCount) {
    return {
      ok: false,
      error: `Pick ${requiredCount - filled} more player${requiredCount - filled === 1 ? '' : 's'} (including bench) before saving.`,
      filled,
      spent,
    };
  }

  if (salaryCap != null && spent > salaryCap) {
    return {
      ok: false,
      error: `Squad exceeds salary cap (${spent.toFixed(1)} / ${salaryCap}).`,
      filled,
      spent,
    };
  }

  const roleError = draftRoleError(slots);
  if (roleError) return { ok: false, error: roleError, filled, spent };

  return { ok: true, filled, spent };
}

/**
 * Cap message for changes to a saved squad, or null. A team that price rises have
 * pushed over the cap can still trade, as long as each player in costs no more
 * than the player going out.
 */
export function draftCapError(serverSlots, draftSlots, salaryCap) {
  const spent = calculateDraftSpent(draftSlots);
  if (spent <= salaryCap) return null;
  const before = new Map(serverSlots.map((slot) => [slot.id, slot]));
  const dearer = draftSlots.some((slot) => {
    const old = before.get(slot.id);
    if (!slot.player_id || slot.player_id === old?.player_id) return false;
    return !old?.player_id || slot.player.price > old.player.price;
  });
  if (!dearer) return null;
  return calculateDraftSpent(serverSlots) > salaryCap
    ? `Your squad is over the salary cap (${spent.toFixed(1)} / ${salaryCap}), so each player you bring in must cost no more than the one going out.`
    : `Squad exceeds salary cap (${spent.toFixed(1)} / ${salaryCap}).`;
}

/** Slots in the order to save them: ones that free up credits first, so no step goes over the cap. */
export function saveOrder(serverSlots, draftSlots) {
  const before = new Map(serverSlots.map((slot) => [slot.id, slot.player?.price ?? 0]));
  const extra = (slot) => (slot.player?.price ?? 0) - (before.get(slot.id) ?? 0);
  return [...draftSlots].sort((a, b) => extra(a) - extra(b));
}

export function assignPlayerToDraftSlot(slots, slotId, player) {
  return slots.map((slot) => {
    if (slot.id === slotId) {
      return {
        ...slot,
        player_id: player.id,
        player: {
          id: player.id,
          full_name: player.fullName || player.full_name,
          role: player.role,
          franchise_name: player.franchiseName || player.franchise_name,
          is_overseas: player.isOverseas ?? player.is_overseas,
          image_url: player.imageUrl || player.image_url,
          price: player.price,
          price_change: player.priceChange ?? player.price_change ?? null,
        },
      };
    }
    if (slot.player_id === player.id) {
      return { ...slot, player_id: null, player: null };
    }
    return slot;
  });
}

export function clearDraftSlot(slots, slotId) {
  return slots.map((slot) =>
    slot.id === slotId ? { ...slot, player_id: null, player: null } : slot
  );
}

/** Trades a draft would use: filled slots whose player changes. */
export function countDraftTrades(serverSlots, draftSlots) {
  const serverPlayers = new Map(serverSlots.map((slot) => [slot.id, slot.player_id]));
  return draftSlots.filter((slot) => {
    const current = serverPlayers.get(slot.id);
    return current && slot.player_id && slot.player_id !== current;
  }).length;
}

/** Trades a team can still make now, or null when unlimited. */
export function tradesLeft(transferWindow) {
  if (transferWindow?.mode === 'playoffs') return transferWindow.tradesRemainingThisRound ?? 0;
  if (transferWindow?.mode === 'regular_season') return transferWindow.freeTradesAvailable ?? 0;
  return null;
}

export function draftIsDirty(serverSlots, draftSlots, serverCaptain, draftCaptain, serverVice, draftVice) {
  if (serverCaptain !== draftCaptain || serverVice !== draftVice) return true;
  return draftSlots.some((slot, index) => {
    const server = serverSlots[index];
    return slot.player_id !== server?.player_id;
  });
}
