import { readFileSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';
import ts from 'typescript';

// Compile the small pure game engine with the project's existing TypeScript
// dependency, avoiding an additional runtime or test framework dependency.
const cache = new Map();
export function loadTypeScript(filename) {
  const absolute = resolve(filename);
  if (cache.has(absolute)) return cache.get(absolute);
  if (extname(absolute) === '.json') return JSON.parse(readFileSync(absolute, 'utf8'));
  const { outputText } = ts.transpileModule(readFileSync(absolute, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  const module = { exports: {} };
  const localRequire = specifier => {
    const target = resolve(dirname(absolute), specifier);
    return loadTypeScript(extname(target) ? target : `${target}.ts`);
  };
  new Function('require', 'module', 'exports', outputText)(localRequire, module, module.exports);
  cache.set(absolute, module.exports);
  return module.exports;
}
