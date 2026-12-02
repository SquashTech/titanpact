// Spark (docs/spark.md): one pool a side, filled by Mana any of its heroes spends, spent to fire an
// item. It starts each fight at the side's starting Spark and is gone when the fight ends.

import type { SparkChangedEvent } from '../events';
import type { CombatState, Side } from '../state';

/** Mana a side spends for one Spark. */
export const MANA_PER_SPARK = 50;
/** The most a side holds; Mana spent while full earns nothing. */
export const SPARK_CAP = 8;

export interface SparkPool {
  count: number;
  /** Mana spent toward the next Spark, under MANA_PER_SPARK. */
  mana: number;
}

export function sparkOf(state: Pick<CombatState, 'spark'>, side: Side): SparkPool {
  return state.spark?.[side] ?? { count: 0, mana: 0 };
}

function withPool(state: CombatState, side: Side, pool: SparkPool): CombatState {
  return { ...state, spark: { ...state.spark, [side]: pool } };
}

/** Mana a side has just spent, turned into Spark at MANA_PER_SPARK; nothing past the cap. */
export function earnSpark(state: CombatState, side: Side, mana: number, round: number): { state: CombatState; event: SparkChangedEvent | null } {
  const pool = sparkOf(state, side);
  if (mana <= 0 || pool.count >= SPARK_CAP) return { state, event: null };
  const total = pool.mana + mana;
  const count = Math.min(SPARK_CAP, pool.count + Math.floor(total / MANA_PER_SPARK));
  const next: SparkPool = { count, mana: count >= SPARK_CAP ? 0 : total % MANA_PER_SPARK };
  const event: SparkChangedEvent = { type: 'SparkChanged', round, side, previousCount: pool.count, newCount: next.count, previousMana: pool.mana, newMana: next.mana };
  return { state: withPool(state, side, next), event };
}

export function spendSpark(state: CombatState, side: Side, cost: number, round: number): { state: CombatState; event: SparkChangedEvent } {
  const pool = sparkOf(state, side);
  if (cost > pool.count) throw new Error(`spendSpark: ${cost} asked, ${pool.count} held`);
  const next: SparkPool = { count: pool.count - cost, mana: pool.mana };
  return { state: withPool(state, side, next), event: { type: 'SparkChanged', round, side, previousCount: pool.count, newCount: next.count, previousMana: pool.mana, newMana: next.mana } };
}
