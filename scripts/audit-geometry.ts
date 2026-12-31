import { catalog, modelOf } from '../src/catalog';
import { auditSteps } from '../src/folding/validate';

// 全作品の全工程が、1枚の紙で実際に折れる形になっているかを調べる。ビルドの前に動かし、折れない手順の公開を防ぐ。
let steps = 0;
const failures = catalog.flatMap(work => {
  const model = modelOf(work);
  steps += model.steps.length;
  return auditSteps(model.steps).map(problem => `${work.title}（${work.id}）${problem}`);
});

console.log(`折り方の検査: ${catalog.length}作品・${steps}工程、問題${failures.length}件`);
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
}
