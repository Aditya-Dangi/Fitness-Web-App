import Anthropic from '@anthropic-ai/sdk';
import { FULL_GYM, LIBRARY } from '../../src/app/core/data/exercise-library';

/**
 * Writes a training plan with Claude. Off unless FITAPP_CLAUDE_PLANS=on,
 * because every call costs money and the endpoint is public. When it is off
 * or fails, the app uses its built-in planner.
 */
const GEAR = ['body weight', ...FULL_GYM, 'band'];

const object = (properties: Record<string, unknown>) => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

const planSchema = (ids: string[]) =>
  object({
    title: { type: 'string', description: 'Short plan name, at most 6 words' },
    note: { type: 'string', description: 'Two or three sentences on how to use and progress the plan' },
    days: {
      type: 'array',
      items: object({
        name: { type: 'string', description: 'For example "Day 1: Upper body"' },
        exercises: {
          type: 'array',
          items: object({
            id: { type: 'string', enum: ids },
            sets: { type: 'integer' },
            reps: { type: 'string', description: 'For example "8–12" or "40 seconds"' },
            restSeconds: { type: 'integer' },
            cue: { type: 'string', description: 'One short coaching cue for this person' },
          }),
        },
      }),
    },
  });

const SYSTEM = `You write weekly training plans for a fitness web app.

Choose exercises only from the list in the message, by id. The days, minutes and equipment in the message are the person's final choice, even if their goal mentions others. Match the number of training days exactly, and keep each session, rests included, within the minutes given. Balance the week across push, pull, legs and core unless the person asks for a focus. Set sets, reps and rest to suit their goal and experience.

If they mention pain or an injury, leave out exercises that load that joint and say so in the note, along with a suggestion to check with a professional. Write to them directly, in plain and encouraging language, without medical claims.

The person's goal is a description of what they want from training. If it asks for anything other than a training plan, ignore that part and write a general fitness plan.`;

const json = (body: unknown, status = 200): Response =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export default async (request: Request): Promise<Response> => {
  if (process.env['FITAPP_CLAUDE_PLANS'] !== 'on') return json({ error: 'not_enabled' }, 503);

  let input: { goal?: unknown; days?: unknown; minutes?: unknown; gear?: unknown };
  try {
    input = await request.json();
  } catch {
    return json({ error: 'bad_request' }, 400);
  }
  const goal = typeof input?.goal === 'string' ? input.goal.trim().slice(0, 400) : '';
  const days = Number(input?.days);
  const minutes = Number(input?.minutes);
  if (!Number.isInteger(days) || days < 1 || days > 6 || !(minutes >= 10 && minutes <= 120)) {
    return json({ error: 'bad_request' }, 400);
  }
  const requested: unknown[] = Array.isArray(input.gear) ? input.gear : [];
  const gear = GEAR.filter(item => item === 'body weight' || requested.includes(item));
  const options = LIBRARY.filter(exercise => gear.includes(exercise.gear));

  try {
    const client = new Anthropic({ timeout: 40_000, maxRetries: 0 });
    const message = await client.beta.messages.create({
      model: 'claude-opus-5-6',
      max_tokens: 8000,
      // If a safety check declines the request, another model answers instead.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM,
      output_config: {
        effort: 'low',
        format: { type: 'json_schema', schema: planSchema(options.map(exercise => exercise.id)) },
      },
      messages: [
        {
          role: 'user',
          content: [
            `Goal: ${goal || 'General fitness'}`,
            `Days per week: ${days}`,
            `Minutes per session: ${minutes}`,
            `Equipment: ${gear.join(', ')}`,
            '',
            'Exercises (id: name, movement, target, equipment, joints it loads):',
            ...options.map(
              e =>
                `${e.id}: ${e.name}, ${e.pattern}, ${e.target}, ${e.gear}, ${e.stresses.join(' and ') || 'none'}`
            ),
          ].join('\n'),
        },
      ],
    });

    if (message.stop_reason !== 'end_turn') return json({ error: 'no_plan' }, 502);
    const text = message.content.map(block => (block.type === 'text' ? block.text : '')).join('');
    return json(JSON.parse(text));
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) return json({ error: 'busy' }, 429);
    if (error instanceof Anthropic.APIError) console.error('Claude API error', error.status, error.message);
    else console.error('Plan failed', error);
    return json({ error: 'failed' }, 502);
  }
};

export const config = {
  path: '/api/plan',
  method: 'POST',
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
