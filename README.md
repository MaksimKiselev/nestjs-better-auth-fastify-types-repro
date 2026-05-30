# `nestjs-better-auth-fastify@0.0.24` — TypeScript type bugs repro

Minimum reproduction for two type bugs in [`nestjs-better-auth-fastify`](https://github.com/roisuladib/nestjs-better-auth-fastify) that block realistic usage.

## Setup

```bash
npm install
npm run type-check
```

Expected output: `tsc` fails with **3 errors** across 2 files.

## Issue #1 — `Session` decorator type doesn't match its runtime shape

File: [`src/me.controller.ts`](src/me.controller.ts)

### Symptom

- `@Session()` (with parens, matching the README example) → **TS2554** `Expected 3 arguments, but got 0`.
- `@Session` (without parens, the TS-clean form) → compiles, but at runtime `session` is `undefined` because Nest never invokes the factory.

### Root cause

`dist/index.d.ts` line 116:
```ts
declare const Session: ParameterDecorator;
```

But `dist/index.mjs`:
```ts
const Session = createParamDecorator((_data, ctx) => {
  return ctx.switchToHttp().getRequest().session;
});
```

`createParamDecorator(fn)` returns a **factory** `(data?) => ParameterDecorator`, not a raw decorator. The declared type pretends `Session` is the decorator function itself.

### Suggested fix

```diff
- declare const Session: ParameterDecorator;
+ declare const Session: <D = unknown>(data?: D) => ParameterDecorator;
```

---

## Issue #2 — `AuthModule.forRoot` rejects realistic `betterAuth({...})` instances

Files: [`src/auth.ts`](src/auth.ts), [`src/app.module.ts`](src/app.module.ts)

### Symptom

```
TS2322: Type 'Auth<{ baseURL: string; basePath: string; ... 11 more ... }>'
        is not assignable to type 'Auth'.
  Types of property '$context' are incompatible.
```

The README example (only `database` + `emailAndPassword: { enabled: true }`) compiles because TypeScript widens the inferred options to `BetterAuthOptions`. **Any non-trivial config breaks** — adding `trustedOrigins`, `sendVerificationEmail`, `basePath`, etc. captures literal types into the `Auth<T>` generic parameter.

### Root cause

`dist/index.d.ts`:
```ts
declare const ConfigurableModuleClass:
  ConfigurableModuleCls<AuthModuleConfig<Auth>, "forRoot", ...>;
```

`AuthModuleConfig<T extends Auth = Auth>` is generic, but `ConfigurableModuleClass` instantiates it with the **default** `Auth` (= `Auth<BetterAuthOptions>`). So the inherited `forRoot` is non-generic.

`Auth<T>` has `$context: Promise<PluginContext<T> & ...>`, which is **invariant** in `T`. Therefore `Auth<NarrowOptions>` (what `betterAuth({...})` returns) is not assignable to base `Auth`.

### Suggested fix

Override `forRoot` in `AuthModule` to capture a narrow generic and delegate to `super.forRoot()`:

```diff
 // src/auth.module.ts
 export class AuthModule extends ConfigurableModuleClass {
+  static forRoot<T extends Auth>(
+    config: AuthModuleConfig<T> & Partial<ExtraOptions>,
+  ): DynamicModule {
+    return super.forRoot(config as unknown as typeof OPTIONS_TYPE);
+  }
   ...
 }
```

The same change is needed for `forRootAsync` if it shows the same issue.

---

## Environment

- `nestjs-better-auth-fastify@0.0.24`
- `better-auth@1.6.12`
- `@nestjs/common@11.1.24`, `@nestjs/platform-fastify@11.1.24`
- `typescript@5.9.3`, `strict: true`
- Node 22+

## Current workaround in consumer code

```ts
// auth-decorators.ts — re-export Session with the correct factory signature
import { Session as RawSession } from 'nestjs-better-auth-fastify';
export const Session = RawSession as unknown as () => ParameterDecorator;

// app.module.ts — cast the narrowed Auth back to the base type
import type { Auth } from 'better-auth';
AuthModule.forRoot({
  auth: auth as unknown as Auth,
  // ...
});
```

Both casts can be removed once the upstream `.d.ts` is fixed.
