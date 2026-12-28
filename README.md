# Fifteen Notes

An agent fits tunes onto a 15-note hand-crank music box. Then its own Sentry trace is punched as a strip and played on the same box.

**[Turn the crank](https://fifteen-notes.vercel.app)** · Built for the DEV [Sentry Agent Tracing Challenge](https://dev.to/challenges/sentry-2026-12-02)

![Ode to Joy, first version, in Sentry](docs/sentry-ode-first.jpg)

## A trace as a strip

One millimetre of card is one second of the run.

| On the card | In the trace |
|---|---|
| Low chord | The model starts to read. One more note for every 1,000 input tokens |
| Silence | The model is writing |
| High note | A tool call. Every tool has its own tooth |
| Two neighbours together | A failed tool, or a reply cut off |
| Last chord | The strip was handed over. No chord, no strip |

The compiler is [`trace/strip.mjs`](trace/strip.mjs). It reads spans exported from Sentry ([`runs/traces.json`](runs/traces.json)).

## What the traces changed

`gemma4:e4b` on a laptop, through Ollama. A strip counts when it was handed over, nothing jams, and at least 80% of the tune's notes are kept. The 80% was set before the first run. "Handed over" was added after the second version, and it only made the count lower.

| Version | Good, 8 working tunes | Good, held tunes run | Model calls, working tunes | Tokens, working tunes |
|---|---|---|---|---|
| first | 1 of 8 | 1 of 3 | 35 | 74,804 |
| fixed | 7 of 8 | 6 of 8 | 30 | 22,333 |
| fixed-again | 6 of 8 | 3 of 8 | 20 | 14,523 |
| **final** | 8 of 8 | 8 of 8 | 19 | 14,425 |

What each round showed:

1. **first**: it punched tunes from memory without reading them, and ran out of its 4,096 tokens in mid-thought. Every tool span said `ok`.
2. **fixed**: code picks key and spacing, `finish` refuses a strip that jams, hidden thinking is off. But on tunes that already fitted, it moved good notes.
3. **fixed-again**: with nothing to fix, only `finish` is offered. Worse: the prompt still named the tool I had taken away, so the agent kept calling it.
4. **final**: the prompt only names tools that are offered.

## Limits

- Only the 8 working tunes shaped the first round of changes. The held tunes' runs were seen after that, so they are no longer a blind test.
- The first version was run on 3 of the 8 held tunes, not all.
- After round 2, most of the work is code. A plain rule with no model (always take the first tooth offered) also passes all 16: `node agent/no-model.mjs`. The model picks teeth; it is no longer needed for the bar.
- "Kept" counts notes that sit at the right beat with the right pitch name, in any octave. It is not a test of beauty.
- The 15 white keys and the 41 mm × 480 mm card are from listings for 15-note movements. The 8 mm gap before a tooth can sound again is from a guide for a 30-note box. No strip here has been tried on a real box.
- One run per tune and version. Twinkle was run twice on the first version: it failed, then passed. The table has the second run.
- Four tunes were typed from memory: Greensleeves, Jingle Bells, Scarborough Fair, Korobeiniki. All sixteen are old tunes in the public domain.

## Run it

Node 22 or later, and [Ollama](https://ollama.com) with `ollama pull gemma4:e4b`.

```bash
npm install
echo 'SENTRY_DSN=your-dsn' > .env
npm run arrange final auld-lang-syne
npm test
```

`npm run arrange first work` runs a whole set. Any OpenAI-compatible endpoint works: set `MODEL_URL`, `MODEL_KEY`, `MODEL`.

| Folder | |
|---|---|
| `agent/` | The box's rules, the loop, and every version of the agent |
| `tunes/` | Sixteen tunes and the small score reader |
| `trace/` | Trace to strip |
| `runs/` | Every run behind the numbers |
| `site/` | The page. No build step |

MIT
