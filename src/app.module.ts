/**
 * ISSUE #2 — AuthModule.forRoot rejects `betterAuth({...})` with realistic options.
 *
 * Run: `npm install && npm run type-check`
 *
 * Expected: tsc passes (matches the README example).
 * Actual: TS2322 — `Auth<{ baseURL, basePath, ... 11 more }>` is not assignable to `Auth`.
 *
 * Root cause: `ConfigurableModuleClass<AuthModuleConfig<Auth>, ...>` hardcodes the base
 * `Auth` (= `Auth<BetterAuthOptions>`). The inherited `forRoot` ends up non-generic and
 * cannot accept a narrowed `Auth<typeof options>`. Invariance of
 * `$context: Promise<PluginContext<T> & ...>` blocks the assignment.
 *
 * Suggested fix in src/auth.module.ts (override the inherited static):
 *
 *   static forRoot<T extends Auth>(
 *     config: AuthModuleConfig<T> & Partial<ExtraOptions>,
 *   ): DynamicModule {
 *     return super.forRoot(config as unknown as typeof OPTIONS_TYPE);
 *   }
 */
import { Module } from '@nestjs/common';
import { AuthModule } from 'nestjs-better-auth-fastify';

import { MeController } from './me.controller';
import { auth } from './auth';

@Module({
  imports: [
    AuthModule.forRoot({
      auth,
      disableGlobalAuthGuard: false,
      disableTrustedOriginsCors: false,
    }),
  ],
  controllers: [MeController],
})
export class AppModule {}
