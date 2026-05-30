/**
 * ISSUE #1: `Session` decorator type doesn't match runtime shape.
 *
 * Run: `npm install && npm run type-check`
 *
 * Declared in dist/index.d.ts:
 *   declare const Session: ParameterDecorator;
 *
 * Runtime in dist/index.mjs:
 *   const Session = createParamDecorator((_data, context) => {
 *     return context.switchToHttp().getRequest().session;
 *   });
 *
 * `createParamDecorator()` returns a FACTORY `(data?) => ParameterDecorator`.
 * Used at call site as `@Session()` (with parens). Current type pretends
 * Session IS the decorator (3-arg fn), so:
 *
 *   - `@Session()` → TS2554 "Expected 3 arguments, but got 0"
 *   - `@Session`   → compiles, but runtime returns `undefined` (Nest
 *     never calls the factory, never extracts `request.session`).
 *
 * Suggested fix in dist/index.d.ts line 116:
 *
 *   - declare const Session: ParameterDecorator;
 *   + declare const Session: <D = unknown>(data?: D) => ParameterDecorator;
 */
import { Controller, Get } from '@nestjs/common';
import { Session, UserSession } from 'nestjs-better-auth-fastify';

@Controller('me')
export class MeController {
  // ─── Variant A: `@Session()` (matches README, matches runtime)
  // → TS2554 "Expected 3 arguments, but got 0"
  // → TS1239 "Unable to resolve signature of parameter decorator"
  @Get('a')
  withParens(@Session() s: UserSession) {
    return s.user;
  }
}
