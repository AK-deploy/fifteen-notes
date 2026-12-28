// The harness: a plain loop around an OpenAI-compatible endpoint.
// Model calls are traced by the Sentry SDK. The agent and tool spans are ours.
import * as Sentry from '@sentry/node';
import OpenAI from 'openai';
import { grade } from './box.mjs';

const AGENT = 'Music box arranger';

export function client() {
  return new OpenAI({
    baseURL: process.env.MODEL_URL || 'http://localhost:11434/v1',
    apiKey: process.env.MODEL_KEY || 'local',
    timeout: 300_000,
    maxRetries: 1,
  });
}

function runTool(tool, name, args, id) {
  return Sentry.startSpan({
    op: 'gen_ai.execute_tool',
    name: `execute_tool ${name}`,
    attributes: {
      'gen_ai.operation.name': 'execute_tool',
      'gen_ai.agent.name': AGENT,
      'gen_ai.tool.name': name,
      'gen_ai.tool.call.id': id,
      'gen_ai.tool.description': tool?.description ?? '',
      'gen_ai.tool.call.arguments': JSON.stringify(args),
    },
  }, (span) => {
    try {
      if (!tool) throw new Error(`there is no tool called ${name}`);
      const result = tool.run(args);
      span.setAttribute('gen_ai.tool.call.result', JSON.stringify(result));
      return result;
    } catch (error) {
      span.setStatus({ code: 2, message: 'internal_error' });
      span.setAttribute('error.type', error.constructor.name);
      const result = { error: error.message };
      span.setAttribute('gen_ai.tool.call.result', JSON.stringify(result));
      return result;
    }
  });
}

export async function arrange({ version, tune, model, conversation, ask, onStep = () => {} }) {
  const openai = client();
  const state = { tune, strip: { mmPerBeat: 8, holes: [] }, done: false, message: '' };
  version.prepare?.(state);
  const tools = version.tools(state);
  const defs = Object.entries(tools).map(([name, t]) => ({ type: 'function', function: { name, description: t.description, parameters: t.parameters } }));
  const request = ask || version.ask?.(tune, state) || `Put "${tune.title}" on the box.`;
  const usage = { input: 0, output: 0, calls: 0, tools: 0 };
  Sentry.setConversationId(conversation);

  return Sentry.startSpan({
    op: 'gen_ai.invoke_agent',
    name: `invoke_agent ${AGENT}`,
    forceTransaction: true,
    attributes: {
      'gen_ai.operation.name': 'invoke_agent',
      'gen_ai.agent.name': AGENT,
      'gen_ai.input.messages': JSON.stringify([{ role: 'user', parts: [{ type: 'text', content: request }] }]),
      'music.tune': tune.id,
      'music.version': version.name,
      'music.model': model,
    },
  }, async (span) => {
    const started = Date.now();
    const messages = [{ role: 'system', content: typeof version.system === 'function' ? version.system(state) : version.system }, { role: 'user', content: request }];
    let stop = 'step limit';
    for (let step = 0; step < version.maxSteps; step++) {
      const reply = await openai.chat.completions.create({ model, messages, tools: defs, temperature: 0.3, ...(version.request || {}) });
      const m = reply.choices[0].message;
      usage.calls++; usage.input += reply.usage?.prompt_tokens || 0; usage.output += reply.usage?.completion_tokens || 0;
      messages.push({ role: 'assistant', content: m.content || '', ...(m.tool_calls?.length ? { tool_calls: m.tool_calls } : {}) });
      onStep({ step, reply: m, usage: reply.usage, finish: reply.choices[0].finish_reason });
      if (!m.tool_calls?.length) { stop = 'talked instead'; break; }
      for (const call of m.tool_calls) {
        let args; try { args = JSON.parse(call.function.arguments || '{}'); } catch { args = {}; }
        const result = runTool(tools[call.function.name], call.function.name, args, call.id);
        usage.tools++;
        messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result) });
      }
      if (state.done) { stop = 'finished'; break; }
    }
    const g = grade(tune, state.strip);
    g.good = g.good && state.done; // a strip nobody handed over does not count
    span.setAttributes({
      'music.good': g.good, 'music.playable': g.playable, 'music.kept': g.share, 'music.problems': g.problems.length, 'music.stop': stop,
      'gen_ai.output.messages': JSON.stringify([{ role: 'assistant', parts: [{ type: 'text', content: state.message || stop }] }]),
    });
    return { tune: tune.id, version: version.name, model, traceId: span.spanContext().traceId, stop, message: state.message, seconds: (Date.now() - started) / 1000, usage, grade: { ...g, problems: g.problems.map((p) => p.text) }, strip: state.strip };
  });
}
