import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import yaml from 'js-yaml';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { CONTRACT_ROOT_TYPE_MAP } from '../src/contracts/index.ts';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, '../..');
const CONTRACTS_DIR = path.join(REPO_ROOT, 'contracts');
const EXAMPLES_DIR = path.join(CONTRACTS_DIR, 'examples');
const CITIES_DIR = path.join(REPO_ROOT, 'cities');
const TS_CONTRACTS_PATH = path.join(REPO_ROOT, 'web', 'src', 'contracts', 'types.ts');

interface JsonSchemaNode {
  $ref?: string;
  $defs?: Record<string, JsonSchemaNode>;
  type?: string | string[];
  enum?: string[];
  properties?: Record<string, JsonSchemaNode>;
  required?: string[];
  items?: JsonSchemaNode;
  anyOf?: JsonSchemaNode[];
}

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
}

function getSchemaNames(): string[] {
  return fs
    .readdirSync(CONTRACTS_DIR)
    .filter((file) => file.endsWith('.schema.json'))
    .map((file) => file.slice(0, -'.schema.json'.length))
    .sort();
}

function resolveSchemaNode(
  node: JsonSchemaNode,
  defs: Record<string, JsonSchemaNode>,
): { node: JsonSchemaNode; nullable: boolean } {
  let current: JsonSchemaNode = { ...node };
  let nullable = false;

  while (current.$ref) {
    const key = current.$ref.replace('#/$defs/', '');
    const target = defs[key];
    if (!target) {
      throw new Error(`Unresolved $ref ${current.$ref}`);
    }
    current = { ...target };
  }

  if (current.anyOf) {
    const nonNull = current.anyOf.filter((v) => v.type !== 'null');
    if (nonNull.length < current.anyOf.length) {
      nullable = true;
    }
    if (nonNull.length !== 1 || !nonNull[0]) {
      throw new Error(`Unsupported anyOf in schema: ${JSON.stringify(current)}`);
    }
    const resolved = resolveSchemaNode(nonNull[0], defs);
    return { node: resolved.node, nullable: nullable || resolved.nullable };
  }

  if (Array.isArray(current.type)) {
    if (current.type.includes('null')) {
      nullable = true;
    }
    const nonNullTypes = current.type.filter((t) => t !== 'null');
    if (nonNullTypes.length !== 1 || !nonNullTypes[0]) {
      throw new Error(`Unsupported union type list: ${JSON.stringify(current)}`);
    }
    current.type = nonNullTypes[0];
  }

  return { node: current, nullable };
}

function unwrapTsNullable(
  checker: ts.TypeChecker,
  type: ts.Type,
): { inner: ts.Type; nullable: boolean } {
  if (type.isUnion()) {
    const nonNull = type.types.filter(
      (t) => (t.flags & (ts.TypeFlags.Null | ts.TypeFlags.Undefined)) === 0,
    );
    const hasNull = type.types.some((t) => (t.flags & ts.TypeFlags.Null) !== 0);
    if (nonNull.length === 1 && nonNull[0]) {
      return { inner: nonNull[0], nullable: hasNull };
    }
    if (
      nonNull.length === 2 &&
      nonNull.every((t) => (t.flags & ts.TypeFlags.BooleanLiteral) !== 0)
    ) {
      return { inner: checker.getBooleanType(), nullable: hasNull };
    }
    // Check if union is all string literals + null
    const nonNullStrings = nonNull.filter((t) => t.isStringLiteral());
    if (nonNullStrings.length > 0 && nonNullStrings.length === nonNull.length) {
      return { inner: type, nullable: hasNull };
    }
  }
  void checker;
  return { inner: type, nullable: false };
}

function assertTsMatchesSchema(
  checker: ts.TypeChecker,
  tsType: ts.Type,
  schemaNode: JsonSchemaNode,
  defs: Record<string, JsonSchemaNode>,
  contextPath: string,
): void {
  const { node: resolvedSchema, nullable: schemaNullable } = resolveSchemaNode(schemaNode, defs);
  const { inner: resolvedTs, nullable: tsNullable } = unwrapTsNullable(checker, tsType);

  expect(tsNullable, `Nullability drift at ${contextPath}`).toBe(schemaNullable);

  if (resolvedSchema.enum) {
    const schemaEnum = [...resolvedSchema.enum].sort();
    const unionParts = resolvedTs.isUnion() ? resolvedTs.types : [resolvedTs];
    const tsEnum = unionParts
      .filter((t) => (t.flags & (ts.TypeFlags.Null | ts.TypeFlags.Undefined)) === 0)
      .map((t) => {
        expect(t.isStringLiteral(), `Expected string literal in ${contextPath}`).toBe(true);
        return (t as ts.StringLiteralType).value;
      })
      .sort();
    expect(tsEnum, `Enum drift at ${contextPath}`).toEqual(schemaEnum);
    return;
  }

  if (resolvedSchema.type === 'object') {
    const schemaProps = resolvedSchema.properties ?? {};
    const schemaRequired = new Set(resolvedSchema.required ?? []);
    const tsProps = resolvedTs.getProperties();
    const tsPropMap = new Map(tsProps.map((sym) => [sym.getName(), sym]));

    expect([...tsPropMap.keys()].sort(), `Property keys drift at ${contextPath}`).toEqual(
      Object.keys(schemaProps).sort(),
    );

    for (const [propName, propSchema] of Object.entries(schemaProps)) {
      const sym = tsPropMap.get(propName);
      expect(sym, `Missing TS property ${contextPath}.${propName}`).toBeDefined();
      if (!sym) continue;

      const isOptionalInTs = (sym.flags & ts.SymbolFlags.Optional) !== 0;
      const isRequiredInSchema = schemaRequired.has(propName);
      expect(!isOptionalInTs, `Optionality drift at ${contextPath}.${propName}`).toBe(
        isRequiredInSchema,
      );

      const propType = checker.getTypeOfSymbol(sym);
      assertTsMatchesSchema(checker, propType, propSchema, defs, `${contextPath}.${propName}`);
    }
    return;
  }

  if (resolvedSchema.type === 'array' && resolvedSchema.items) {
    const elemType = checker.getIndexTypeOfType(resolvedTs, ts.IndexKind.Number);
    expect(elemType, `Expected array element type at ${contextPath}`).toBeDefined();
    if (elemType) {
      assertTsMatchesSchema(checker, elemType, resolvedSchema.items, defs, `${contextPath}[]`);
    }
    return;
  }

  if (resolvedSchema.type === 'string') {
    expect(
      (resolvedTs.flags & ts.TypeFlags.StringLike) !== 0,
      `Expected string at ${contextPath}`,
    ).toBe(true);
  } else if (resolvedSchema.type === 'number' || resolvedSchema.type === 'integer') {
    expect(
      (resolvedTs.flags & ts.TypeFlags.NumberLike) !== 0,
      `Expected number at ${contextPath}`,
    ).toBe(true);
  } else if (resolvedSchema.type === 'boolean') {
    expect(
      (resolvedTs.flags & ts.TypeFlags.BooleanLike) !== 0,
      `Expected boolean at ${contextPath}`,
    ).toBe(true);
  }
}

describe('contracts', () => {
  const schemaNames = getSchemaNames();

  it('covers all 13 schemas in CONTRACT_ROOT_TYPE_MAP and examples/', () => {
    expect(schemaNames).toHaveLength(13);
    expect(Object.keys(CONTRACT_ROOT_TYPE_MAP).sort()).toEqual(schemaNames);
    for (const name of schemaNames) {
      expect(fs.existsSync(path.join(EXAMPLES_DIR, `${name}.example.json`))).toBe(true);
    }
  });

  it('validates every example JSON against its Draft 2020-12 schema', () => {
    const ajv = new Ajv2020({ allErrors: true, strict: true });
    addFormats(ajv);

    for (const name of schemaNames) {
      const schema = readJson<JsonSchemaNode>(path.join(CONTRACTS_DIR, `${name}.schema.json`));
      const example = readJson<unknown>(path.join(EXAMPLES_DIR, `${name}.example.json`));
      const validate = ajv.compile(schema);
      const ok = validate(example);
      expect(ok, `Schema ${name} failed: ${ajv.errorsText(validate.errors)}`).toBe(true);
    }
  });

  it('validates cities/mumbai.yaml and cities/mumbai/landmarks.yaml', () => {
    const ajv = new Ajv2020({ allErrors: true, strict: true });
    addFormats(ajv);

    const citySchema = readJson<JsonSchemaNode>(path.join(CONTRACTS_DIR, 'city.schema.json'));
    const cityYaml = yaml.load(fs.readFileSync(path.join(CITIES_DIR, 'mumbai.yaml'), 'utf-8'));
    const validateCity = ajv.compile(citySchema);
    expect(validateCity(cityYaml), ajv.errorsText(validateCity.errors)).toBe(true);

    const lmSchema = readJson<JsonSchemaNode>(path.join(CONTRACTS_DIR, 'landmarks.schema.json'));
    const lmYaml = yaml.load(
      fs.readFileSync(path.join(CITIES_DIR, 'mumbai', 'landmarks.yaml'), 'utf-8'),
    );
    const validateLm = ajv.compile(lmSchema);
    expect(validateLm(lmYaml), ajv.errorsText(validateLm.errors)).toBe(true);
  });

  it('rejects invalid enum values and unknown fields', () => {
    const ajv = new Ajv2020({ allErrors: true, strict: true });
    const bldgSchema = readJson<JsonSchemaNode>(path.join(CONTRACTS_DIR, 'buildings.schema.json'));
    const bldgExample = readJson<Record<string, unknown>>(
      path.join(EXAMPLES_DIR, 'buildings.example.json'),
    );
    const validate = ajv.compile(bldgSchema);

    expect(validate({ ...bldgExample, archetype: 'orbital_station' })).toBe(false);
    expect(validate({ ...bldgExample, extra_field: 42 })).toBe(false);
  });

  it('detects zero drift between TypeScript contract types and JSON Schemas', () => {
    const program = ts.createProgram([TS_CONTRACTS_PATH], {
      strict: true,
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      types: [],
      skipLibCheck: true,
      skipDefaultLibCheck: true,
    });
    const checker = program.getTypeChecker();
    const sourceFile = program.getSourceFile(TS_CONTRACTS_PATH);
    expect(sourceFile).toBeDefined();
    if (!sourceFile) return;

    const moduleSymbol = checker.getSymbolAtLocation(sourceFile);
    expect(moduleSymbol).toBeDefined();
    if (!moduleSymbol) return;

    const exportedSymbols = checker.getExportsOfModule(moduleSymbol);
    const exportMap = new Map(exportedSymbols.map((s) => [s.getName(), s]));

    for (const name of schemaNames) {
      const rootTypeName = CONTRACT_ROOT_TYPE_MAP[name];
      expect(rootTypeName, `Missing root TS type mapping for ${name}`).toBeDefined();
      if (!rootTypeName) continue;

      const typeSymbol = exportMap.get(rootTypeName);
      expect(typeSymbol, `Missing exported TS type ${rootTypeName}`).toBeDefined();
      if (!typeSymbol) continue;

      const tsType = checker.getDeclaredTypeOfSymbol(typeSymbol);
      const schema = readJson<JsonSchemaNode>(path.join(CONTRACTS_DIR, `${name}.schema.json`));
      assertTsMatchesSchema(checker, tsType, schema, schema.$defs ?? {}, name);
    }
  }, 15_000);
});
