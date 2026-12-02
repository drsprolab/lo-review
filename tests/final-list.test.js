const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function loadList() {
  const PL = {
    esc: v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    fmtDateTime: ms => (ms ? 'T' + ms : '')
  };
  const context = vm.createContext({ window: { PL } });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/final-list.js'), 'utf8'), context);
  return PL;
}

test('제출 현황은 최신순으로 제출자·팀원·파일을 보여 주고 모두에게 내려받기 링크를 준다', () => {
  const PL = loadList();
  const out = PL.finalProjectsHtml([
    { created_at: 1, submitter: '가팀', members: '갑 을', file_ref: 'ID1', file_name: 'a.pdf', file_size: 2048 },
    { created_at: 2, submitter: '나팀', members: '병 정', file_ref: 'ID2', file_name: 'b.pdf', file_size: 3145728 }
  ]);
  assert.ok(out.indexOf('나팀') < out.indexOf('가팀'));
  assert.match(out, /uc\?export=download&amp;id=ID2/);
  assert.match(out, /drive\.google\.com\/file\/d\/ID1\/view/);
  assert.match(out, /3\.0 MB/);
  assert.match(out, /2 KB/);
});

test('제출이 없으면 안내 문구를 보여 준다', () => {
  assert.match(loadList().finalProjectsHtml([]), /아직 제출된 최종과제가 없습니다/);
});

test('이름에 들어간 HTML은 이스케이프된다', () => {
  const out = loadList().finalProjectsHtml([{ created_at: 1, submitter: '<b>x</b>', members: 'm', file_ref: 'I', file_name: 'f.pdf' }]);
  assert.ok(!out.includes('<b>x</b>'));
});

test('업로드한 최종과제 PDF는 링크 공유로 설정된다', () => {
  const code = fs.readFileSync(path.join(__dirname, '../apps-script/Code.gs'), 'utf8');
  const up = code.slice(code.indexOf('function uploadPdf'), code.indexOf('function folder'));
  assert.match(up, /ANYONE_WITH_LINK/);
  assert.match(code, /function shareFinalProjectFiles/);
});
