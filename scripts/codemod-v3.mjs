import fs from 'node:fs';
import path from 'node:path';
import { parse } from '@babel/parser';

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (p.endsWith('.tsx')) out.push(p);
  }
  return out;
}

const STATE_ATTRS = { pressStyle: 'press', enterStyle: 'enter', exitStyle: 'exit' };
const log = [];

for (const file of walk('src')) {
  const src = fs.readFileSync(file, 'utf8');
  let ast;
  try {
    ast = parse(src, { sourceType: 'module', plugins: ['jsx', 'typescript'], errorRecovery: true });
  } catch (e) {
    console.error('PARSE FAIL', file, e.message);
    continue;
  }

  const edits = []; // { start, end, text }

  function visit(node, parent) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'JSXOpeningElement') handleOpening(node);
    for (const key of Object.keys(node)) {
      const v = node[key];
      if (Array.isArray(v)) v.forEach((c) => visit(c, node));
      else if (v && typeof v.type === 'string') visit(v, node);
    }
  }

  function handleOpening(node) {
    const attrs = node.attributes;
    const stateAttrs = attrs.filter(
      (a) => a.type === 'JSXAttribute' && STATE_ATTRS[a.name.name]
    );
    if (!stateAttrs.length) return;

    // 收集每个样式键的 clause 列表
    const byKey = new Map(); // key -> { clauses: [{state, valueSrc, isLiteral}], baseAttr }
    for (const a of stateAttrs) {
      const state = STATE_ATTRS[a.name.name];
      const expr = a.value?.expression;
      if (expr?.type !== 'ObjectExpression') {
        log.push(`SKIP(非对象字面量) ${file}:${a.start}`);
        continue;
      }
      for (const prop of expr.properties) {
        if (prop.type !== 'ObjectProperty') continue;
        const key = prop.key.name ?? prop.key.value;
        const valueSrc = src.slice(prop.value.start, prop.value.end);
        const isLiteral =
          prop.value.type === 'NumericLiteral' || prop.value.type === 'StringLiteral';
        if (!byKey.has(key)) byKey.set(key, { clauses: [], baseAttr: null });
        byKey.get(key).clauses.push({ state, valueSrc, isLiteral });
      }
    }

    // 找同名基础属性
    for (const [key, info] of byKey) {
      info.baseAttr = attrs.find(
        (a) =>
          a.type === 'JSXAttribute' &&
          a.name.name === key &&
          !STATE_ATTRS[a.name.name]
      );
    }

    // 生成替换属性
    const newAttrTexts = [];
    for (const [key, info] of byKey) {
      const clauseStr = info.clauses
        .map((c) => `${c.state}:${c.isLiteral ? c.valueSrc.replace(/^['"]|['"]$/g, '') : '${' + c.valueSrc + '}'}`)
        .join(' ');
      const allLiteral = info.clauses.every((c) => c.isLiteral);

      let text;
      if (info.baseAttr) {
        const bv = info.baseAttr.value;
        let baseSrc;
        if (bv?.type === 'StringLiteral') baseSrc = bv.value;
        else if (bv?.type === 'JSXExpressionContainer') baseSrc = '${' + src.slice(bv.expression.start, bv.expression.end) + '}';
        else baseSrc = '';
        text = `${key}={\`${baseSrc ? baseSrc + ' ' : ''}${clauseStr}\`}`;
        edits.push({ start: info.baseAttr.start, end: info.baseAttr.end, text: '' });
      } else if (allLiteral) {
        text = `${key}="${clauseStr}"`;
      } else {
        text = `${key}={\`${clauseStr}\`}`;
      }
      newAttrTexts.push(text);
      log.push(`${file} ${key} -> ${text}`);
    }

    // 删除原 state 属性，在第一个的位置插入新属性
    const first = stateAttrs[0];
    for (const a of stateAttrs) edits.push({ start: a.start, end: a.end, text: '' });
    edits.push({ start: first.start, end: first.start, text: newAttrTexts.join(' ') + ' ' });
  }

  visit(ast.program, null);

  if (!edits.length) continue;
  edits.sort((a, b) => b.start - a.start);
  let out = src;
  for (const e of edits) out = out.slice(0, e.start) + e.text + out.slice(e.end);
  fs.writeFileSync(file, out);
}

console.log(log.join('\n'));
console.log('\n改动属性数:', log.length);
