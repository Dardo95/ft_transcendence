/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { translations, type SupportedLanguage } from './translations';

type FlatLocale = Record<string, string | readonly string[]>;

function flattenLocale(node: Record<string, unknown>, prefix = ''): FlatLocale {
  const result: FlatLocale = {};

  for (const [key, value] of Object.entries(node)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;

    if (Array.isArray(value)) {
      result[fullKey] = value as readonly string[];
    } else if (value !== null && typeof value === 'object') {
      Object.assign(
        result,
        flattenLocale(value as Record<string, unknown>, fullKey)
      );
    } else if (typeof value === 'string') {
      result[fullKey] = value;
    }
  }

  return result;
}

const LOCALES_DIR = dirname(fileURLToPath(import.meta.url));
const SRC_DIR = resolve(LOCALES_DIR, '..');

function readProductionSources(dir: string): string {
  const chunks: string[] = [];

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);

    if (entry.isDirectory()) {
      if (fullPath === LOCALES_DIR) continue;
      chunks.push(readProductionSources(fullPath));
    } else if (
      /\.(ts|tsx)$/.test(entry.name) &&
      !/\.spec\.tsx?$/.test(entry.name)
    ) {
      chunks.push(readFileSync(fullPath, 'utf8'));
    }
  }

  return chunks.join('\n');
}

function extractDynamicTemplates(source: string): RegExp[] {
  const templates = new Set<string>();
  const matches = source.matchAll(/t(?:List)?\(\s*`([^`]+)`/g);

  for (const match of matches) {
    const template = match[1];
    if (template && template.includes('${')) {
      templates.add(template);
    }
  }

  return [...templates].map((template) => {
    const escaped = template
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(/\\\$\\\{[^}]+\\\}/g, '([^.]+)');
    return new RegExp(`^${escaped}$`);
  });
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isKeyReferenced(
  key: string,
  source: string,
  dynamicPatterns: readonly RegExp[]
): boolean {
  if (
    source.includes(`'${key}'`) ||
    source.includes(`"${key}"`) ||
    source.includes(`\`${key}\``) ||
    source.includes(`.${key}`)
  ) {
    return true;
  }

  for (const pattern of dynamicPatterns) {
    const match = pattern.exec(key);
    if (!match) continue;

    const dynamicSegments = match.slice(1);
    const allSegmentsPresent = dynamicSegments.every((segment) =>
      new RegExp(`['"\`]${escapeRegExp(segment)}['"\`]`).test(source)
    );

    if (allSegmentsPresent) {
      return true;
    }
  }

  return false;
}

describe('locales integrity', () => {
  const languages = Object.keys(translations) as SupportedLanguage[];
  const flattened = Object.fromEntries(
    languages.map((lang) => [lang, flattenLocale(translations[lang])])
  ) as Record<SupportedLanguage, FlatLocale>;

  it('keeps identical leaf keys and value types across EN, ES and IT', () => {
    const baseKeys = Object.keys(flattened.en).sort();

    for (const lang of languages) {
      const langKeys = Object.keys(flattened[lang]).sort();
      expect(langKeys, `Key mismatch in "${lang}"`).toEqual(baseKeys);

      for (const key of baseKeys) {
        const baseValue = flattened.en[key];
        const value = flattened[lang][key];

        expect(Array.isArray(value), `Type mismatch for "${lang}.${key}"`).toBe(
          Array.isArray(baseValue)
        );

        if (typeof value === 'string') {
          expect(
            value.trim().length,
            `Empty string at "${lang}.${key}"`
          ).toBeGreaterThan(0);
        } else {
          expect(
            value.length,
            `Empty list at "${lang}.${key}"`
          ).toBeGreaterThan(0);
          for (const entry of value) {
            expect(
              entry.trim().length,
              `Empty list item in "${lang}.${key}"`
            ).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  it('has no unused translation keys in frontend production code', () => {
    const productionSources = readProductionSources(SRC_DIR);
    const dynamicPatterns = extractDynamicTemplates(productionSources);
    const unusedKeys = Object.keys(flattened.en).filter(
      (key) => !isKeyReferenced(key, productionSources, dynamicPatterns)
    );

    expect(unusedKeys, 'Unused translation keys found').toEqual([]);
  });
});
