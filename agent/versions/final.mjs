// The version after reading the third round of traces.
//   the prompt only names tools that are offered    change_notes had been taken away on tunes that already fit, but
//                                                   the prompt still named it, so the agent kept calling a missing tool
import * as before from './fixed-again.mjs';
import { inspect } from '../box.mjs';

export const name = 'final';
export const { maxSteps, request, keyTable, prepare, ask, tools } = before;

const FITS = `You hand over tunes for a small hand-cranked music box that plays a strip of punched card.
This tune is already punched and every note plays. Call finish, with one short line for the person turning the crank.`;
export const system = (state) => (inspect(state.strip).ok ? FITS : before.system);
