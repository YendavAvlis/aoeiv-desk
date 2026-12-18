/** Typed contracts shared by the React analytics and future data adapters. */
export interface ChartPoint { label: string; value: number }
export interface TimedStep { time: string; text: string; allocation?: [number,number,number,number] }
export interface BuildOrder { id: string; civ: string; title: string; patch: string; source?: string; category?: string; author?: string; guideId?: string; steps: TimedStep[] }
export interface MatchRecord { id: string; date: string; civ: string; enemy: string; result: 'Win'|'Loss'|'Draw'; duration: number; mode: string; map: string; rating: number|''; feudal: string; castle: string; idle: number|''; villagers: number|''; weakness: string; lesson: string; replay: string; source?: string }
export function chartMaximum(data: ChartPoint[]): number { return Math.max(1,...data.map(x=>Number.isFinite(x.value)?x.value:0)); }
